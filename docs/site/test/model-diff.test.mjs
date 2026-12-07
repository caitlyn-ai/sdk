// What changed in the public API between two model snapshots (scripts/model-diff.mjs), which the release notes list.
// It must say what the app's CaitlynChanges says: fixtures/model-changes/ holds two changes.json CaitlynChanges wrote
// (changelog.test.mjs says from which models), and this compares them with the diff of the same models, read from
// this repository's history. Run: npm test (in docs/site).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { DOCUMENTATION_READS, assemble, documentationOnly, documentationReads, isBreaking, modelChanges, widens } from '../../../scripts/model-diff.mjs';

const root = path.resolve(import.meta.dirname, '../../..');
const fixtures = path.join(import.meta.dirname, 'fixtures/model-changes');
const modelAt = (ref) => {
  try {
    return JSON.parse(execFileSync('git', ['show', `${ref}:model/model.json`], { cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] }));
  } catch {
    return null;
  }
};

// The models CaitlynChanges compared: the 0.8.x lock (at v0.8.2), 0.9.0's, and the lock to app commit 85e9fad542
for (const [fixture, from, to] of [['5.114.0.json', 'v0.8.2', 'v0.9.0'], ['5.115.0.json', 'v0.9.0', 'c0734da5']]) {
  const before = modelAt(from);
  const after = modelAt(to);
  test(`the diff of ${from} and ${to}'s models is CaitlynChanges' ${fixture}, change for change and in its order`, { skip: before && after ? false : `this checkout has no ${from} or ${to} (a shallow clone)` }, () => {
    // Written before the model renamed beta to preview: the diff names it preview
    const preview = (v) => (v === 'beta' ? 'preview' : v);
    const expected = JSON.parse(fs.readFileSync(path.join(fixtures, fixture), 'utf8')).changes.map((c) => ({ ...c, surface: preview(c.surface), ...('stability' in c ? { stability: preview(c.stability) } : {}), ...(c.kind === 'stabilityChanged' ? { from: preview(c.from), to: preview(c.to) } : {}) }));
    assert.deepEqual(modelChanges(before, after), expected);
  });
}

const svc = (ops, extra = {}) => ({ 'ai.caitlyn.v3#Caitlyn': { type: 'service', version: '3', operations: ops.map((o) => ({ target: `ai.caitlyn.v3#${o}` })), ...extra } });
const op = (name, { stability = 'beta', input, errors = [] } = {}) => ({
  [`ai.caitlyn.v3#${name}`]: { type: 'operation', ...(input ? { input: { target: `ai.caitlyn.v3#${input}` } } : {}), errors: errors.map((e) => ({ target: `ai.caitlyn.v3#${e}` })), traits: { 'ai.caitlyn.traits#stability': stability, 'smithy.api#title': `Title of ${name}` } },
});

test('a new operation is added with its title and stability; a removed one is removed, and breaks callers', () => {
  const before = { shapes: { ...svc(['GetThing']), ...op('GetThing') } };
  const after = { shapes: { ...svc(['ListThings']), ...op('ListThings', { stability: 'ga' }) } };
  const changes = modelChanges(before, after);
  assert.deepEqual(changes, [
    { kind: 'operationAdded', surface: 'ga', operation: 'ListThings', stability: 'ga', title: 'Title of ListThings' },
    { kind: 'operationRemoved', surface: 'preview', operation: 'GetThing', stability: 'preview' },
  ]);
  assert.deepEqual(changes.map(isBreaking), [false, true]);
});

test("a mixin's members are the structure's own, and @required applied to one counts as the member's", () => {
  const shapes = (required) => ({
    ...svc(['MakeThing']),
    ...op('MakeThing', { input: 'MakeThingInput' }),
    'ai.caitlyn.v3#ThingBody': { type: 'structure', members: { name: { target: 'smithy.api#String' } }, traits: { 'smithy.api#mixin': {} } },
    'ai.caitlyn.v3#MakeThingInput': { type: 'structure', mixins: [{ target: 'ai.caitlyn.v3#ThingBody' }], members: {} },
    ...(required ? { 'ai.caitlyn.v3#MakeThingInput$name': { type: 'apply', traits: { 'smithy.api#required': {} } } } : {}),
  });
  assert.deepEqual(assemble({ shapes: shapes(true) })['ai.caitlyn.v3#MakeThingInput'].members.name.traits, { 'smithy.api#required': {} });
  const changes = modelChanges({ shapes: shapes(false) }, { shapes: shapes(true) });
  assert.deepEqual(changes, [{ kind: 'memberChanged', surface: 'preview', shape: 'MakeThingInput', member: 'name', from: { target: 'String', required: false }, to: { target: 'String', required: true } }]);
  assert.equal(isBreaking(changes[0]), true, 'a member that became required breaks a caller who leaves it out');
});

test('shapes only an internal operation reaches are not public, and never appear', () => {
  const base = { ...svc(['Hidden']), ...op('Hidden', { stability: 'internal', input: 'HiddenInput' }), 'ai.caitlyn.v3#HiddenInput': { type: 'structure', members: {} } };
  const after = structuredClone(base);
  after['ai.caitlyn.v3#HiddenInput'].members.secret = { target: 'smithy.api#String' };
  assert.deepEqual(modelChanges({ shapes: base }, { shapes: after }), []);
});

test('an optional member and an enum value added break no one; a value dropped does', () => {
  assert.equal(isBreaking({ kind: 'memberAdded', required: false }), false);
  assert.equal(isBreaking({ kind: 'enumValueAdded' }), false);
  assert.equal(isBreaking({ kind: 'enumValueRemoved' }), true);
  assert.equal(isBreaking({ kind: 'stabilityChanged', from: 'beta', to: 'ga' }), false);
});

test("a member's new type breaks no one when it is a plain value that takes every value the old one did", () => {
  const model = (target, extra = {}) => ({
    shapes: {
      ...svc(['PutThing']),
      ...op('PutThing', { input: 'PutThingInput' }),
      'ai.caitlyn.v3#PutThingInput': { type: 'structure', members: { tag: { target } } },
      'ai.caitlyn.v3#Tag': { type: 'string', traits: { 'smithy.api#length': { min: 2, max: 256 } } },
      'ai.caitlyn.v3#TagOrStar': { type: 'string', traits: { 'smithy.api#length': { min: 1, max: 256 } } },
      'ai.caitlyn.v3#ShortTag': { type: 'string', traits: { 'smithy.api#length': { min: 2, max: 64 } } },
      'ai.caitlyn.v3#PatternTag': { type: 'string', traits: { 'smithy.api#pattern': '^"' } },
      'ai.caitlyn.v3#Kind': { type: 'enum', members: { A: { target: 'smithy.api#Unit' } } },
      'ai.caitlyn.v3#Count': { type: 'integer' },
      'ai.caitlyn.v3#BigCount': { type: 'long' },
      'ai.caitlyn.v3#Wrapper': { type: 'structure', members: {} },
      ...extra,
    },
  });
  const change = (from, to) => {
    const [before, after] = [model(`ai.caitlyn.v3#${from}`), model(`ai.caitlyn.v3#${to}`)];
    const [c] = modelChanges(before, after);
    return { c, widens: widens(c, before, after) };
  };
  assert.equal(change('Tag', 'TagOrStar').widens, true, 'a wider length');
  assert.equal(change('Count', 'BigCount').widens, true, 'an integer to a long');
  assert.equal(change('Tag', 'ShortTag').widens, false, 'a narrower length refuses what was sent');
  assert.equal(change('BigCount', 'Count').widens, false, 'a long to an integer');
  assert.equal(change('Tag', 'PatternTag').widens, false, 'a new pattern');
  assert.equal(change('Tag', 'Kind').widens, false, 'an enum is a named type');
  assert.equal(change('Tag', 'Wrapper').widens, false, 'a structure is a named type');
  const { c } = change('Tag', 'TagOrStar');
  assert.equal(isBreaking(c), true, 'without widens, a changed type breaks');
  assert.equal(isBreaking({ ...c, widens: true }), false);
  assert.equal(isBreaking({ ...c, widens: true, to: { ...c.to, required: true } }), true, 'made required still breaks');
});

// The model names preview `preview` once the app renames it (it was `beta`), and adds `experimental`
test('preview and experimental operations are public; renaming beta to preview changes nothing', () => {
  const model = (stability, extra = {}) => ({ shapes: { ...svc(['GetThing', 'ListThings', ...Object.keys(extra)]), ...op('GetThing', { stability, input: 'GetThingInput' }), ...op('ListThings', { stability: 'ga' }), 'ai.caitlyn.v3#GetThingInput': { type: 'structure', members: { id: { target: 'smithy.api#String' } } }, ...Object.assign({}, ...Object.entries(extra).map(([n, st]) => op(n, { stability: st }))) } });
  assert.deepEqual(modelChanges(model('beta'), model('preview')), []);
  assert.deepEqual(modelChanges(model('preview'), model('beta')), []);
  // A member added to a preview operation is a preview change, as one on a beta operation was
  const more = model('preview');
  more.shapes['ai.caitlyn.v3#GetThingInput'].members.name = { target: 'smithy.api#String' };
  assert.deepEqual(modelChanges(model('preview'), more), [{ kind: 'memberAdded', surface: 'preview', shape: 'GetThingInput', member: 'name', target: 'String', required: false }]);
  // An experimental operation is public, its changes experimental
  assert.deepEqual(modelChanges(model('preview'), model('preview', { TryThing: 'experimental' })), [{ kind: 'operationAdded', surface: 'experimental', operation: 'TryThing', stability: 'experimental', title: 'Title of TryThing' }]);
  assert.deepEqual(modelChanges(model('preview', { TryThing: 'experimental' }), model('preview', { TryThing: 'preview' })), [{ kind: 'stabilityChanged', surface: 'preview', operation: 'TryThing', from: 'experimental', to: 'preview' }]);
  assert.equal(isBreaking({ kind: 'stabilityChanged', from: 'experimental', to: 'preview' }), false);
  // Every operation still public under the new names: none is removed
  assert.ok(!modelChanges(model('beta'), model('preview', { TryThing: 'experimental' })).some((c) => c.kind === 'operationRemoved'));
});

test("main's own model, with every beta written preview, is the same public API", () => {
  const raw = JSON.parse(fs.readFileSync(path.join(root, 'model/model.json'), 'utf8'));
  const renamed = JSON.parse(JSON.stringify(raw));
  for (const s of Object.values(renamed.shapes)) if (s.traits?.['ai.caitlyn.traits#stability'] === 'beta') s.traits['ai.caitlyn.traits#stability'] = 'preview';
  assert.deepEqual(modelChanges(raw, renamed), []);
  assert.ok(modelChanges(null, renamed).filter((c) => c.kind === 'operationAdded').length >= 87);
});

// model:main commits a model whose documentation alone changed as docs(model), with no beta (scripts/model-main.sh)
test('a model that changed only in descriptions and examples is documentation only; any other change is not', () => {
  const doc = 'smithy.api#documentation';
  const base = () => ({
    smithy: '2.0',
    metadata: { about: 'x' },
    shapes: {
      'ai.caitlyn.v3#Status': { type: 'enum', members: { READY: { target: 'smithy.api#Unit', traits: { [doc]: 'Ready.', 'smithy.api#enumValue': 'ready' } } } },
      'ai.caitlyn.v3#GetThing': { type: 'operation', traits: { [doc]: 'Gets a thing.', 'smithy.api#readonly': {} } },
    },
  });
  const edit = (f) => {
    const m = base();
    f(m);
    return m;
  };
  // A changed description, an added example, a description applied to a shape: documentation only
  assert.equal(documentationOnly(base(), edit((m) => (m.shapes['ai.caitlyn.v3#Status'].members.READY.traits[doc] = 'Ready to use.'))), true);
  assert.equal(documentationOnly(base(), edit((m) => (m.shapes['ai.caitlyn.v3#GetThing'].traits['smithy.api#examples'] = [{ title: 'One' }]))), true);
  assert.equal(documentationOnly(base(), edit((m) => (m.shapes['ai.caitlyn.v3#GetThing$x'] = { type: 'apply', traits: { [doc]: 'Applied.' } }))), true);
  // The same model is no change at all, and key order is no change
  assert.equal(documentationOnly(base(), base()), false);
  assert.equal(documentationOnly(base(), Object.fromEntries(Object.entries(base()).reverse())), false);
  // A trait an SDK reads, a value, metadata, or a trait applied: not documentation, even off the public surface
  assert.equal(documentationOnly(base(), edit((m) => delete m.shapes['ai.caitlyn.v3#GetThing'].traits['smithy.api#readonly'])), false);
  assert.equal(documentationOnly(base(), edit((m) => (m.shapes['ai.caitlyn.v3#Status'].members.READY.traits['smithy.api#enumValue'] = 'is_ready'))), false);
  assert.equal(documentationOnly(base(), edit((m) => (m.metadata.about = 'y'))), false);
  assert.equal(documentationOnly(base(), edit((m) => (m.shapes['ai.caitlyn.v3#GetThing$x'] = { type: 'apply', traits: { [doc]: 'A.', 'smithy.api#required': {} } }))), false);
  // Both at once: not documentation only
  assert.equal(documentationOnly(base(), edit((m) => {
    m.shapes['ai.caitlyn.v3#GetThing'].traits[doc] = 'Gets one thing.';
    m.shapes['ai.caitlyn.v3#GetThing'].traits['smithy.api#idempotent'] = {};
  })), false);
});

// What generators read out of documentation for behaviour (scripts/model-diff.mjs DOCUMENTATION_READS) is no
// documentation change: the upload purpose an @uploadTarget member's documentation names, which the TypeScript, Go,
// Rust and Python upload helpers send. The wording is AgentMarkInput.pictureUploadId's, on main.
test("an upload purpose a member's documentation names is a real change; rewording around it is documentation", () => {
  const doc = 'smithy.api#documentation';
  const PICTURE = 'An upload holding the picture, reserved with CreateUpload and `purpose: {agentAvatar: true}`.\nEach upload can be used once.';
  const withDoc = (text) => ({
    smithy: '2.0',
    shapes: {
      'ai.caitlyn.v3#AgentMarkInput': { type: 'structure', members: { pictureUploadId: { target: 'ai.caitlyn.v3#UploadId', traits: { [doc]: text } } } },
      'ai.caitlyn.v3#UploadId': { type: 'string' },
    },
  });
  const base = withDoc(PICTURE);
  // Reworded around the phrase, or wrapped across a line outside it: the generators read the same purpose
  assert.equal(documentationOnly(base, withDoc('The picture, as an upload reserved with CreateUpload and `purpose: {agentAvatar: true}`. Use each upload once.')), true);
  assert.equal(documentationOnly(base, withDoc('An upload holding the picture, reserved\nwith CreateUpload and `purpose: {agentAvatar: true}`.\nEach upload can be used once.')), true);
  // Wrapped inside the phrase, or two spaces in it: Rust, TypeScript and Python match one literal space, so they
  // stop sending the purpose (only Go collapses whitespace)
  assert.equal(documentationOnly(base, withDoc('An upload holding the picture, reserved with CreateUpload and `purpose:\n{agentAvatar: true}`.\nEach upload can be used once.')), false);
  assert.equal(documentationOnly(base, withDoc(PICTURE.replace('purpose: ', 'purpose:  '))), false);
  assert.equal(documentationOnly(base, withDoc(PICTURE.replace('agentAvatar: true', 'agentAvatar:\ntrue'))), false);
  // The phrase dropped, its purpose renamed, set false, or its backticks dropped (TypeScript and Rust need them;
  // Go and Python don't): what an upload helper sends changes
  assert.equal(documentationOnly(base, withDoc('An upload holding the picture, reserved with CreateUpload.\nEach upload can be used once.')), false);
  assert.equal(documentationOnly(base, withDoc(PICTURE.replace('agentAvatar', 'agentPicture'))), false);
  assert.equal(documentationOnly(base, withDoc(PICTURE.replace('true', 'false'))), false);
  assert.equal(documentationOnly(base, withDoc(PICTURE.replaceAll('`', ''))), false);
  // A purpose named in a description where there was none
  assert.equal(documentationOnly(withDoc('An upload holding the picture.'), withDoc('An upload holding the picture, reserved with `purpose: {agentAvatar: true}`.')), false);
  // On the target shape, which Go and Rust fall back to when the member has no documentation of its own
  const onTarget = (text) => ({ smithy: '2.0', shapes: { 'ai.caitlyn.v3#UploadId': { type: 'string', traits: { [doc]: text } } } });
  assert.equal(documentationOnly(onTarget('An id, `purpose: {agentAvatar: true}`.'), onTarget('An id.')), false);
  // A member gaining or losing its own documentation over a target that names a purpose: Go and Rust read the
  // target's purpose while the member has none, and the member's own text once it has one
  const fallback = (memberText) => ({
    smithy: '2.0',
    shapes: {
      'ai.caitlyn.v3#AgentMarkInput': { type: 'structure', members: { pictureUploadId: { target: 'ai.caitlyn.v3#UploadId', ...(memberText === undefined ? {} : { traits: { [doc]: memberText } }) } } },
      'ai.caitlyn.v3#UploadId': { type: 'string', traits: { [doc]: 'An upload, reserved with `purpose: {agentAvatar: true}`.' } },
    },
  });
  assert.equal(documentationOnly(fallback(undefined), fallback('The picture.')), false, 'documented: the purpose is gone');
  assert.equal(documentationOnly(fallback('The picture.'), fallback(undefined)), false, 'undocumented: the purpose appears');
  // Its own text naming the same purpose: Go and Rust still read it, but TypeScript and Python now do too
  assert.equal(documentationOnly(fallback(undefined), fallback('The picture, `purpose: {agentAvatar: true}`.')), false);
  // Its own text reworded, still with no purpose: nothing a generator reads changes
  assert.equal(documentationOnly(fallback('The picture.'), fallback('The agent picture.')), true);
  // What each generator's own pattern finds, this one finds
  assert.deepEqual(documentationReads(PICTURE), { uploadPurpose: ['`purpose: {agentAvatar: true}`'] });
  assert.deepEqual(documentationReads('reserved with purpose: {agentAvatar: false} (Python)'), { uploadPurpose: ['purpose: {agentAvatar: false}'] });
  assert.deepEqual(documentationReads('`purpose:\n{agentAvatar: true}`'), { uploadPurpose: ['`purpose:\n{agentAvatar: true}`'] }, 'kept raw');
  assert.deepEqual(DOCUMENTATION_READS.map((r) => r.name), ['uploadPurpose']);
});

test('a reorder of members with a description change is no documentation change; a top-level key reorder is none', () => {
  const doc = 'smithy.api#documentation';
  const model = (order, text = 'A.') => ({
    smithy: '2.0',
    shapes: { 'ai.caitlyn.v3#Input': { type: 'structure', traits: { [doc]: text }, members: Object.fromEntries(order.map((n) => [n, { target: 'smithy.api#String' }])) } },
  });
  assert.equal(documentationOnly(model(['a', 'b']), model(['b', 'a'], 'B.')), false, 'the member order changed');
  assert.equal(documentationOnly(model(['a', 'b']), model(['a', 'b'], 'B.')), true);
  // An enum's variants too
  const en = (order, text) => ({ smithy: '2.0', shapes: { 'ai.caitlyn.traits#CallerType': { type: 'enum', members: Object.fromEntries(order.map((n) => [n, { target: 'smithy.api#Unit', traits: { [doc]: text, 'smithy.api#enumValue': n } }])) } } });
  assert.equal(documentationOnly(en(['USER', 'AGENT'], 'A.'), en(['AGENT', 'USER'], 'B.')), false);
  // The keys of a shape or its traits are no order: the generators read them by name
  const a = model(['a', 'b'], 'A.');
  const b = model(['a', 'b'], 'B.');
  const shape = b.shapes['ai.caitlyn.v3#Input'];
  b.shapes['ai.caitlyn.v3#Input'] = { members: shape.members, traits: shape.traits, type: shape.type };
  assert.equal(documentationOnly(a, b), true);
});

test('@since("next") is compared as each lock stamps it, as the generators read it', () => {
  const doc = 'smithy.api#documentation';
  const model = (text, since = 'next') => ({ smithy: '2.0', shapes: { 'ai.caitlyn.v3#GetThing': { type: 'operation', traits: { [doc]: text, 'ai.caitlyn.traits#since': since } } } });
  // The app's next release moved: the SDKs' SINCE map and Caitlyn-Sdk-Model change, though the model text did not
  assert.equal(documentationOnly(model('A.'), model('B.'), { oldNext: '5.178.0', newNext: '5.179.4' }), false);
  assert.equal(documentationOnly(model('A.'), model('B.'), { oldNext: '5.179.4', newNext: '5.179.4' }), true);
  // No "next" in the model: the stamps reach nothing
  assert.equal(documentationOnly(model('A.', '5.170.0'), model('B.', '5.170.0'), { oldNext: '5.178.0', newNext: '5.179.4' }), true);
  // A member's @since("next") too
  const member = (text) => ({ smithy: '2.0', shapes: { 'ai.caitlyn.v3#Input': { type: 'structure', members: { a: { target: 'smithy.api#String', traits: { [doc]: text, 'ai.caitlyn.traits#since': 'next' } } } } } });
  assert.equal(documentationOnly(member('A.'), member('B.'), { oldNext: '5.178.0', newNext: '5.179.4' }), false);
});


// A member a structure inherits from a mixin, and a description an `apply X$m` gives it, as Smithy assembles them:
// all four generators read the applied text, so an apply can hide or reveal a purpose
test('an upload purpose on a member inherited from a mixin, or hidden by an applied description, is a real change', () => {
  const doc = 'smithy.api#documentation';
  const PURPOSE = 'An upload, reserved with `purpose: {agentAvatar: true}`.';
  const model = ({ mixinDoc, targetDoc, applied } = {}) => ({
    smithy: '2.0',
    shapes: {
      'ai.caitlyn.v3#MarkFields': {
        type: 'structure',
        traits: { 'smithy.api#mixin': {} },
        members: { pictureUploadId: { target: 'ai.caitlyn.v3#UploadId', ...(mixinDoc === undefined ? {} : { traits: { [doc]: mixinDoc } }) } },
      },
      'ai.caitlyn.v3#AgentMarkInput': { type: 'structure', mixins: [{ target: 'ai.caitlyn.v3#MarkFields' }], members: {} },
      'ai.caitlyn.v3#UploadId': { type: 'string', ...(targetDoc === undefined ? {} : { traits: { [doc]: targetDoc } }) },
      ...(applied === undefined ? {} : { 'ai.caitlyn.v3#AgentMarkInput$pictureUploadId': { type: 'apply', traits: { [doc]: applied } } }),
    },
  });
  // The mixin's member names the purpose; an apply gives the inheriting member its own description without it: all
  // four generators stop sending it
  assert.equal(documentationOnly(model({ mixinDoc: PURPOSE }), model({ mixinDoc: PURPOSE, applied: 'The picture.' })), false);
  // The mixin's member has no description, its target names the purpose; the apply hides it from Go and Rust
  assert.equal(documentationOnly(model({ targetDoc: PURPOSE }), model({ targetDoc: PURPOSE, applied: 'The picture.' })), false);
  // The other way: removing an applied description reveals the inherited purpose
  assert.equal(documentationOnly(model({ mixinDoc: PURPOSE, applied: 'The picture.' }), model({ mixinDoc: PURPOSE })), false);
  // The mixin's own description losing the purpose: the inheriting member loses it too
  assert.equal(documentationOnly(model({ mixinDoc: PURPOSE }), model({ mixinDoc: 'An upload.' })), false);
  // An applied description reworded, or the mixin's reworded around the purpose: documentation only
  assert.equal(documentationOnly(model({ mixinDoc: PURPOSE, applied: 'The picture.' }), model({ mixinDoc: PURPOSE, applied: 'The agent picture.' })), true);
  assert.equal(documentationOnly(model({ mixinDoc: PURPOSE }), model({ mixinDoc: 'The upload, reserved with `purpose: {agentAvatar: true}`.' })), true);
  // An applied description that keeps the purpose: the generators read the same
  assert.equal(documentationOnly(model({ mixinDoc: PURPOSE }), model({ mixinDoc: PURPOSE, applied: 'The picture, `purpose: {agentAvatar: true}`.' })), true);
});

// scripts/prepare-model.mjs takes the app's lint metadata off before generating, so it decides nothing here
test('the lint metadata (validators and suppressions) is no change; other metadata is', () => {
  const doc = 'smithy.api#documentation';
  const model = (text, metadata) => ({ smithy: '2.0', metadata, shapes: { 'ai.caitlyn.v3#GetThing': { type: 'operation', traits: { [doc]: text } } } });
  const lint = (n) => ({ validators: [{ name: `Rule${n}` }], suppressions: [{ id: `Rule${n}`, namespace: '*' }], about: 'x' });
  assert.equal(documentationOnly(model('A.', lint(1)), model('B.', lint(2))), true);
  assert.equal(documentationOnly(model('A.', { about: 'x' }), model('B.', lint(2))), true);
  assert.equal(documentationOnly(model('A.', lint(1)), model('B.', { ...lint(1), about: 'y' })), false);
});

// A trait's value keeps its order: the CLI copies @filterable and @sortable into its command manifest in the model's
// order, and the SDKs build their named scopes in @scopeAliases' order
test("a reordered trait value with a description change is no documentation change; a reordered traits map is", () => {
  const doc = 'smithy.api#documentation';
  const model = (filterable, text, traitsFirst = false) => {
    const traits = { [doc]: text, 'ai.caitlyn.traits#filterable': filterable };
    return { smithy: '2.0', shapes: { 'ai.caitlyn.v3#ListDocuments': { type: 'operation', traits: traitsFirst ? Object.fromEntries(Object.entries(traits).reverse()) : traits } } };
  };
  const a = { folder: { type: 'string' }, status: { type: 'enum' } };
  const b = { status: { type: 'enum' }, folder: { type: 'string' } };
  assert.equal(documentationOnly(model(a, 'A.'), model(b, 'B.')), false, 'the filterable keys reordered');
  assert.equal(documentationOnly(model(a, 'A.'), model(a, 'B.', true)), true, 'only the traits map reordered');
  // Inside a value, nested objects keep theirs too
  const nested = (o) => ({ smithy: '2.0', shapes: { 'ai.caitlyn.v3#R': { type: 'resource', traits: { [doc]: o.text, 'ai.caitlyn.traits#scopeAliases': o.aliases } } } });
  assert.equal(documentationOnly(nested({ text: 'A.', aliases: { x: { a: 1, b: 2 } } }), nested({ text: 'B.', aliases: { x: { b: 2, a: 1 } } })), false);
  // Metadata's own keys are no order; inside a metadata value they are
  const meta = (m, text) => ({ smithy: '2.0', metadata: m, shapes: { 'ai.caitlyn.v3#X': { type: 'string', traits: { [doc]: text } } } });
  assert.equal(documentationOnly(meta({ a: 1, b: 2 }, 'A.'), meta({ b: 2, a: 1 }, 'B.')), true);
  assert.equal(documentationOnly(meta({ a: { x: 1, y: 2 } }, 'A.'), meta({ a: { y: 2, x: 1 } }, 'B.')), false);
});

