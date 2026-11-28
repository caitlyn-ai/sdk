#!/usr/bin/env bash
# Removes the toolchain's cache volumes (scripts/docker.sh) that nothing can use any more. A dry run by default: it
# lists every caitlyn-sdk- volume, its size, and whether it would go and why. Only --yes removes anything.
#
#   scripts/cache-clean.sh                 what would go (nothing is removed)
#   scripts/cache-clean.sh --yes           remove it
#   scripts/cache-clean.sh --go-build      also empty a shared cache, named: --gradle, --go-mod, --go-build, --npm,
#                                          --uv, --node-modules, --cargo (each refills on the next run that needs it)
#   make cache-clean [ARGS=--yes]
#
# What goes (CONTRIBUTING.md, "The toolchain's caches"):
#   - a per-checkout volume (caitlyn-sdk-cargo-target-<hash>, caitlyn-sdk-m2-<hash>) whose checkout no longer
#     exists: its ai.caitlyn.sdk.checkout label names a path that is gone, or, for one made before the labels, no
#     worktree of this repository hashes to it (docker.sh names it after the sha256 of the checkout's path);
#   - a shared cache, only when named.
# What never goes: a volume any container mounts, running or stopped (a docker.sh run, or the dev container
# CAITLYN_DOCKER_NAME starts); a live checkout's volumes; a shared cache not named; a caitlyn-sdk- volume this
# script doesn't know; and anything outside the caitlyn-sdk- prefix. There is no age rule: Docker doesn't record when
# a volume was last used.
set -euo pipefail
cd "$(dirname "$0")/.."
SHARED="gradle go-mod go-build npm uv node-modules cargo"
yes=false
named=""
for arg in "$@"; do
  case "$arg" in
    --yes) yes=true ;;
    --gradle|--go-mod|--go-build|--npm|--uv|--node-modules|--cargo) named="$named ${arg#--}" ;;
    -h|--help) sed -n '2,20p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "cache-clean: unknown argument $arg (--yes, or a shared cache: --${SHARED// / --})" >&2; exit 2 ;;
  esac
done

sha12() { if command -v shasum > /dev/null; then printf '%s' "$1" | shasum -a 256 | cut -c1-12; else printf '%s' "$1" | sha256sum | cut -c1-12; fi; }
# Every worktree of this repository, as docker.sh hashes it, and this checkout itself (inside a container it is /work,
# which git's list names by its host path): "<hash> <path>" a line
worktrees="$({ pwd; git worktree list --porcelain | sed -n 's/^worktree //p'; } | while IFS= read -r p; do echo "$(sha12 "$p") $p"; done)"
volumes="$(docker volume ls -q --filter name=caitlyn-sdk- | grep '^caitlyn-sdk-' || true)"
if [ -z "$volumes" ]; then
  echo "cache-clean: no caitlyn-sdk- volumes."
  exit 0
fi
# Every volume a container mounts, running or stopped: "<volume> <container>" a line
# (docker reads its standard input: every docker call in a loop gets /dev/null, or it would eat the loop's lines)
mounted="$(docker ps -aq | while IFS= read -r id; do docker inspect -f '{{range .Mounts}}{{if eq .Type "volume"}}{{.Name}} {{$.Name}}{{println}}{{end}}{{end}}' "$id" < /dev/null; done | sed 's# /# #')"
sizes="$(docker system df -v --format '{{range .Volumes}}{{.Name}} {{.Size}}{{println}}{{end}}' 2>/dev/null || true)"

removable=()
printf '%-7s %-40s %9s  %s\n' ACTION VOLUME SIZE WHY
while IFS= read -r v; do
  size="$(awk -v v="$v" '$1 == v { print $2 }' <<<"$sizes")"
  owner="$(docker volume inspect -f '{{index .Labels "ai.caitlyn.sdk.checkout"}}' "$v" < /dev/null 2>/dev/null || true)"
  [ "$owner" = "<no value>" ] && owner=""
  user="$(awk -v v="$v" '$1 == v { print $2; exit }' <<<"$mounted")"
  action=keep
  if [ -n "$user" ]; then
    why="mounted by the container $user"
  else
    case "$v" in
      caitlyn-sdk-cargo-target-*|caitlyn-sdk-m2-*)
        hash="${v##*-}"
        if [ -n "$owner" ] && [ "$owner" != shared ]; then
          if [ -d "$owner" ]; then why="its checkout $owner exists"; else action=remove; why="its checkout $owner no longer exists"; fi
        elif path="$(awk -v h="$hash" '$1 == h { $1 = ""; print substr($0, 2); exit }' <<<"$worktrees")" && [ -n "$path" ]; then
          # git keeps a worktree it can't find (prunable) until `git worktree prune`: its directory is what counts
          if [ -d "$path" ]; then
            why="the worktree $path (unlabelled, found by its hash)"
          else
            action=remove
            why="unlabelled, and its worktree $path no longer exists (git still lists it: git worktree prune)"
          fi
        else
          action=remove
          why="unlabelled, and no worktree of this repository hashes to $hash"
        fi
        ;;
      *)
        cache="${v#caitlyn-sdk-}"
        if [[ " $SHARED " == *" $cache "* ]]; then
          if [[ " $named " == *" $cache "* ]]; then action=remove; why="a shared cache, named (--$cache): refills on the next run"; else why="a shared cache (name it to empty it: --$cache)"; fi
        else
          why="not a cache this script knows"
        fi
        ;;
    esac
  fi
  printf '%-7s %-40s %9s  %s\n' "$action" "$v" "${size:-?}" "$why"
  [ "$action" = remove ] && removable+=("$v")
done <<<"$volumes"

if [ ${#removable[@]} -eq 0 ]; then
  echo "Nothing to remove."
  exit 0
fi
if [ "$yes" != true ]; then
  echo "Dry run: nothing removed. ${#removable[@]} volume(s) would go; run with --yes to remove them."
  exit 0
fi
failed=0
for v in "${removable[@]}"; do
  # docker refuses a volume a container started using since the check above: it is left, and said
  if docker volume rm "$v" < /dev/null > /dev/null; then echo "removed $v"; else echo "kept $v: docker would not remove it (in use?)" >&2; failed=1; fi
done
exit $failed
