// Which SDK release each operation arrived in, for the reference's Since row ("Caitlyn 5.149.0 · SDKs 0.10.0"): from
// the release tags' committed model snapshots (model/model.json at each tag), each read once per build.
//
//   - An operation's SDK version is the first stable tag (vX.Y.Z) whose model has it.
//   - If no stable tag has it yet, the first beta tag that does (vX.Y.Z-beta.N), marked as a beta. Once a stable tag
//     has it, the next build shows that stable version instead.
//   - An operation from before the first tag with a model snapshot gets that tag: the earliest the SDKs can say.
//   - An operation no tag has (on main since the newest tag) gets none.
//
// A build that publishes (the live one: DOCS_LIVE=on, a v* tag, or the default branch, as scripts/docs-build-inputs.sh
// decides) fails when the tags can't be read; any other build warns and leaves the SDK version out. In CI,
// scripts/docs-build-inputs.sh fetches every release tag's own commit and HEAD's history down to the last stable
// release first (scripts/git-history.mjs docs).
//
//   node scripts/docs-sdk-since.mjs        prints each operation's SDK version as JSON; exits 1 when a build that
//                                          publishes could not read the tags
import { execFileSync } from 'node:child_process';
import path from 'node:path';

export const MODEL_PATH = 'model/model.json';
const STABLE = /^v(\d+)\.(\d+)\.(\d+)$/;
const ANY = /^v(\d+)\.(\d+)\.(\d+)(?:-beta\.(\d+))?$/;

/** Whether this build publishes, as scripts/docs-build-inputs.sh decides */
export const publishes = (env = process.env) =>
  env.DOCS_LIVE === 'on' || !!env.CI_COMMIT_TAG || (!!env.CI_COMMIT_BRANCH && env.CI_COMMIT_BRANCH === (env.CI_DEFAULT_BRANCH || 'main'));

/** Release tags in version order, oldest first, a beta before its stable release (v0.12.0-beta.1 < v0.12.0) */
export function sortTags(tags) {
  const key = (t) => {
    const m = ANY.exec(t);
    return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? Infinity : Number(m[4])];
  };
  return tags.filter((t) => ANY.test(t)).sort((a, b) => {
    const x = key(a), y = key(b);
    for (let i = 0; i < 4; i++) if (x[i] !== y[i]) return x[i] - y[i];
    return 0;
  });
}

/** The operation names in a model (local names of its operation shapes) */
export const operationNames = (model) =>
  new Set(Object.entries(model.shapes ?? {}).filter(([, s]) => s.type === 'operation').map(([id]) => id.split('#').pop()));

/**
 * Each operation's SDK version: Map name -> { version, beta }. `tags` are release tag names; `operationsAt(tag)` the
 * operation names that tag's model has, or null when it has no model snapshot. Pure: a test gives its own.
 */
export function sdkSince(tags, operationsAt) {
  const since = new Map();
  const betaOnly = new Map();
  for (const tag of sortTags(tags)) {
    const ops = operationsAt(tag);
    if (!ops) continue;
    const stable = STABLE.test(tag);
    for (const name of ops) {
      if (since.has(name)) continue;
      if (stable) {
        since.set(name, { version: tag.slice(1), beta: false });
        betaOnly.delete(name);
      } else if (!betaOnly.has(name)) betaOnly.set(name, { version: tag.slice(1), beta: true });
    }
  }
  for (const [name, v] of betaOnly) if (!since.has(name)) since.set(name, v);
  return since;
}

/**
 * The build's SDK versions, from the checkout's tags: { since, problems }. Each tag's model is read once. A problem is
 * anything that makes the versions untrustworthy (no git, no release tags, a tag's model unreadable); a build that
 * publishes fails on one (scripts/docs-build.mjs), any other warns.
 */
export function loadSdkSince({ cwd = path.resolve(import.meta.dirname, '..') } = {}) {
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 512 * 1024 * 1024 });
  const problems = [];
  let tags = [];
  try {
    // The release tags in HEAD's history. A CI checkout has each tag's own commit but only HEAD's history down to the
    // last stable release (scripts/git-history.mjs docs): so a tag older than the newest stable one in HEAD's history
    // counts as in it too, as every release before it is (each is a commit on main, in order)
    const merged = new Set(git('tag', '--list', 'v[0-9]*', '--merged', 'HEAD').split('\n').filter((t) => ANY.test(t)));
    const newestStable = sortTags([...merged].filter((t) => STABLE.test(t))).at(-1);
    const all = git('tag', '--list', 'v[0-9]*').split('\n').filter((t) => ANY.test(t));
    const older = (t) => !!newestStable && t !== newestStable && sortTags([t, newestStable])[0] === t;
    tags = all.filter((t) => merged.has(t) || older(t));
  } catch (e) {
    problems.push(`could not list the release tags: ${e.stderr?.toString().trim() || e.message}`);
  }
  if (!problems.length && !tags.some((t) => STABLE.test(t))) problems.push('the checkout has no stable release tag, so no operation would show the SDK release it arrived in');
  const cache = new Map();
  const operationsAt = (tag) => {
    if (!cache.has(tag)) {
      let ops = null;
      try {
        ops = operationNames(JSON.parse(git('show', `${tag}:${MODEL_PATH}`)));
      } catch (e) {
        // A tag from before the model was committed has none; anything else is a problem
        if (!/does not exist|exists on disk, but not in/.test(e.stderr?.toString() ?? '')) problems.push(`could not read ${MODEL_PATH} at ${tag}: ${e.stderr?.toString().trim() || e.message}`);
      }
      cache.set(tag, ops);
    }
    return cache.get(tag);
  };
  const since = problems.length ? new Map() : sdkSince(tags, operationsAt);
  return { since: problems.length ? new Map() : since, problems };
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const { since, problems } = loadSdkSince({ cwd: process.cwd() });
  for (const p of problems) console.error(`${publishes() ? 'error' : 'warning'}: ${p}`);
  if (problems.length && publishes()) process.exit(1);
  process.stdout.write(`${JSON.stringify(Object.fromEntries(since), null, 2)}\n`);
}
