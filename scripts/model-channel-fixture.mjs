// A fixture for the channel tests (scripts/model-channel.test.mjs, scripts/channel-check.sh): the committed model with
// one experimental operation added, GetExperimentalSummary (`client.experimentalSummary()`, GET
// /v3/experimental-summary). Its input, output and ExperimentalSummaryDetail are its own, so the stable channel drops
// them with it; its output also uses UserId and the ResponseHeaders mixin, which other operations use, so they stay.
// The stability trait's definition gains `preview` and `experimental` where the model predates the app's rename.
//
//   node scripts/model-channel-fixture.mjs <dir>    writes <dir>/model.json and <dir>/model.lock.json (its SHA-256)
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const NS = 'ai.caitlyn.v3';
export const OPERATION = 'GetExperimentalSummary';
/** The shapes only the operation uses: the stable channel drops them all. */
export const OWN = [`${NS}#GetExperimentalSummary`, `${NS}#GetExperimentalSummaryInput`, `${NS}#GetExperimentalSummaryOutput`, `${NS}#ExperimentalSummaryDetail`];
/** Shapes it shares with other operations: the stable channel keeps them. */
export const SHARED = [`${NS}#UserId`, `${NS}#ResponseHeaders`];

/**
 * `ast` (the committed model's, by default) with the experimental operation added; with `operation: false`, only the
 * stability trait's new values, as the model before the operation arrived.
 */
export function withExperimental(ast = JSON.parse(fs.readFileSync(path.join(root, 'model/model.json'), 'utf8')), { operation = true } = {}) {
  const out = structuredClone(ast);
  const s = out.shapes;
  // The app's rename (beta to preview, and experimental added) as the trait's definition will have it, for a model
  // made before it lands
  const levels = s['ai.caitlyn.traits#stability'].members;
  const values = new Set(Object.values(levels).map((m) => m.traits?.['smithy.api#enumValue']));
  const meaning = {
    preview: 'Public, and may still change before it is generally available. Final: a level the model keeps.',
    experimental: 'Only in the SDK betas, and may change or be removed before it is a preview. Final: a level the model keeps.',
  };
  for (const [name, value] of [['PREVIEW', 'preview'], ['EXPERIMENTAL', 'experimental']]) {
    if (!values.has(value)) levels[name] = { target: 'smithy.api#Unit', traits: { 'smithy.api#documentation': meaning[value], 'smithy.api#enumValue': value } };
  }
  if (!operation) return out;
  s[`${NS}#GetExperimentalSummary`] = {
    type: 'operation',
    input: { target: `${NS}#GetExperimentalSummaryInput` },
    output: { target: `${NS}#GetExperimentalSummaryOutput` },
    traits: {
      'ai.caitlyn.traits#clientMethod': { name: 'experimentalSummary' },
      'ai.caitlyn.traits#noPermission': { reason: 'A fixture: describes nothing beyond the caller.', callers: ['person', 'api_client'] },
      'ai.caitlyn.traits#since': '5.149.0',
      'ai.caitlyn.traits#stability': 'experimental',
      'smithy.api#documentation': 'A summary of the caller, while it is an experiment.',
      'smithy.api#examples': [
        { title: 'A summary', input: {}, output: { userId: '3c9e2f4a-6b1d-4e8f-a2c7-5d0b9e1f3a64', detail: { note: 'Signs in most mornings.' } } },
        ...ast.shapes[`${NS}#GetCaller`].traits['smithy.api#examples'].filter((e) => e.error),
      ],
      'smithy.api#http': { method: 'GET', uri: '/v3/experimental-summary' },
      'smithy.api#readonly': {},
      'smithy.api#suppress': ['MissingPaginatedTrait'],
      'smithy.api#title': 'Experimental summary',
    },
  };
  s[`${NS}#GetExperimentalSummaryInput`] = { type: 'structure', members: {}, traits: { 'smithy.api#input': {} } };
  s[`${NS}#GetExperimentalSummaryOutput`] = {
    type: 'structure',
    mixins: [{ target: `${NS}#ResponseHeaders` }],
    members: {
      userId: { target: `${NS}#UserId`, traits: { 'smithy.api#documentation': 'The person the summary is about.' } },
      detail: { target: `${NS}#ExperimentalSummaryDetail`, traits: { 'smithy.api#documentation': 'The summary.', 'smithy.api#required': {} } },
    },
    traits: { 'smithy.api#output': {} },
  };
  s[`${NS}#ExperimentalSummaryDetail`] = {
    type: 'structure',
    members: { note: { target: 'smithy.api#String', traits: { 'smithy.api#documentation': 'What the experiment found.', 'smithy.api#required': {} } } },
    traits: { 'smithy.api#documentation': 'What an experimental summary says.' },
  };
  s[`${NS}#Caitlyn`].operations = [...s[`${NS}#Caitlyn`].operations, { target: `${NS}#GetExperimentalSummary` }];
  return out;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(import.meta.filename)) {
  const dir = process.argv[2];
  if (!dir) {
    console.error('Usage: node scripts/model-channel-fixture.mjs <dir>');
    process.exit(2);
  }
  const text = JSON.stringify(withExperimental(), null, 2) + '\n';
  const lock = JSON.parse(fs.readFileSync(path.join(root, 'model/model.lock.json'), 'utf8'));
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'model.json'), text);
  fs.writeFileSync(path.join(dir, 'model.lock.json'), JSON.stringify({ ...lock, sha256: crypto.createHash('sha256').update(text).digest('hex') }, null, 2) + '\n');
  console.log(`model-channel-fixture: ${dir}/model.json, with ${OPERATION} (experimental)`);
}
