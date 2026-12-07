// The two channels the SDKs are built for, and the model each one is generated from:
//   beta    every public operation, `experimental` included: model:main's builds and every v<x.y.z>-beta.<n> tag
//   stable  the same, less the `experimental` operations and the shapes nothing else uses: a stable release
// `experimental` ships only in the betas; `preview` (`beta`, its older name, until the app's rename lands) and `ga`
// ship in both. scripts/prepare-model.mjs writes build/model/model.json for the channel, so every generator (the four
// SDKs and the CLI's manifest), the conformance cases and the suites see the same operations.
//
// Which channel: SDK_CHANNEL (beta or stable) when set, else VERSION's: a pre-release version (0.12.0-beta.1) is
// beta and a release (0.12.0) stable. So the committed generated code always matches the version it carries: main
// holds the beta output while it names a beta, and the release commit, which stamps a release version, holds the
// stable output (the stamp-version job regenerates it, scripts/stamp-stable.sh). model:main sets SDK_CHANNEL=beta.
//
//   node scripts/model-channel.mjs channel                         the channel this checkout generates for
//   node scripts/model-channel.mjs generated                       the paths generation writes (GENERATED)
//   node scripts/model-channel.mjs experimental [model.json]       the experimental operations, one a line (exit 1
//                                                                  when there are none)
//   node scripts/model-channel.mjs stable-digest <model> <lock>    a digest of the stable channel's prepared model:
//                                                                  two snapshots with the same one give the same
//                                                                  stable output. A debugging aid: no job runs it;
//                                                                  model:main decides with stable-change
//   node scripts/model-channel.mjs stable-change <old model> <old lock> <new model> <new lock>
//                                                                  how the stable channel's prepared model changed:
//                                                                  same, documentation (only, as documentationOnly
//                                                                  says) or changed (model:main's Stable-Release
//                                                                  trailer)
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { assemble, canonical, containedOperations, documentationOnly, reachable, stabilityOf } from './model-diff.mjs';

export const root = path.resolve(import.meta.dirname, '..');
const STABILITY = 'ai.caitlyn.traits#stability';
const SINCE = 'ai.caitlyn.traits#since';

/**
 * What scripts/generate.sh writes from the model, beside VERSION's stamped files: the paths a stable release's commit
 * replaces with the stable channel's (scripts/stamp-stable.sh, scripts/release-stage.mjs).
 */
export const GENERATED = ['typescript/packages/sdk', 'python/caitlyn', 'go', 'rust/caitlyn-sdk', 'cli/internal/spec', 'conformance/cases', 'docs/cli/tree.json'];

/** The channel to generate for: SDK_CHANNEL, else VERSION's (a pre-release version is beta). */
export function channel({ env = process.env, version = fs.readFileSync(path.join(root, 'VERSION'), 'utf8').trim() } = {}) {
  if (env.SDK_CHANNEL) {
    if (!['beta', 'stable'].includes(env.SDK_CHANNEL)) throw new Error(`SDK_CHANNEL is ${env.SDK_CHANNEL}: beta or stable`);
    return env.SDK_CHANNEL;
  }
  return version.includes('-') ? 'beta' : 'stable';
}

/** The service's experimental operations (assembled, so an `apply`'d stability counts), sorted. */
export function experimentalOperations(ast) {
  const shapes = assemble(ast);
  return [...containedOperations(shapes)].filter((id) => stabilityOf(shapes[id].traits?.[STABILITY]) === 'experimental').sort();
}

/** The shape ids a resource or the service point at beyond what model-diff's neighbours follow. */
function bindings(s) {
  const out = [];
  for (const v of Object.values(s.identifiers ?? {})) out.push(v.target);
  for (const v of Object.values(s.properties ?? {})) out.push(v.target);
  for (const k of ['create', 'put', 'read', 'update', 'delete', 'list']) if (s[k]) out.push(s[k].target);
  for (const k of ['operations', 'collectionOperations', 'resources', 'errors']) for (const o of s[k] ?? []) out.push(o.target);
  return out;
}

/**
 * The stable channel's model: `ast` less its experimental operations and every shape that only they reach. A shape
 * anything else reaches (another operation, the service's errors, a resource's identifiers, a trait's value, a
 * shape outside the service) stays. Returns { ast, removed }: with no experimental operation, `ast` itself, so the
 * stable output is the beta output byte for byte.
 */
export function stableModel(ast) {
  const experimental = new Set(experimentalOperations(ast));
  if (!experimental.size) return { ast, removed: [] };
  const shapes = assemble(ast);
  const theirs = reachable(shapes, experimental);
  // What everything else reaches: every shape outside the experimental operations' reach is a root, and what it
  // binds or points at stays
  const roots = Object.keys(shapes).filter((id) => !theirs.has(id));
  const kept = reachable(shapes, [...roots, ...roots.flatMap((id) => bindings(shapes[id]).filter((t) => !experimental.has(t)))]);
  for (const id of experimental) kept.delete(id);
  const removed = [...theirs].filter((id) => !kept.has(id)).sort();
  const gone = new Set(removed);
  const out = structuredClone(ast);
  for (const [id, s] of Object.entries(out.shapes)) {
    // An `apply` belongs to the shape (or member) it applies to
    if (gone.has(id) || (s.type === 'apply' && gone.has(id.split('$')[0]))) {
      delete out.shapes[id];
      continue;
    }
    if (s.type !== 'service' && s.type !== 'resource') continue;
    for (const k of ['create', 'put', 'read', 'update', 'delete', 'list']) if (s[k] && gone.has(s[k].target)) delete s[k];
    for (const k of ['operations', 'collectionOperations', 'resources', 'errors']) {
      if (!s[k]) continue;
      s[k] = s[k].filter((o) => !gone.has(o.target));
      if (!s[k].length) delete s[k];
    }
  }
  return { ast: out, removed };
}

/** The model as prepare-model writes it for `forChannel`: @since("next") stamped with `stampNext`, then the channel's filter. */
export function prepared(ast, { stampNext = null, forChannel = 'beta' } = {}) {
  const copy = structuredClone(ast);
  delete copy.metadata?.validators;
  delete copy.metadata?.suppressions;
  for (const shape of Object.values(copy.shapes)) {
    for (const traits of [shape.traits, ...Object.values(shape.members ?? {}).map((m) => m.traits)]) {
      if (traits?.[SINCE] === 'next') {
        if (!/^\d+\.\d+\.\d+$/.test(stampNext ?? '')) throw new Error('prepare-model: the model contains @since("next") and model.lock.json has no stampNext release number.');
        traits[SINCE] = stampNext;
      }
    }
  }
  return forChannel === 'stable' ? stableModel(copy) : { ast: copy, removed: [] };
}

/**
 * A digest of the stable channel's prepared model: the same digest, the same stable output from the same generators.
 * It reads the model as scripts/model-diff.mjs canonical does: key order ignored only where no generator reads it, so
 * a reordered `members` map or the keys inside a trait's value (the order of a struct's fields, of the CLI's
 * @filterable) give another digest. Nothing keeps a digest: model:main compares two in one run.
 */
export function stableDigest(ast, lock) {
  const { ast: stable } = prepared(ast, { stampNext: lock.stampNext || null, forChannel: 'stable' });
  return crypto.createHash('sha256').update(canonical(stable)).digest('hex');
}

/**
 * How the stable channel changes from one snapshot to another: 'same' (the same stable output), 'documentation' (its
 * prepared models differ only in documentation, scripts/model-diff.mjs documentationOnly, so a stable release's
 * packages would differ only in doc comments and help text) or 'changed'. model:main's beta says Stable-Release: none
 * unless it is 'changed', so the next stable release counts no beta that changes, for the stable channel, only
 * experimental operations or documentation.
 */
export function stableChange(oldAst, oldLock, newAst, newLock) {
  if (stableDigest(oldAst, oldLock) === stableDigest(newAst, newLock)) return 'same';
  const stable = (ast, lock) => prepared(ast, { stampNext: lock.stampNext || null, forChannel: 'stable' }).ast;
  return documentationOnly(stable(oldAst, oldLock), stable(newAst, newLock)) ? 'documentation' : 'changed';
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(import.meta.filename)) {
  const [cmd, a, b, c, d] = process.argv.slice(2);
  const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
  if (cmd === 'generated') {
    console.log(GENERATED.join('\n'));
  } else if (cmd === 'channel') {
    console.log(channel());
  } else if (cmd === 'experimental') {
    const ops = experimentalOperations(readJson(a ?? path.join(root, 'model/model.json')));
    if (ops.length) console.log(ops.join('\n'));
    process.exit(ops.length ? 0 : 1);
  } else if (cmd === 'stable-digest' && a && b) {
    console.log(stableDigest(readJson(a), readJson(b)));
  } else if (cmd === 'stable-change' && a && b && c && d) {
    console.log(stableChange(readJson(a), readJson(b), readJson(c), readJson(d)));
  } else {
    console.error('Usage: node scripts/model-channel.mjs channel | experimental [model.json] | stable-digest <model.json> <model.lock.json> | stable-change <old model> <old lock> <new model> <new lock>');
    process.exit(2);
  }
}

