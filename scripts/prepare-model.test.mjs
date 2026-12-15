// Tests for scripts/prepare-model.mjs: its dev mode (the app's local loop, scripts/dev-sdk.sh), the lock check, and the
// beta channel's model it writes on every channel for the generator tests. scripts/test-typescript.sh runs it:
//   node --test scripts/prepare-model.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { withExperimental } from './model-channel-fixture.mjs';

const root = path.resolve(import.meta.dirname, '..');
const script = path.join(import.meta.dirname, 'prepare-model.mjs');
const lock = JSON.parse(fs.readFileSync(path.join(root, 'model/model.lock.json'), 'utf8'));
const SINCE = 'ai.caitlyn.traits#since';

/** A model that is not the locked snapshot: one shape and one member @since("next"), and the lint metadata. */
function devModel(dir) {
  const model = {
    smithy: '2.0',
    metadata: { validators: [{ name: 'X' }], suppressions: [{ id: 'Y' }], kept: true },
    shapes: {
      'ai.caitlyn.v3#Thing': { type: 'structure', traits: { [SINCE]: 'next' }, members: { name: { target: 'smithy.api#String', traits: { [SINCE]: 'next' } } } },
      'ai.caitlyn.v3#Old': { type: 'structure', traits: { [SINCE]: '5.1.0' } },
    },
  };
  const file = path.join(dir, 'source.json');
  fs.writeFileSync(file, JSON.stringify(model));
  return file;
}

test('dev mode reads the given model, skips the lock check, stamps stampNext and writes only the given output', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prepare-model-'));
  const input = devModel(dir);
  const output = path.join(dir, 'out', 'model.json');
  const snapshot = path.join(root, 'build/model/model.json');
  const before = fs.existsSync(snapshot) ? fs.statSync(snapshot).mtimeMs : undefined;
  const out = execFileSync(process.execPath, [script, '--dev', input, output], { encoding: 'utf8' });
  const ast = JSON.parse(fs.readFileSync(output, 'utf8'));
  // the lock's stampNext, or with a published lock (no stampNext) the minor release after its version
  const want = lock.stampNext || `${lock.version.split('.')[0]}.${Number(lock.version.split('.')[1]) + 1}.0`;
  assert.equal(ast.shapes['ai.caitlyn.v3#Thing'].traits[SINCE], want, 'next is stamped with the release it arrives in');
  assert.equal(ast.shapes['ai.caitlyn.v3#Thing'].members.name.traits[SINCE], want);
  assert.equal(ast.shapes['ai.caitlyn.v3#Old'].traits[SINCE], '5.1.0', 'a release number is left alone');
  assert.deepEqual(ast.metadata, { kept: true }, 'the lint metadata is removed, the rest kept');
  assert.match(out, /from the dev model/);
  const after = fs.existsSync(snapshot) ? fs.statSync(snapshot).mtimeMs : undefined;
  assert.equal(after, before, 'build/model/model.json, which make generate reads, is untouched');
});

test('without --dev, a model that does not match the lock is refused', () => {
  // The normal path reads model/model.json; here only its check is exercised, against a copy of the script in a
  // checkout-shaped temporary directory whose snapshot differs from its lock.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prepare-model-'));
  fs.mkdirSync(path.join(dir, 'scripts'));
  fs.mkdirSync(path.join(dir, 'model'));
  fs.copyFileSync(script, path.join(dir, 'scripts', 'prepare-model.mjs'));
  // and the channel filter it imports (scripts/model-channel.mjs)
  for (const f of ['model-channel.mjs', 'model-diff.mjs']) fs.copyFileSync(path.join(path.dirname(script), f), path.join(dir, 'scripts', f));
  fs.copyFileSync(devModel(dir), path.join(dir, 'model', 'model.json'));
  fs.writeFileSync(path.join(dir, 'model', 'model.lock.json'), JSON.stringify({ sha256: '0'.repeat(64), stampNext: lock.stampNext }));
  const r = spawnSync(process.execPath, [path.join(dir, 'scripts', 'prepare-model.mjs')], { encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /model\/model\.lock\.json says/);
  assert.ok(!fs.existsSync(path.join(dir, 'build/model/model.json')), 'nothing written');
});

test('dev mode takes exactly an input and an output', () => {
  const r = spawnSync(process.execPath, [script, '--dev', 'only-one.json'], { encoding: 'utf8' });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /usage/);
});

test('on the stable channel the generators read a model without the experimental operations, and their tests the beta one', () => {
  // A checkout-shaped temporary directory whose locked snapshot has an experimental operation
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prepare-model-'));
  fs.mkdirSync(path.join(dir, 'scripts'));
  fs.mkdirSync(path.join(dir, 'model'));
  for (const f of ['prepare-model.mjs', 'model-channel.mjs', 'model-diff.mjs']) fs.copyFileSync(path.join(import.meta.dirname, f), path.join(dir, 'scripts', f));
  const raw = JSON.stringify(withExperimental());
  fs.writeFileSync(path.join(dir, 'model', 'model.json'), raw);
  fs.writeFileSync(path.join(dir, 'model', 'model.lock.json'), JSON.stringify({ ...lock, sha256: crypto.createHash('sha256').update(raw).digest('hex') }));
  fs.writeFileSync(path.join(dir, 'VERSION'), '1.0.0\n');
  execFileSync(process.execPath, [path.join(dir, 'scripts', 'prepare-model.mjs')], { encoding: 'utf8', env: { ...process.env, SDK_CHANNEL: 'stable' } });
  const op = 'ai.caitlyn.v3#GetExperimentalSummary';
  const read = (f) => JSON.parse(fs.readFileSync(path.join(dir, 'build/model', f), 'utf8'));
  assert.ok(!read('model.json').shapes[op], 'the stable model the generators read leaves the experimental operation out');
  assert.ok(read('model.beta.json').shapes[op], 'the model the generator tests read keeps it');
  fs.rmSync(dir, { recursive: true, force: true });
});
