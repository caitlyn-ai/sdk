// Which SDK release each operation arrived in (scripts/docs-sdk-since.mjs), for the reference's Since row: the first
// stable tag whose committed model has it, else the first beta that does, marked as a beta. Run: npm test (in docs/site).
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { loadSdkSince, sdkSince, sortTags } from '../../../scripts/docs-sdk-since.mjs';
import { sinceCell } from '../../../scripts/docs-reference.mjs';

const root = path.resolve(import.meta.dirname, '../../..');

// The tags' models, as fixtures: v0.0.1 predates the model snapshot (it has none)
const MODELS = {
  'v0.0.1': null,
  'v0.1.0': ['GetAgent'],
  'v0.2.0': ['GetAgent', 'ListAgents'],
  'v0.3.0-beta.1': ['GetAgent', 'ListAgents', 'CopyAgent'],
  'v0.3.0': ['GetAgent', 'ListAgents', 'CopyAgent'],
  'v0.4.0-beta.1': ['GetAgent', 'ListAgents', 'CopyAgent', 'WatchAgent'],
  'v0.4.0-beta.2': ['GetAgent', 'ListAgents', 'CopyAgent', 'WatchAgent', 'PauseAgent'],
};
const at = (tag) => (MODELS[tag] ? new Set(MODELS[tag]) : null);

test('an operation arrives in the first stable tag that has it, or the first beta while no stable one does', () => {
  // Given in any order: the tags are read oldest first, a beta before its own stable release
  const since = sdkSince(Object.keys(MODELS).reverse(), at);
  // In the first stable tag with a model snapshot. It is also there from before it (v0.0.1 has no snapshot): an
  // operation older than the first snapshot gets the first tag that has one, the earliest the SDKs can say
  assert.deepEqual(since.get('GetAgent'), { version: '0.1.0', beta: false });
  // Added in a later stable tag
  assert.deepEqual(since.get('ListAgents'), { version: '0.2.0', beta: false });
  // In a beta, then promoted: the stable release it arrived in, with no marker
  assert.deepEqual(since.get('CopyAgent'), { version: '0.3.0', beta: false });
  // Only in betas: the first beta that has it, marked
  assert.deepEqual(since.get('WatchAgent'), { version: '0.4.0-beta.1', beta: true });
  assert.deepEqual(since.get('PauseAgent'), { version: '0.4.0-beta.2', beta: true });
  // No tag has it: none
  assert.equal(since.get('DeleteAgent'), undefined);
  assert.deepEqual(sortTags(['v0.10.0', 'v0.9.0', 'v0.10.0-beta.2', 'v0.10.0-beta.10', 'go/v0.9.0']), ['v0.9.0', 'v0.10.0-beta.2', 'v0.10.0-beta.10', 'v0.10.0']);
});

test('the Since cell names the Caitlyn release and the SDK release, a beta marked and linked to its install commands', () => {
  const sdk = new Map([['ListAgents', { version: '0.10.0', beta: false }], ['WatchAgent', { version: '0.12.0-beta.1', beta: true }]]);
  assert.equal(sinceCell({ name: 'ListAgents', since: '5.149.0' }, sdk), 'Caitlyn 5.149.0 · SDKs 0.10.0');
  assert.equal(sinceCell({ name: 'WatchAgent', since: '5.157.0' }, sdk), 'Caitlyn 5.157.0 · SDKs 0.12.0-beta.1 · [Beta](/getting-started/#install-a-beta "Beta: not in a stable release yet")');
  // No SDK release known (no tag has it, or the tags couldn't be read): the Caitlyn release alone, as before
  assert.equal(sinceCell({ name: 'DeleteAgent', since: '5.149.0' }, sdk), 'Caitlyn 5.149.0');
  // The site's cell: the SDK release on a line of its own, with no "·"; a beta's label beside it on that line
  assert.equal(sinceCell({ name: 'ListAgents', since: '5.149.0' }, sdk, { site: true }), 'Caitlyn 5.149.0<br>SDKs 0.10.0');
  assert.equal(sinceCell({ name: 'WatchAgent', since: '5.157.0' }, sdk, { site: true }), 'Caitlyn 5.157.0<br>SDKs 0.12.0-beta.1 [Beta](/getting-started/#install-a-beta "Beta: not in a stable release yet")');
  assert.equal(sinceCell({ name: 'DeleteAgent', since: '5.149.0' }, sdk, { site: true }), 'Caitlyn 5.149.0');
});

test('this checkout\'s real tags give every operation they have an SDK release', { skip: execFileSync('git', ['tag', '--list', 'v[0-9]*.[0-9]*.[0-9]*'], { cwd: root, encoding: 'utf8' }).trim() ? false : 'no release tags in this checkout' }, () => {
  const { since, problems } = loadSdkSince({ cwd: root });
  assert.deepEqual(problems, []);
  assert.ok(since.size > 0);
  for (const [name, v] of since) assert.match(v.version, /^\d+\.\d+\.\d+(-beta\.\d+)?$/, name);
});

test('a build that publishes stops when it can\'t read the release tags; any other warns and carries on', (t) => {
  // A checkout with no release tags at all
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sdk-since-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd: dir, stdio: 'ignore', env: { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.com', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.com' } });
  git('init', '-q');
  git('commit', '-q', '--allow-empty', '-m', 'init');
  const run = (env) => spawnSync(process.execPath, [path.join(root, 'scripts/docs-sdk-since.mjs')], { cwd: dir, encoding: 'utf8', env: { PATH: process.env.PATH, HOME: process.env.HOME, ...env } });
  const live = run({ DOCS_LIVE: 'on' });
  assert.equal(live.status, 1, live.stderr);
  assert.match(live.stderr, /^error: the checkout has no stable release tag/m);
  const onMain = run({ CI_COMMIT_BRANCH: 'main', CI_DEFAULT_BRANCH: 'main' });
  assert.equal(onMain.status, 1);
  const preview = run({});
  assert.equal(preview.status, 0, preview.stderr);
  assert.match(preview.stderr, /^warning: the checkout has no stable release tag/m);
  assert.equal(preview.stdout.trim(), '{}');
});
