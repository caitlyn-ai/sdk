// Tests for scripts/cache-clean.sh, which removes the toolchain's cache volumes nothing can use, and for the labels
// scripts/docker.sh gives the volumes it creates. Both run against a fake `docker` on PATH that keeps its volumes and
// containers in files, so no real volume is listed or touched. The CI job scripts:cache-clean runs it:
//   node --test scripts/cache-clean.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const hash = (p) => createHash('sha256').update(p).digest('hex').slice(0, 12);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cache-clean-'));
test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

// The fake: volumes.tsv is "<name>\t<checkout label, or empty>\t<size>", containers.tsv "<id>\t<name>\t<volume,…>".
// Every call is logged to calls.log; `volume rm` and `volume create` change volumes.tsv.
const FAKE = `#!/usr/bin/env bash
set -euo pipefail
d="$FAKE_DOCKER"
echo "$*" >> "$d/calls.log"
# Like the real CLI, it reads what is on its standard input: a loop that feeds docker its lines loses them
[ -t 0 ] || cat > /dev/null
vols() { cut -f1 "$d/volumes.tsv"; }
case "$1 \${2:-}" in
  "volume ls") vols | grep -F "caitlyn-sdk-" || true ;;
  "volume inspect")
    name="\${*: -1}"
    line="$(awk -F'\\t' -v n="$name" '$1 == n' "$d/volumes.tsv")"
    [ -n "$line" ] || { echo "Error: no such volume: $name" >&2; exit 1; }
    label="$(cut -f2 <<<"$line")"; echo "\${label:-<no value>}" ;;
  "volume rm") awk -F'\\t' -v n="$3" '$1 != n' "$d/volumes.tsv" > "$d/v.tmp"; mv "$d/v.tmp" "$d/volumes.tsv" ;;
  "volume create")
    name="\${*: -1}"; owner="$(sed -n 's/.*ai.caitlyn.sdk.checkout=\\([^ ]*\\).*/\\1/p' <<<"$*")"
    printf '%s\\t%s\\t0B\\n' "$name" "$owner" >> "$d/volumes.tsv" ;;
  "ps -aq") cut -f1 "$d/containers.tsv" ;;
  "inspect -f")
    awk -F'\\t' -v id="\${*: -1}" '$1 == id { n = split($3, v, ","); for (i = 1; i <= n; i++) print v[i] " /" $2 }' "$d/containers.tsv" ;;
  "system df") awk -F'\\t' '{ print $1 " " $3 }' "$d/volumes.tsv" ;;
  "image inspect") exit 0 ;;
  run*) exit 0 ;;
  *) echo "fake docker: $*" >&2; exit 1 ;;
esac
`;

/** A fake docker with these volumes ([name, checkout label, size]) and containers ([id, name, [volumes]]). */
function fake(name, volumes, containers = []) {
  const dir = path.join(tmp, name);
  fs.mkdirSync(path.join(dir, 'bin'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'bin/docker'), FAKE, { mode: 0o755 });
  fs.writeFileSync(path.join(dir, 'volumes.tsv'), volumes.map((v) => v.join('\t') + '\n').join(''));
  fs.writeFileSync(path.join(dir, 'containers.tsv'), containers.map(([id, n, vs]) => `${id}\t${n}\t${vs.join(',')}\n`).join(''));
  fs.writeFileSync(path.join(dir, 'calls.log'), '');
  const env = { ...process.env, PATH: `${path.join(dir, 'bin')}:${process.env.PATH}`, FAKE_DOCKER: dir };
  const run = (script, args = []) => spawnSync('bash', [path.join(root, 'scripts', script), ...args], { cwd: root, env, encoding: 'utf8' });
  const left = () => fs.readFileSync(path.join(dir, 'volumes.tsv'), 'utf8').split('\n').filter(Boolean).map((l) => l.split('\t')[0]);
  const calls = () => fs.readFileSync(path.join(dir, 'calls.log'), 'utf8').split('\n').filter(Boolean);
  return { run, left, calls };
}

const live = root; // this checkout exists, and is a worktree of this repository
const gone = path.join(tmp, 'a-worktree-that-was-removed');
const row = (out, v) => out.split('\n').find((l) => l.split(/\s+/)[1] === v) ?? '';
const VOLUMES = [
  [`caitlyn-sdk-cargo-target-${hash(gone)}`, gone, '1.2GB'], // labelled, its checkout gone
  [`caitlyn-sdk-m2-${hash(gone)}`, gone, '5MB'],
  ['caitlyn-sdk-cargo-target-0123456789ab', '', '900MB'], // unlabelled, no worktree hashes to it
  [`caitlyn-sdk-cargo-target-${hash(live)}`, live, '2GB'], // labelled, live
  [`caitlyn-sdk-m2-${hash(live)}`, '', '4MB'], // unlabelled, but this worktree hashes to it
  ['caitlyn-sdk-cargo-target-fedcba987654', '', '3GB'], // unlabelled and orphaned, but a container mounts it
  ['caitlyn-sdk-go-build', 'shared', '23GB'],
  ['caitlyn-sdk-cargo', 'shared', '1GB'],
  ['caitlyn-sdk-something-new', '', '1MB'],
  ['other-project-cache', '', '9GB'],
];
const CONTAINERS = [['c1', 'caitlyn-sdk-dev', ['caitlyn-sdk-cargo-target-fedcba987654', 'caitlyn-sdk-go-build']]];

test('a dry run lists every caitlyn-sdk- volume with its size and why, and removes nothing', () => {
  const f = fake('dry', VOLUMES, CONTAINERS);
  const r = f.run('cache-clean.sh');
  assert.equal(r.status, 0, r.stderr);
  // An orphaned volume is listed for removal, labelled or not
  assert.match(row(r.stdout, `caitlyn-sdk-cargo-target-${hash(gone)}`), /^remove .* 1\.2GB +its checkout .* no longer exists$/);
  assert.match(row(r.stdout, `caitlyn-sdk-m2-${hash(gone)}`), /^remove /);
  assert.match(row(r.stdout, 'caitlyn-sdk-cargo-target-0123456789ab'), /^remove .*unlabelled, and no worktree of this repository hashes to 0123456789ab$/);
  // A live worktree's volumes are kept, labelled or found by their hash
  assert.match(row(r.stdout, `caitlyn-sdk-cargo-target-${hash(live)}`), /^keep .*its checkout .* exists$/);
  assert.match(row(r.stdout, `caitlyn-sdk-m2-${hash(live)}`), /^keep .*\(unlabelled, found by its hash\)$/);
  // A mounted volume is kept, even an orphaned one: the dev container's
  assert.match(row(r.stdout, 'caitlyn-sdk-cargo-target-fedcba987654'), /^keep .*mounted by the container caitlyn-sdk-dev$/);
  // The shared caches are kept unless named, and an unknown caitlyn-sdk- volume is kept
  assert.match(row(r.stdout, 'caitlyn-sdk-go-build'), /^keep .*mounted by the container caitlyn-sdk-dev$/);
  assert.match(row(r.stdout, 'caitlyn-sdk-cargo'), /^keep .*a shared cache \(name it to empty it: --cargo\)$/);
  assert.match(row(r.stdout, 'caitlyn-sdk-something-new'), /^keep .*not a cache this script knows$/);
  // Nothing outside the prefix is even listed
  assert.doesNotMatch(r.stdout, /other-project-cache/);
  assert.match(r.stdout, /Dry run: nothing removed\. 3 volume\(s\) would go; run with --yes to remove them\./);
  assert.deepEqual(f.left(), VOLUMES.map((v) => v[0]));
  assert.ok(!f.calls().some((c) => c.startsWith('volume rm')), f.calls().join('\n'));
});

test('--yes removes the orphaned volumes only', () => {
  const f = fake('yes', VOLUMES, CONTAINERS);
  const r = f.run('cache-clean.sh', ['--yes']);
  assert.equal(r.status, 0, r.stderr);
  const removed = [`caitlyn-sdk-cargo-target-${hash(gone)}`, `caitlyn-sdk-m2-${hash(gone)}`, 'caitlyn-sdk-cargo-target-0123456789ab'];
  assert.deepEqual(f.left(), VOLUMES.map((v) => v[0]).filter((v) => !removed.includes(v)));
  for (const v of removed) assert.match(r.stdout, new RegExp(`^removed ${v}$`, 'm'));
});

test('a shared cache goes only when named, and not while a container mounts it', () => {
  const f = fake('named', VOLUMES, CONTAINERS);
  const r = f.run('cache-clean.sh', ['--yes', '--cargo', '--go-build']);
  assert.equal(r.status, 0, r.stderr);
  assert.match(row(r.stdout, 'caitlyn-sdk-cargo'), /^remove .*a shared cache, named \(--cargo\): refills on the next run$/);
  assert.ok(!f.left().includes('caitlyn-sdk-cargo'));
  // The dev container mounts the Go build cache: it stays
  assert.ok(f.left().includes('caitlyn-sdk-go-build'));
  assert.match(row(r.stdout, 'caitlyn-sdk-go-build'), /^keep .*mounted by the container caitlyn-sdk-dev$/);
});

test('an unknown argument is refused before anything is listed', () => {
  const f = fake('bad', VOLUMES);
  const r = f.run('cache-clean.sh', ['--everything']);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /unknown argument --everything/);
  assert.deepEqual(f.calls(), []);
});

test('docker.sh creates the volumes it lacks with their labels, and leaves existing ones alone', () => {
  const f = fake('create', [['caitlyn-sdk-gradle', '', '1GB']]);
  const r = f.run('docker.sh', ['true']);
  assert.equal(r.status, 0, r.stderr);
  const creates = f.calls().filter((c) => c.startsWith('volume create'));
  assert.ok(!creates.some((c) => c.endsWith(' caitlyn-sdk-gradle')), 'an existing volume was created again');
  assert.ok(creates.includes('volume create --label ai.caitlyn.sdk.cache=go-build --label ai.caitlyn.sdk.checkout=shared caitlyn-sdk-go-build'), creates.join('\n'));
  const own = hash(execFileSync('pwd', { cwd: root, encoding: 'utf8' }).trim());
  assert.ok(creates.includes(`volume create --label ai.caitlyn.sdk.cache=cargo-target --label ai.caitlyn.sdk.checkout=${root} caitlyn-sdk-cargo-target-${own}`), creates.join('\n'));
  assert.ok(creates.includes(`volume create --label ai.caitlyn.sdk.cache=m2 --label ai.caitlyn.sdk.checkout=${root} caitlyn-sdk-m2-${own}`));
  // And the clean, after it, keeps them all
  const clean = f.run('cache-clean.sh');
  assert.match(clean.stdout, /Nothing to remove\./);
});
