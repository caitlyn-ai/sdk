// What a beta adds to a stable operation (scripts/docs-reference.mjs betaAdditions): its page has the Stable | Beta
// switch under its header. Stable, the default, hides the additions ([data-beta-addition]) and says what they are in
// one line; Beta shows them, labelled, with a line linking each; without the site's script everything shows. The
// Markdown copy is the stable release's, with the hint. A beta-only operation keeps its Beta label and marker and has no
// switch; an operation with nothing beta has neither. The sidebar marks only what is wholly beta.
// Reads the prepared model (scripts/docs-build.sh runs prepare-model first). Run: npm test (in docs/site).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { loadModel } from '../../../scripts/docs-model.mjs';
import { betaAdditions, betaAdditionsHint, betaAdditionsLine, examplesWithBetaMembers, referencePages } from '../../../scripts/docs-reference.mjs';
import { sidebarBeta } from '../../../scripts/docs-releases.mjs';

// main's model as the stable release's too, except for what a beta added: idempotencyKey on ResetDraftVersion's
// request and its 422 error, and ListAgents (an operation only the beta has)
const BETA = { stable: null, beta: '0.12.0-beta.1' };
const withChannels = () => {
  const ast = loadModel();
  ast.channels = {
    stable: '0.11.0',
    stableModel: { shapes: structuredClone(ast.shapes) },
    operations: new Map([['ListAgents', BETA]]),
    members: new Map([['ResetDraftVersionInput$idempotencyKey', BETA]]),
    changed: new Map(),
    enumValues: new Map(),
    removedOperations: new Map(),
    removedMembers: new Map(),
    removedValues: new Map(),
    errors: new Map([['ResetDraftVersion$UnprocessableContentError', BETA]]),
    errorCodes: new Map(),
  };
  return ast;
};
// As the build adds them (scripts/docs-build.mjs): an operation's page is a reference page
const built = () => referencePages(withChannels(), { unreleased: new Set(), next: null }).pages;
const page = (pages, name) => ({ ...pages.find((p) => p.operation?.name === name), kind: 'reference' });
const css = fs.readFileSync(path.join(import.meta.dirname, '../src/styles/components.css'), 'utf8');
const rule = (sel) => css.match(new RegExp(`(?:^|\\n|,\\s*)${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*(?:,[^{]*)?\\{([^}]*)\\}`))?.[1] ?? '';

test('a stable operation a beta adds to: the switch under its header, the hint on Stable and the line on Beta', () => {
  const reset = page(built(), 'ResetDraftVersion');
  assert.equal(sidebarBeta(reset), false, 'no sidebar marker');
  assert.equal(reset.operation.channel, undefined, 'no Beta label in its header');
  const block = reset.siteBody.match(/<div class="caitlyn-beta-adds">[\s\S]*?\n<\/div>\n\n<\/div>/)?.[0];
  assert.ok(block, 'the block under the header');
  assert.ok(reset.siteBody.indexOf(block) < reset.siteBody.indexOf('## Request'));
  assert.match(block, /data-set-channel="stable" aria-pressed="true">Stable 0\.11\.0<\/button><button type="button" data-set-channel="beta" aria-pressed="false">Beta 0\.12\.0-beta\.1<\/button>/);
  // Each a callout, the site's note (a blockquote, as Getting started's "A beta can still change before its stable release.")
  assert.match(block, /<div data-beta-hint>\n\n> 0\.12\.0-beta\.1 adds `idempotencyKey` to the request and the 422 `UnprocessableContentError` error\. Switch to Beta to see them\.\n\n<\/div>/);
  assert.match(block, /<div data-beta-line>\n\n> \[New in 0\.12\.0-beta\.1\]\(\/getting-started\/#install-a-beta\): \[`idempotencyKey`\]\(#request-idempotencyKey\) on the request and the 422 \[`UnprocessableContentError`\]\(#errors\) error\.\n\n<\/div>/);
});

test('on that page, each addition is marked for the Stable view to hide, and keeps its own label', () => {
  const reset = page(built(), 'ResetDraftVersion');
  // The member's row, with its id for the line's link and its own "New in" label
  assert.match(reset.siteBody, /<div class="caitlyn-param" id="request-idempotencyKey" data-beta-addition>\n\n.*`idempotencyKey`.*\[New in 0\.12\.0-beta\.1\]\(/);
  // The request's note about it
  assert.match(reset.siteBody, /<span data-beta-addition>`idempotencyKey` is optional:/);
  // The error's row in Errors, and its status in the panel
  assert.match(reset.siteBody, /<details class="caitlyn-param caitlyn-status-row" data-beta-addition>\n<summary>\n\n<span class="caitlyn-status" data-status-class="4">422<\/span> `UnprocessableContentError`/);
  assert.equal(reset.operation.responses.find((r) => r.status === 422).beta, true);
  assert.equal(reset.operation.responses.find((r) => r.status === 404).beta, undefined);
  // A stable member is not marked
  assert.doesNotMatch(reset.siteBody, /id="request-agentId" data-beta-addition/);
});

test('the Markdown copy (and so llms.txt) is the stable release\'s, with the hint', () => {
  const reset = page(built(), 'ResetDraftVersion');
  assert.match(reset.body, /^> 0\.12\.0-beta\.1 adds `idempotencyKey` to the request and the 422 `UnprocessableContentError` error\. \[Install a beta\]\(\/getting-started\/#install-a-beta\) to use them\.$/m);
  assert.doesNotMatch(reset.body, /^\| `idempotencyKey`/m, 'no row for the member');
  assert.doesNotMatch(reset.body, /`idempotencyKey` is optional/, 'no note about it');
  assert.doesNotMatch(reset.body, /^\| 422 \| `UnprocessableContentError`/m, 'no row for the error');
  assert.doesNotMatch(reset.body, /New in 0\.12\.0-beta\.1|data-beta|caitlyn-channel-switch/, 'no label, switch or site markup');
  assert.match(reset.body, /^\| 404 \| `NotFoundError`/m, 'the stable errors stay');
});

test('a beta-only operation keeps its Beta label and sidebar marker, and has no switch or hint', () => {
  const list = page(built(), 'ListAgents');
  assert.ok(list.operation.channel, 'the Beta label in its header');
  assert.equal(sidebarBeta(list), true);
  assert.doesNotMatch(list.siteBody, /caitlyn-beta-adds|data-beta-addition/);
  assert.doesNotMatch(list.body, / adds `[^`]+` to the /);
});

test('a stable operation with nothing beta: no marker, no switch, no hint', () => {
  const get = page(built(), 'GetAgent');
  assert.equal(sidebarBeta(get), false);
  assert.doesNotMatch(get.siteBody, /caitlyn-beta-adds|data-beta-addition|caitlyn-channel-switch/);
  assert.doesNotMatch(get.body, /Install a beta\]\([^)]*\) to use/);
});

test('the stylesheet: Stable hides the additions and shows the hint; Beta and no script show them, with the line', () => {
  assert.match(rule(":root[data-channel='stable'] [data-beta-addition]"), /display:\s*none !important/);
  assert.match(rule(":root[data-channel='stable'] .caitlyn-beta-adds [data-beta-hint]"), /display:\s*block/);
  // The hint is hidden unless on Stable; the line on Stable; the switch without the script
  const hidden = css.match(/\.caitlyn-beta-adds \[data-beta-hint\],\n:root\[data-channel='stable'\] \.caitlyn-beta-adds \[data-beta-line\],\n:root:not\(\[data-channel\]\) \.caitlyn-beta-adds \.caitlyn-channel-switch \{\n\s*display: none;/);
  assert.ok(hidden);
  // Nothing hides an addition without <html data-channel="stable">, which only the site's script sets
  assert.doesNotMatch(css, /:root:not\(\[data-channel='beta'\]\)[^{]*\[data-beta-addition\]/);
});

test('the line and hint list every kind of addition, grouped by the beta each is new in', () => {
  const ast = withChannels();
  const notFound = Object.values(ast.shapes).find((s) => s.traits?.['smithy.api#httpError'] === 404 && s.traits?.['ai.caitlyn.traits#errorCodes']?.length);
  const code = notFound.traits['ai.caitlyn.traits#errorCodes'][0];
  ast.channels.errorCodes = new Map([[`NotFoundError$${code}`, { stable: null, beta: '0.12.0-beta.2' }]]);
  const op = { name: 'ResetDraftVersion', shape: ast.shapes[Object.keys(ast.shapes).find((k) => k.endsWith('#ResetDraftVersion'))] };
  const adds = betaAdditions(ast, op);
  assert.deepEqual(adds.map((a) => [a.kind, a.beta, a.md]), [
    // Members first, then the errors in status order (404 before 422)
    ['member', '0.12.0-beta.1', '[`idempotencyKey`](#request-idempotencyKey) on the request'],
    ['code', '0.12.0-beta.2', `the [\`${code}\`](/errors/${code}/) error code`],
    ['error', '0.12.0-beta.1', 'the 422 [`UnprocessableContentError`](#errors) error'],
  ]);
  // A newly documented error is named once, not code by code
  assert.ok(!adds.some((a) => a.md.includes('IDEMPOTENCY_KEY_REUSED')));
  assert.equal(
    betaAdditionsLine(adds),
    `[New in 0.12.0-beta.1](/getting-started/#install-a-beta): [\`idempotencyKey\`](#request-idempotencyKey) on the request and the 422 [\`UnprocessableContentError\`](#errors) error. [New in 0.12.0-beta.2](/getting-started/#install-a-beta): the [\`${code}\`](/errors/${code}/) error code.`,
  );
  assert.equal(
    betaAdditionsHint(adds, { stable: '0.11.0' }),
    `0.12.0-beta.1 adds \`idempotencyKey\` to the request and the 422 \`UnprocessableContentError\` error. 0.12.0-beta.2 adds the \`${code}\` error code. Switch to Beta to see them.`,
  );
  assert.equal(betaAdditionsHint(adds.slice(0, 1), { stable: '0.11.0' }), '0.12.0-beta.1 adds `idempotencyKey` to the request. Switch to Beta to see it.');
  assert.equal(betaAdditionsHint([{ ...adds[0], beta: null }], { stable: '0.11.0', site: false }), 'The betas after 0.11.0 add `idempotencyKey` to the request. [Install a beta](/getting-started/#install-a-beta) to use it.');
  assert.equal(betaAdditionsLine([]), '');
  assert.equal(betaAdditionsHint([], { stable: '0.11.0' }), '');
});

test('an example that sets a member only the betas have is reported, since the panel shows one form of it', () => {
  const ast = withChannels();
  const op = { name: 'ResetDraftVersion', shape: ast.shapes[Object.keys(ast.shapes).find((k) => k.endsWith('#ResetDraftVersion'))] };
  const ex = (input) => ({ op: { id: 'x' }, example: { title: 'Reset it', input, output: {} } });
  assert.deepEqual(examplesWithBetaMembers(ast, op, [ex({ agentId: 'GHT7YRWXPL', idempotencyKey: 'k' })]), ['ResetDraftVersion\'s example "Reset it" sets `idempotencyKey` on the request, which only the betas have']);
  assert.deepEqual(examplesWithBetaMembers(ast, op, [ex({ agentId: 'GHT7YRWXPL' })]), []);
});

test('the sidebar rule: a page by its own subject alone', () => {
  const label = '[New in 0.12.0-beta.1](/getting-started/#install-a-beta "Beta: not in a stable release yet")';
  assert.equal(sidebarBeta({ kind: 'reference', body: `x ${label}` }), false, 'a member label alone does not mark a reference page');
  assert.equal(sidebarBeta({ kind: 'types', body: label, betaOnly: true }), true, 'a type the stable release lacks');
  assert.equal(sidebarBeta({ kind: 'errors', body: '' }), false);
  assert.equal(sidebarBeta({ kind: 'api', betaOnly: true }), true);
  assert.equal(sidebarBeta({ kind: 'cli', body: `x ${label}` }), false, 'no page for what it says');
});

// The panel's statuses reach the page through the content schema, which drops what it doesn't name
test('the content schema keeps a status\'s beta flag for the panel', () => {
  const schema = fs.readFileSync(path.join(import.meta.dirname, '../src/content.config.ts'), 'utf8');
  assert.match(schema.match(/responses: z\.array\(z\.object\(\{[^}]*\}/)?.[0] ?? '', /beta: z\.boolean\(\)\.optional\(\)/);
  const panel = fs.readFileSync(path.join(import.meta.dirname, '../src/components/OperationPanel.astro'), 'utf8');
  assert.equal((panel.match(/data-beta-addition=\{r\.beta \? '' : undefined\}/g) ?? []).length, 2, 'the tab and its pane');
});

// The operation page's summary rows (scripts/docs-reference.mjs operationPage)
test('the summary: "Retries" names the retry row, and the site\'s Since cell puts the SDK release on its own line', () => {
  const sdkSince = new Map([['ResetDraftVersion', { version: '0.8.0', beta: false }]]);
  const reset = referencePages(withChannels(), { unreleased: new Set(), next: null, sdkSince }).pages.find((p) => p.operation?.name === 'ResetDraftVersion');
  for (const body of [reset.body, reset.siteBody]) {
    assert.match(body, /^\| Retries \| Yes, on 429, 503 and connection failures/m);
    assert.doesNotMatch(body, /^\| Retried by the SDKs \|/m);
  }
  assert.match(reset.siteBody, /^\| Since \| Caitlyn [0-9.]+<br>SDKs 0\.8\.0 \|$/m);
  assert.match(reset.body, /^\| Since \| Caitlyn [0-9.]+ · SDKs 0\.8\.0 \|$/m, 'the Markdown copy\'s cell is one line');
});

// The error code pages say it the same way (scripts/docs-reference.mjs errorPage)
test('an error code page\'s retry row is "Retries" too', () => {
  const errors = built().filter((p) => p.group === 'errors');
  assert.ok(errors.length > 10);
  for (const p of errors) {
    assert.match(p.body, /^\| Retries \| (?:Yes|No)/m, p.slug);
    assert.doesNotMatch(p.body, /Retried by the SDKs \|/, p.slug);
  }
});
