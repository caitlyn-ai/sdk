// Deepens a shallow CI checkout only as far as a job needs, and no further. GitLab clones 20 commits deep (the
// project's setting, whatever GIT_DEPTH a job asks for), on purpose: a full clone loads Gitaly. So nothing here runs
// `git fetch --unshallow` or fetches every branch (a bare `git fetch origin` does, and shortens HEAD's history); each
// need fetches by name or SHA, in steps, and stops once it holds. A need that can't be met returns null or false, and
// the caller says it can't tell rather than guess.
//
//   mergeBase(target)        the merge request's merge base with the target branch: HEAD's history down to the target
//                            branch (--shallow-exclude), one more commit (--deepen=1), and the target branch's own
//                            history down to that commit
//   connect(rev, onto)       a tag or commit fetched by name, and `onto`'s history deep enough to say whether it is an
//                            ancestor of `onto`: true, false, or null (can't tell)
//   lastStable(ref)          the last stable release tag (vX.Y.Z) in `ref`'s history: `ref` deepened until one is
//   dated(groups, ref)       each group of paths dated by a commit that really changed it, not the clone's oldest
//                            commit standing in for all the history behind it
//   tagTips(names)           tags fetched by name with only their own commit (a tag's files, no history)
//
//   node scripts/git-history.mjs merge-base <target> | connect <rev> [<onto>] | last-stable [<ref>] | tags <name>… | docs
//
// Each prints what it reached and how many commits the checkout has, and exits 1 when it can't tell. Steps double
// from 20 commits. scripts/git-history.test.mjs runs each need in 3-deep clones and counts what they fetched.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const STABLE = /^v\d+\.\d+\.\d+$/;
const versionOf = (tag) => tag.slice(1).split(/[.-]/).slice(0, 3).map(Number);
const newer = (a, b) => {
  const [x, y] = [versionOf(a), versionOf(b)];
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
};

/** The helpers, for the repository at `cwd`, fetching from `remote`. `log` hears what each fetch does. */
export function gitHistory({ cwd = path.resolve(import.meta.dirname, '..'), remote = 'origin', log = () => {}, firstStep = 20 } = {}) {
  const run = (args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 256 * 1024 * 1024 }).replace(/\n$/, '');
  const tryRun = (args) => {
    try {
      return run(args);
    } catch {
      return null;
    }
  };
  const shallow = () => tryRun(['rev-parse', '--is-shallow-repository']) === 'true';
  const has = (rev) => tryRun(['rev-parse', '--verify', '--quiet', `${rev}^{commit}`]);
  const fetch = (args) => {
    log(`git fetch ${args.join(' ')}`);
    return tryRun(['fetch', '--quiet', '--no-tags', remote, ...args]) !== null;
  };
  // A ref's SHA, for fetching by SHA (HEAD in CI is a detached commit, so it has no name to fetch by)
  const sha = (rev) => has(rev) ?? rev;
  /** Deepens `revs` (SHAs or refspecs) in doubling steps until `done()` holds; whether it does. */
  const deepenUntil = (revs, done) => {
    let step = firstStep;
    while (!done()) {
      if (!shallow()) return done();
      const before = tryRun(['rev-list', '--count', '--all']);
      if (!fetch([`--deepen=${step}`, ...revs])) return false;
      if (tryRun(['rev-list', '--count', '--all']) === before && shallow()) return done(); // nothing more to fetch
      step *= 2;
    }
    return true;
  };
  const commits = () => Number(tryRun(['rev-list', '--count', '--all']) ?? 0);
  const shallowFile = () => {
    const file = tryRun(['rev-parse', '--git-path', 'shallow']);
    return file && path.resolve(cwd, file);
  };
  const boundary = () => {
    const p = shallowFile();
    return new Set(p && fs.existsSync(p) ? fs.readFileSync(p, 'utf8').split('\n').filter(Boolean) : []);
  };
  const parentsHere = (c) => (tryRun(['cat-file', '-p', c]) ?? '').split('\n').filter((l) => l.startsWith('parent ')).every((l) => tryRun(['cat-file', '-e', l.slice(7)]) !== null);
  /**
   * Fetches with `args`, keeping the history already here. A fetch with --depth, --shallow-since or --shallow-exclude
   * resets the whole shallow edge, which would shorten what earlier needs fetched (and older git deepens every edge
   * with --deepen, not only the fetched ref's). So the edge is set again from what is here: a commit is on it when one
   * of its parents isn't here. The objects are all still here; the edge is only where git reads history as stopping.
   */
  const fetchKeepingHistory = (args) => {
    const before = boundary();
    if (!fetch(args)) return false;
    const edge = [...new Set([...before, ...boundary()])].filter((c) => tryRun(['cat-file', '-e', c]) !== null && !parentsHere(c));
    const p = shallowFile();
    if (p) fs.writeFileSync(p, edge.length ? `${edge.join('\n')}\n` : '');
    return true;
  };
  /** Fetches `refs` (refspecs or SHAs) with only their own commit, keeping the history already here. */
  const fetchTips = (refs) => fetchKeepingHistory(['--depth=1', ...refs]);
  /** Fetches `rev` (a SHA)'s history back to `unix` (a commit time), and no further. */
  const reachBack = (rev, unix) => fetchKeepingHistory([`--shallow-since=${new Date((unix - 1) * 1000).toISOString()}`, rev]);
  const when = (rev) => Number(tryRun(['log', '-1', '--format=%ct', rev]));
  /** The remote's tags: Map name → commit (peeled), from ls-remote, which reads refs and fetches nothing. */
  const remoteTags = () => {
    const out = tryRun(['ls-remote', '--tags', remote]);
    if (out === null) return null;
    const tags = new Map();
    for (const line of out.split('\n').filter(Boolean)) {
      const [id, ref] = line.split('\t');
      const name = ref.replace(/^refs\/tags\//, '');
      if (name.endsWith('^{}')) tags.set(name.slice(0, -3), id);
      else if (!tags.has(name)) tags.set(name, id);
    }
    return tags;
  };
  const isAncestor = (a, b) => tryRun(['merge-base', '--is-ancestor', a, b]) !== null;

  return {
    shallow,
    commits,
    remoteTags,
    /** The merge base of HEAD and `target` (a branch name), as a SHA, or null when it can't be reached. */
    mergeBase(target) {
      const tracking = `refs/remotes/${remote}/${target}`;
      const spec = `+refs/heads/${target}:${tracking}`;
      if (!has(tracking) && !fetchTips([spec])) return null;
      const head = sha('HEAD');
      const found = () => tryRun(['merge-base', 'HEAD', tracking]);
      if (!found() && shallow()) {
        // HEAD's own commits, down to the target branch, and then the commit it branched from: the parent of the
        // oldest of them, which is the merge base, fetched alone (its SHA is in that commit, though it isn't here)
        fetchKeepingHistory([`--shallow-exclude=refs/heads/${target}`, head]);
        const own = (tryRun(['rev-list', head]) ?? '').split('\n').filter(Boolean);
        const edge = boundary();
        const parents = own.filter((c) => edge.has(c)).flatMap((c) => (tryRun(['cat-file', '-p', c]) ?? '').split('\n').filter((l) => l.startsWith('parent ')).map((l) => l.slice(7)));
        const base = parents.find((c) => tryRun(['cat-file', '-e', c]) === null) ?? parents[0];
        if (base) {
          if (!has(base)) fetchTips([base]);
          // The target branch's history back to that commit's time, which reaches it
          if (has(base)) reachBack(sha(tracking), when(base));
        }
      }
      // Anything the times missed (a commit dated before its parent): in steps
      deepenUntil([spec], () => !!found());
      return found();
    },
    /**
     * Whether `rev` (a tag name or a commit SHA) is an ancestor of `onto`: true or false, or null when it can't tell
     * (it can't be fetched, or `onto`'s history can't be deepened past it). A tag is fetched by name, a commit by SHA,
     * each with only its own commit; then `onto` is deepened until `rev` is in its history, or its oldest commit is
     * older than `rev`, when it isn't on it.
     */
    connect(rev, onto = 'HEAD') {
      const isTag = !/^[0-9a-f]{7,40}$/.test(rev);
      if (!has(rev) && !fetchTips([isTag ? `+refs/tags/${rev}:refs/tags/${rev}` : rev])) return null;
      const commit = has(rev);
      if (!commit) return null;
      const at = when(commit);
      // The oldest commit `onto`'s history has here (the shallow edge shows as a root)
      const oldest = () => Math.min(...(tryRun(['log', '--format=%ct', '--max-parents=0', onto]) ?? '').split('\n').filter(Boolean).map(Number));
      const settled = () => isAncestor(commit, onto) || !shallow() || oldest() < at;
      // `onto`'s history back to `rev`'s time reaches it if it's there; anything the times missed, in steps
      if (!settled()) reachBack(sha(onto), at);
      if (!deepenUntil([sha(onto)], settled)) return null;
      if (isAncestor(commit, onto)) return true;
      return !shallow() || oldest() < at ? false : null;
    },
    /** The last stable release tag in `ref`'s history, fetched by name, or null when it can't be reached. */
    lastStable(ref = 'HEAD') {
      const tags = remoteTags();
      if (!tags) return null;
      const stable = [...tags.keys()].filter((t) => STABLE.test(t)).sort((a, b) => newer(b, a));
      const reached = () => stable.find((t) => has(tags.get(t)) && isAncestor(tags.get(t), ref));
      // Newest first: each tag's own commit (for its time), then `ref`'s history back to that time. A tag made after
      // `ref` branched isn't in it, and the next older one is tried.
      for (const t of stable) {
        if (reached()) break;
        if (!shallow()) break;
        if (!has(`refs/tags/${t}`) && !fetchTips([`+refs/tags/${t}:refs/tags/${t}`])) return null;
        if (has(tags.get(t)) && !isAncestor(tags.get(t), ref)) reachBack(sha(ref), when(tags.get(t)));
      }
      if (!reached() && !deepenUntil([sha(ref)], () => !!reached())) return null;
      const tag = reached();
      if (tag && !has(`refs/tags/${tag}`)) fetch([`+refs/tags/${tag}:refs/tags/${tag}`]);
      return tag ?? null;
    },
    /** The tags `names`, fetched by name with only their own commit. Whether all were fetched. */
    tagTips(names) {
      const missing = names.filter((n) => !has(`refs/tags/${n}`));
      return !missing.length || fetchTips(missing.map((n) => `+refs/tags/${n}:refs/tags/${n}`));
    },
    /**
     * `ref` deepened until each group of paths (arrays) has a newest commit that isn't the clone's oldest, where the
     * shallow history stops and which stands in for every commit behind it. Whether every group is dated.
     */
    dated(groups, ref = 'HEAD') {
      const newest = (paths) => tryRun(['log', '-1', '--format=%H', ref, '--', ...paths]);
      const ok = () => {
        const edge = boundary();
        return groups.every((paths) => {
          const c = newest(paths);
          return c && !edge.has(c);
        });
      };
      return deepenUntil([sha(ref)], ok);
    },
  };
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(import.meta.filename)) {
  const [cmd, ...args] = process.argv.slice(2);
  const h = gitHistory({ cwd: process.cwd(), log: (m) => console.error(`git-history: ${m}`) });
  const done = (what, ok) => {
    console.log(`git-history: ${what} (${h.commits()} commits here, ${h.shallow() ? 'still shallow' : 'whole history'})`);
    process.exit(ok ? 0 : 1);
  };
  if (cmd === 'merge-base' && args[0]) {
    const base = h.mergeBase(args[0]);
    done(base ? `the merge base with ${args[0]} is ${base}` : `can't tell the merge base with ${args[0]}`, !!base);
  } else if (cmd === 'connect' && args[0]) {
    const r = h.connect(args[0], args[1] ?? 'HEAD');
    done(r === null ? `can't tell whether ${args[0]} is in ${args[1] ?? 'HEAD'}'s history` : `${args[0]} is${r ? '' : ' not'} in ${args[1] ?? 'HEAD'}'s history`, r !== null);
  } else if (cmd === 'last-stable') {
    const tag = h.lastStable(args[0] ?? 'HEAD');
    done(tag ? `the last stable release in ${args[0] ?? 'HEAD'}'s history is ${tag}` : `can't tell the last stable release in ${args[0] ?? 'HEAD'}'s history`, !!tag);
  } else if (cmd === 'docs') {
    // What the docs build reads (scripts/docs-build-inputs.sh): every release tag's own commit, for its model and its
    // name (scripts/docs-sdk-since.mjs, docs-releases.mjs); HEAD's history down to the last stable release, for the
    // betas and changes since it; and in a merge request, the merge base and its history down to that release too,
    // for the Unreleased entry (release-notes.mjs unreleased)
    const remote = h.remoteTags();
    const releases = remote ? [...remote.keys()].filter((t) => /^v\d+\.\d+\.\d+(-[0-9A-Za-z.]+)?$/.test(t)) : [];
    const tips = remote !== null && h.tagTips(releases);
    const stable = tips && h.lastStable('HEAD');
    const target = process.env.CI_MERGE_REQUEST_TARGET_BRANCH_NAME;
    const base = stable && target ? h.mergeBase(target) : null;
    const baseStable = !target || (base && h.lastStable(base));
    const ok = !!(tips && stable && baseStable);
    done(ok ? `${releases.length} release tags; HEAD's history down to ${stable}${target ? `; the merge base with ${target}, ${base}, and its last stable release` : ''}` : "can't tell what the docs need: the release tags, or the history down to the last stable release, couldn't be fetched", ok);
  } else if (cmd === 'tags' && args.length) {
    done(`the tags ${args.join(', ')}`, h.tagTips(args));
  } else {
    console.error('Usage: node scripts/git-history.mjs merge-base <target> | connect <rev> [<onto>] | last-stable [<ref>] | tags <name>…');
    process.exit(2);
  }
}
