// Tests for the beta and stable channels (scripts/model-channel.mjs): which channel a checkout builds, what the stable
// channel's model leaves out, that a model with no experimental operation gives the same files on both, that a beta
// changing only experimental operations is no stable release (scripts/release-analyzer.mjs), and that the release
// commit deletes what the stable channel removed (scripts/release-stage.mjs). scripts/channel-check.sh runs the
// generators themselves on the same fixture. The CI job release:scripts runs this:
//   node --test scripts/model-channel.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { GENERATED, channel, experimentalOperations, stableChange, stableDigest, stableModel } from './model-channel.mjs';
import { OWN, SHARED, withExperimental } from './model-channel-fixture.mjs';
import { analyze } from './release-analyzer.mjs';

const root = path.resolve(import.meta.dirname, '..');
const model = () => JSON.parse(fs.readFileSync(path.join(root, 'model/model.json'), 'utf8'));
const lock = JSON.parse(fs.readFileSync(path.join(root, 'model/model.lock.json'), 'utf8'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'model-channel-'));
test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
const OP = 'ai.caitlyn.v3#GetExperimentalSummary';
const SERVICE = 'ai.caitlyn.v3#Caitlyn';

test("a checkout builds VERSION's channel: a pre-release version is beta, a release stable, unless SDK_CHANNEL says", () => {
  assert.equal(channel({ env: {}, version: '0.12.0-beta.3' }), 'beta');
  assert.equal(channel({ env: {}, version: '0.12.0' }), 'stable');
  assert.equal(channel({ env: { SDK_CHANNEL: 'beta' }, version: '0.12.0' }), 'beta');
  assert.equal(channel({ env: { SDK_CHANNEL: 'stable' }, version: '0.12.0-beta.3' }), 'stable');
  assert.throws(() => channel({ env: { SDK_CHANNEL: 'nightly' }, version: '0.12.0' }), /beta or stable/);
});

test('the stable channel leaves out an experimental operation and the shapes only it uses, and keeps what others share', () => {
  const beta = withExperimental();
  assert.deepEqual(experimentalOperations(beta), [OP]);
  const { ast: stable, removed } = stableModel(beta);
  assert.deepEqual(removed, [...OWN].sort());
  for (const id of OWN) assert.ok(beta.shapes[id] && !stable.shapes[id], `${id} is in the stable model`);
  for (const id of SHARED) assert.ok(stable.shapes[id], `${id}, which other operations use, was left out`);
  assert.ok(!stable.shapes[SERVICE].operations.some((o) => o.target === OP));
  assert.equal(stable.shapes[SERVICE].operations.length, beta.shapes[SERVICE].operations.length - 1);
  // Everything else is as it was
  for (const [id, s] of Object.entries(beta.shapes)) if (!OWN.includes(id) && id !== SERVICE) assert.deepEqual(stable.shapes[id], s, id);
});

test('preview, and beta (its older name), and ga ship in the stable channel: only experimental is left out', () => {
  for (const level of ['preview', 'beta', 'ga']) {
    const m = withExperimental();
    m.shapes[OP].traits['ai.caitlyn.traits#stability'] = level;
    assert.deepEqual(experimentalOperations(m), [], level);
    assert.equal(stableModel(m).ast, m, level);
  }
});

test('with no experimental operation, prepare-model writes the same bytes for both channels', () => {
  const prepare = (forChannel, input, out) => {
    const run = spawnSync('node', [path.join(root, 'scripts/prepare-model.mjs'), '--dev', input, out], { encoding: 'utf8', env: { ...process.env, SDK_CHANNEL: forChannel } });
    assert.equal(run.status, 0, run.stderr);
    return fs.readFileSync(out);
  };
  const input = path.join(root, 'model/model.json');
  assert.deepEqual(experimentalOperations(model()), [], 'the committed model has an experimental operation: this test needs one without');
  assert.ok(prepare('stable', input, path.join(tmp, 'stable.json')).equals(prepare('beta', input, path.join(tmp, 'beta.json'))));
  // And with one, they differ by exactly it
  const fixture = path.join(tmp, 'fixture.json');
  fs.writeFileSync(fixture, JSON.stringify(withExperimental()));
  const stable = JSON.parse(prepare('stable', fixture, path.join(tmp, 'fx-stable.json')));
  const beta = JSON.parse(prepare('beta', fixture, path.join(tmp, 'fx-beta.json')));
  assert.ok(beta.shapes[OP] && !stable.shapes[OP]);
});

test("a beta that only adds an experimental operation leaves the stable model as it was; promoting it changes it", () => {
  // The model before the operation arrived (with the stability trait's new values, as the fixture has them)
  const before = stableDigest(withExperimental(undefined, { operation: false }), lock);
  assert.equal(stableDigest(withExperimental(), lock), before, 'adding an experimental operation changed the stable channel');
  const promoted = withExperimental();
  promoted.shapes[OP].traits['ai.caitlyn.traits#stability'] = 'preview';
  assert.notEqual(stableDigest(promoted, lock), before);
  const changed = withExperimental();
  changed.shapes['ai.caitlyn.v3#GetCaller'].traits['smithy.api#documentation'] += ' Now with more.';
  assert.notEqual(stableDigest(changed, lock), before, 'a change to a preview operation left the stable channel alone');
});

// stableChange decides model:main's Stable-Release trailer: `same` and `documentation` give Stable-Release: none
test('stableChange: same, documentation only, or changed, as the stable channel\'s generators would see it', () => {
  const doc = 'smithy.api#documentation';
  const base = withExperimental();
  const edit = (f) => {
    const m = withExperimental();
    f(m);
    return m;
  };
  const change = (m) => stableChange(base, lock, m, lock);
  // The same stable model, or one whose only change is to the experimental operation: same
  assert.equal(change(withExperimental()), 'same');
  assert.equal(change(edit((m) => (m.shapes[OP].traits['smithy.api#title'] = 'Another title'))), 'same');
  // A stable operation's description reworded: documentation, alone or beside an experimental change
  assert.equal(change(edit((m) => (m.shapes['ai.caitlyn.v3#GetCaller'].traits[doc] += ' Now with more.'))), 'documentation');
  assert.equal(change(edit((m) => {
    m.shapes['ai.caitlyn.v3#GetCaller'].traits[doc] += ' Now with more.';
    m.shapes[OP].traits['smithy.api#title'] = 'Another title';
  })), 'documentation');
  // A real stable change, alone or with a description change: changed
  assert.equal(change(edit((m) => (m.shapes['ai.caitlyn.v3#GetCaller'].traits['smithy.api#title'] = 'The caller'))), 'changed');
  assert.equal(change(edit((m) => {
    m.shapes['ai.caitlyn.v3#GetCaller'].traits[doc] += ' Now with more.';
    m.shapes['ai.caitlyn.v3#GetCaller'].traits['smithy.api#title'] = 'The caller';
  })), 'changed');
  // Promoting the experimental operation: changed
  assert.equal(change(edit((m) => (m.shapes[OP].traits['ai.caitlyn.traits#stability'] = 'preview'))), 'changed');
  // Order a generator reads: a stable structure's members reordered, or the keys inside an object-valued trait
  const output = 'ai.caitlyn.v3#GetCallerOutput';
  assert.equal(change(edit((m) => (m.shapes[output].members = Object.fromEntries(Object.entries(m.shapes[output].members).reverse())))), 'changed');
  assert.equal(change(edit((m) => (m.shapes['ai.caitlyn.v3#GetCaller'].traits['smithy.api#http'] = Object.fromEntries(Object.entries(m.shapes['ai.caitlyn.v3#GetCaller'].traits['smithy.api#http']).reverse())))), 'changed');
  // Order nothing reads: a traits map or the shapes map reordered is the same
  assert.equal(change(edit((m) => (m.shapes['ai.caitlyn.v3#GetCaller'].traits = Object.fromEntries(Object.entries(m.shapes['ai.caitlyn.v3#GetCaller'].traits).reverse())))), 'same');
  assert.equal(change(edit((m) => (m.shapes = Object.fromEntries(Object.entries(m.shapes).reverse())))), 'same');
  // The stamp a lock gives @since("next") is part of the stable model
  const next = edit((m) => (m.shapes['ai.caitlyn.v3#GetCaller'].traits['ai.caitlyn.traits#since'] = 'next'));
  assert.equal(stableChange(next, { ...lock, stampNext: '5.200.0' }, next, { ...lock, stampNext: '5.201.0' }), 'changed');
  assert.equal(stableChange(next, { ...lock, stampNext: '5.200.0' }, next, { ...lock, stampNext: '5.200.0' }), 'same');
});

test("model:main's Stable-Release: none beta is no stable release, and the promotion after it is", () => {
  const files = { exp: ['typescript/packages/sdk/src/commands/GetExperimentalSummaryCommand.ts'], promote: ['typescript/packages/sdk/src/commands/GetExperimentalSummaryCommand.ts'] };
  const run = (commits) => analyze(commits, { filesOf: (h) => files[h], lastVersion: '0.12.0' }).type;
  const exp = { hash: 'exp', message: 'feat(model): regenerate the SDKs from app commit e2b58500d962\n\nBuilt from the app\'s model.\n\nBeta: v0.13.0-beta.1\nStable-Release: none (only experimental operations changed, which a stable release leaves out)' };
  const promote = { hash: 'promote', message: 'feat(model): regenerate the SDKs from app commit 96057339aaaa\n\nBeta: v0.13.0-beta.2' };
  assert.equal(run([exp]), null);
  assert.equal(run([exp, promote]), 'minor');
});

test('the release commit deletes the generated files the stable channel removed, and nothing else', () => {
  const repo = path.join(tmp, 'release');
  for (const f of ['scripts/release-stage.mjs', 'scripts/model-channel.mjs', 'scripts/model-diff.mjs', 'VERSION']) {
    fs.mkdirSync(path.dirname(path.join(repo, f)), { recursive: true });
    fs.copyFileSync(path.join(root, f), path.join(repo, f));
  }
  const cmd = 'typescript/packages/sdk/src/commands/GetExperimentalSummaryCommand.ts';
  const client = 'typescript/packages/sdk/src/CaitlynClient.ts';
  for (const f of [cmd, client, 'go/core/client.go']) {
    fs.mkdirSync(path.dirname(path.join(repo, f)), { recursive: true });
    fs.writeFileSync(path.join(repo, f), 'beta\n');
  }
  const env = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.com', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.com' };
  const git = (...a) => execFileSync('git', a, { cwd: repo, env, encoding: 'utf8' }).trim();
  git('init', '-q');
  git('add', '-A');
  git('commit', '-q', '-m', 'main');
  // What the stamp-version job's artifacts bring: the regenerated client, and the list of what it removed
  fs.writeFileSync(path.join(repo, client), 'stable\n');
  fs.mkdirSync(path.join(repo, 'build'));
  fs.writeFileSync(path.join(repo, 'build/stable-removed.txt'), `${cmd}\n`);
  const run = spawnSync('node', ['scripts/release-stage.mjs'], { cwd: repo, env, encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  assert.deepEqual(git('diff', '--cached', '--name-status').split('\n').sort(), [`D\t${cmd}`, `M\t${client}`]);
  // A path outside the generated code is never deleted
  fs.writeFileSync(path.join(repo, 'build/stable-removed.txt'), 'go/core/client.go\nVERSION\n');
  const refused = spawnSync('node', ['scripts/release-stage.mjs'], { cwd: repo, env, encoding: 'utf8' });
  assert.notEqual(refused.status, 0);
  assert.match(refused.stderr, /VERSION is not generated code, so the release deletes nothing/);
  assert.ok(fs.existsSync(path.join(repo, 'go/core/client.go')), 'it deleted a file before refusing');
  assert.ok(GENERATED.includes('go'));
});
