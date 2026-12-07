// The Changelog page and its Atom feed (scripts/docs-changelog.mjs), from CHANGELOG.md as semantic-release writes it,
// and from the API releases' changes.json. Run: npm test (in docs/site).
//
// fixtures/model-changes/ holds two real changes.json, written by the app's CaitlynChanges (in its Smithy toolchain
// image) and not by hand: 5.115.0.json compares the model at 57af839ca6 with the one at 85e9fad542 (the locked model),
// and 5.114.0.json the model at 43c9bbbef8 (the 0.8.x lock) with the one at 57af839ca6. Neither model was published,
// so the version numbers and dates are stand-ins.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { addTagTimes, apiSections, atomFeed, changeLinks, changelogPage, longDate, mergeReleases, parseChangelog, parseTagTimes, readApiReleases, readTagTimes, releaseViews } from '../../../scripts/docs-changelog.mjs';
import { lineProblems } from '../../../scripts/docs-wording.mjs';

const SAMPLE = `## [0.9.1](https://github.com/caitlyn-ai/sdk/compare/v0.9.0...v0.9.1) (2026-12-02)


### Bug Fixes

* **python:** create_document keeps the folder path ([abc1234](https://github.com/caitlyn-ai/sdk/commit/abc1234def))

# [0.9.0](https://github.com/caitlyn-ai/sdk/compare/v0.8.2...v0.9.0) (2026-11-30)


### Bug Fixes

* a refresh token is refreshed once ([1111111](https://github.com/caitlyn-ai/sdk/commit/1111111aaa))


### Features

* **typescript:** createDocument takes a folder & a name ([2222222](https://github.com/caitlyn-ai/sdk/commit/2222222bbb))


### BREAKING CHANGES

* **typescript:** createDocument takes a folder & a name
`;

const PAGES = [
  { slug: 'authentication', title: 'Authentication', kind: 'pages' },
  { slug: 'sdk/create-document', title: 'Create a document', kind: 'reference', operation: { name: 'CreateDocument' } },
  { slug: 'sdk/types/field-error', title: 'FieldError', kind: 'reference' },
];

test('each release heading is one release, newest first, with its date and changes', () => {
  const releases = parseChangelog(SAMPLE);
  assert.deepEqual(releases.map((r) => [r.version, r.date, r.changes.length]), [['0.9.1', '2026-12-02', 1], ['0.9.0', '2026-11-30', 2]]);
  assert.equal(releases[0].changes[0].scope, 'python');
  assert.equal(releases[0].changes[0].commit, 'abc1234');
});

test('a breaking change marks the change it repeats, rather than appearing twice', () => {
  const [, r] = parseChangelog(SAMPLE);
  const feature = r.changes.find((c) => c.section === 'New');
  assert.equal(feature.breaking, true);
  assert.equal(r.changes.filter((c) => c.subject === feature.subject).length, 1);
});

test('a change links to the operation it names in any SDK\'s spelling, and to the page its words are about', () => {
  const [r1, r0] = parseChangelog(SAMPLE);
  assert.deepEqual(changeLinks(r1.changes[0], PAGES).map((l) => l.link), ['/sdk/create-document/']);
  assert.deepEqual(changeLinks(r0.changes.find((c) => c.section === 'New'), PAGES).map((l) => l.link), ['/sdk/create-document/']);
  assert.deepEqual(changeLinks(r0.changes.find((c) => c.section === 'Fixes'), PAGES).map((l) => l.link), ['/authentication/']);
  // A page the site does not build is never linked
  assert.deepEqual(changeLinks({ scope: 'retry', subject: 'a retry budget' }, PAGES), []);
});

test('the page lists each release with its date and heading, breaking changes first, and links the feed', () => {
  const { body, operations } = changelogPage(parseChangelog(SAMPLE), PAGES);
  assert.match(body, /\[Atom feed\]\(\/changelog\/feed\.xml\)/);
  assert.match(body, /^## 0\.9\.1 \{#v0-9-1\}$/m);
  // One compare link a release, no commit hashes
  assert.match(body, /^SDK release, 30 November 2026\. \[Show diff\]\(https:\/\/github\.com\/caitlyn-ai\/sdk\/compare\/v0\.8\.2\.\.\.v0\.9\.0\)\.$/m);
  assert.doesNotMatch(body, /1111111|2222222|abc1234/);
  // Breaking changes are their own group, first; the change is not repeated under New
  assert.ok(body.indexOf('### Breaking {#v0-9-0-breaking}') < body.indexOf('### Fixed {#v0-9-0-fixed}'), 'Breaking before Fixed');
  assert.doesNotMatch(body, /\{#v0-9-0-new\}/);
  // A name in code keeps its spelling; prose starts with a capital
  assert.match(body, /^- \*\*TypeScript:\*\* createDocument takes a folder & a name/m);
  assert.match(body, /^- \*\*Python:\*\* create_document keeps the folder path/m);
  assert.match(body, /^- A refresh token is refreshed once/m);
  assert.match(body, /See \[Create a document\]\(\/sdk\/create-document\/\)/);
  assert.deepEqual(operations, ['CreateDocument']);
});

test('the site\'s page is a timeline: a row per release, its version, tag and date beside its entries under badges', () => {
  const { siteBody } = changelogPage(parseChangelog(SAMPLE), PAGES);
  // The contents list the versions alone: a heading per release, none per group
  assert.deepEqual(siteBody.match(/^#+ .*$/gm), ['## 0.9.1 <span class="caitlyn-release-kind">SDK</span> {#v0-9-1}', '## 0.9.0 <span class="caitlyn-release-kind">SDK</span> {#v0-9-0}']);
  assert.equal((siteBody.match(/<section class="caitlyn-release"/g) ?? []).length, 2);
  assert.match(siteBody, /<p class="caitlyn-release-date"><time datetime="2026-11-30">30 November 2026<\/time><\/p>/);
  assert.match(siteBody, /<a href="https:\/\/github\.com\/caitlyn-ai\/sdk\/compare\/v0\.8\.2\.\.\.v0\.9\.0" title="The code changes since 0\.8\.2, on GitHub">Show diff<\/a>/);
  // The release with a breaking change says so, and its Breaking badge comes before the others
  assert.match(siteBody, /<section class="caitlyn-release" data-kind="sdk" data-breaking>/);
  const v090 = siteBody.slice(siteBody.indexOf('{#v0-9-0}'));
  assert.ok(v090.indexOf('data-change="breaking">Breaking<') < v090.indexOf('data-change="fixed">Fixed<'));
  // Each badge's group is HTML around Markdown entries, a blank line apart, so the entries' links still render
  assert.match(siteBody, /<p class="caitlyn-release-label"><span class="caitlyn-stability" data-change="fixed">Fixed<\/span><\/p>\n\n- <span class="caitlyn-entry-title">\*\*Python:\*\* create_document/);
});

test('docs and CI entries are left off the page and out of the feed; a release with nothing else says so', () => {
  const markdown = `## [0.9.2](https://github.com/caitlyn-ai/sdk/compare/v0.9.1...v0.9.2) (2026-12-03)\n\n\n### Bug Fixes\n\n* **docs:** code in a table never breaks mid-word ([abc1235](https://github.com/caitlyn-ai/sdk/commit/abc1235def))\n* **ci:** the docs job waits for its preview ([abc1236](https://github.com/caitlyn-ai/sdk/commit/abc1236def))\n\n${SAMPLE}`;
  const releases = parseChangelog(markdown);
  assert.equal(releases[0].changes.length, 2, 'CHANGELOG.md keeps them');
  const { body, siteBody } = changelogPage(releases, PAGES);
  assert.doesNotMatch(body, /mid-word|preview/);
  assert.match(body, /^SDK release, 3 December 2026\. No change to the SDKs themselves\. \[Show diff\]/m);
  assert.match(siteBody, /<p class="caitlyn-release-intro">No change to the SDKs themselves\.<\/p>/);
  const [view] = releaseViews(releases, PAGES).views;
  assert.deepEqual(view.groups, []);
  const feed = atomFeed(releases, PAGES, { base: 'https://build.caitlyn.ai' });
  assert.doesNotMatch(feed, /mid-word|preview/);
  assert.match(feed, /<summary>Released 3 December 2026: no change to the SDKs themselves\.<\/summary>/);
});

test('the feed is Atom: one entry per release, each linking to its heading, escaped', () => {
  const feed = atomFeed(parseChangelog(SAMPLE), PAGES, { base: 'https://build.caitlyn.ai' });
  assert.match(feed, /^<\?xml version="1.0" encoding="utf-8"\?>\n<feed xmlns="http:\/\/www\.w3\.org\/2005\/Atom">/);
  assert.match(feed, /<link rel="self" type="application\/atom\+xml" href="https:\/\/build\.caitlyn\.ai\/changelog\/feed\.xml"\/>/);
  assert.match(feed, /<updated>2026-12-02T00:00:00Z<\/updated>/);
  assert.equal((feed.match(/<entry>/g) ?? []).length, 2);
  assert.match(feed, /<id>https:\/\/build\.caitlyn\.ai\/changelog\/#v0-9-0<\/id>/);
  assert.match(feed, /a folder &amp;amp; a name/, 'content is HTML, escaped once more inside the XML');
  assert.match(feed, /href=&quot;https:\/\/build\.caitlyn\.ai\/sdk\/create-document\/&quot;/, 'site links are absolute in the feed');
});

test('dates read the New Zealand way', () => {
  assert.equal(longDate('2026-11-05'), '5 November 2026');
});

test('the real CHANGELOG.md: every release heading is read, every release has changes, and its text is public', () => {
  const markdown = fs.readFileSync(new URL('../../../CHANGELOG.md', import.meta.url), 'utf8');
  const headings = markdown.split('\n').filter((l) => /^#{1,2} \[?\d+\.\d+\.\d+/.test(l)).length;
  const releases = parseChangelog(markdown);
  assert.equal(releases.length, headings);
  for (const r of releases) assert.ok(r.changes.length, `${r.version} has changes`);
  const { body } = changelogPage(releases, PAGES);
  for (const line of body.split('\n')) assert.deepEqual(lineProblems(line), [], line);
});

// ------------------------------------------------------------------------------------------------ API releases

const FIXTURES = new URL('./fixtures/model-changes/', import.meta.url).pathname;
const API_PAGES = [
  ...PAGES,
  { slug: 'errors', title: 'Errors', kind: 'pages' },
  { slug: 'errors/PRECONDITION_REQUIRED', title: 'PRECONDITION_REQUIRED', kind: 'errors' },
  { slug: 'sdk/batch-create-ingestion-batch-items', title: 'Add items to a batch', kind: 'reference', operation: { name: 'BatchCreateIngestionBatchItems' } },
  { slug: 'sdk/delete-agent-version', title: 'Delete a version', kind: 'reference', operation: { name: 'DeleteAgentVersion' } },
  { slug: 'api/delete-document', title: 'Delete a document', kind: 'api', operation: { name: 'DeleteDocument' } },
  { slug: 'sdk/types/readers-kind', title: 'ReadersKind', kind: 'types' },
  { slug: 'sdk/types/agent-configuration', title: 'AgentConfiguration', kind: 'types' },
  { slug: 'sdk/types/answer-settings', title: 'AnswerSettings', kind: 'types' },
  { slug: 'errors/VERSIONS_NOT_NUMBERED', title: 'VERSIONS_NOT_NUMBERED', kind: 'errors' },
  { slug: 'api', title: 'Caitlyn v3 HTTP API', kind: 'api' },
];
const ERROR_CODES = { ConflictError: ['CONFLICT', 'ALREADY_EXISTS'], PreconditionRequiredError: ['PRECONDITION_REQUIRED'] };
// The operations that give each code in an example or their documentation, as scripts/docs-build.mjs reads them
const CODE_OPERATIONS = { VERSIONS_NOT_NUMBERED: ['DeleteDocumentVersion'], VERSION_IN_USE: ['DeleteAgentVersion'] };

test('the fixtures are real changes.json: the public readers kind, error codes, and errors added and removed', () => {
  const { releases, problems } = readApiReleases(FIXTURES);
  assert.deepEqual(problems, []);
  assert.deepEqual(releases.map((r) => [r.version, r.date, r.previousVersion]), [['5.115.0', '2026-11-17', '5.114.0'], ['5.114.0', '2026-11-10', '5.113.0']]);
  assert.ok(releases.every((r) => r.api));
  const all = releases.flatMap((r) => r.changes);
  assert.ok(releases[0].changes.some((c) => c.kind === 'enumValueAdded' && c.shape === 'ReadersKind' && c.value === 'public'));
  assert.ok(all.some((c) => c.kind === 'errorAdded'), 'an errorAdded entry');
  assert.ok(all.some((c) => c.kind === 'errorRemoved'), 'an errorRemoved entry');
  assert.ok(releases[0].changes.some((c) => c.kind === 'errorCodeAdded' && c.error === 'ConflictError' && c.code === 'VERSIONS_NOT_NUMBERED' && c.status === 409));
});

test('no model/changes/ folder: no API release, and the page is the SDK releases alone', () => {
  const { releases, problems } = readApiReleases(path.join(os.tmpdir(), 'no-such-folder-model-changes'));
  assert.deepEqual([releases, problems], [[], []]);
  const sdk = parseChangelog(SAMPLE);
  assert.deepEqual(changelogPage(mergeReleases(sdk, releases), PAGES), changelogPage(sdk, PAGES));
  assert.doesNotMatch(changelogPage(sdk, PAGES).body, /^## API /m);
});

test('a changes.json the Changelog cannot read is a problem, not a silent gap', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'model-changes-'));
  fs.writeFileSync(path.join(dir, '5.200.0.json'), JSON.stringify({ version: '5.199.0', date: '2026-12-01', changes: [] }));
  fs.writeFileSync(path.join(dir, '5.201.0.json'), JSON.stringify({ version: '5.201.0', date: '2026-12-02', changes: [{ kind: 'somethingNew', surface: 'ga' }] }));
  const { problems } = readApiReleases(dir);
  assert.equal(problems.length, 2);
  assert.match(problems[0], /names version 5\.199\.0/);
  assert.match(problems[1], /kind somethingNew/);
});

test('SDK and API releases are one list, newest first by date; on the same day the SDK release comes first', () => {
  const sdk = parseChangelog(SAMPLE); // 0.9.1 on 2 December, 0.9.0 on 30 November
  const [newer, older] = readApiReleases(FIXTURES).releases;
  const merged = mergeReleases(sdk, [{ ...newer, date: '2026-12-01' }, older, { ...older, version: '5.116.0', date: '2026-11-30' }]);
  assert.deepEqual(merged.map((r) => `${r.api ? 'API ' : ''}${r.version}`), ['0.9.1', 'API 5.115.0', '0.9.0', 'API 5.116.0', 'API 5.114.0']);
  const { body } = changelogPage(merged, API_PAGES, { errorCodes: ERROR_CODES });
  const at = (heading) => body.indexOf(heading);
  assert.ok(at('## 0.9.1 {#v0-9-1}') < at('## API 5.115.0 {#api-5-115-0}') && at('## API 5.115.0') < at('## 0.9.0 {#v0-9-0}') && at('## 0.9.0') < at('## API 5.114.0 {#api-5-114-0}'));
  // SDK releases keep their form
  assert.match(body, /^- \*\*Python:\*\* create_document keeps the folder path/m);
});

test('an API release is labelled with its version, and its changes are grouped by what a reader does about them', () => {
  const releases = readApiReleases(FIXTURES).releases;
  const { body, siteBody } = changelogPage(releases, API_PAGES, { errorCodes: ERROR_CODES, codeOperations: CODE_OPERATIONS });
  assert.match(body, /^## API 5\.115\.0 \{#api-5-115-0\}\n\nAPI release, 17 November 2026\. \[API reference\]\(\/api\/\)\.$/m);
  assert.match(siteBody, /^## 5\.115\.0 <span class="caitlyn-release-kind">API<\/span> \{#api-5-115-0\}$/m);
  // The version, tag and date say what the row is: no lead sentence, and the API reference where an SDK row has its compare link
  assert.doesNotMatch(siteBody, /What changed in the Caitlyn API/);
  assert.match(siteBody, /<p class="caitlyn-release-compare"><a href="\/api\/">API reference<\/a><\/p>/);
  const release = body.slice(body.indexOf('## API 5.114.0'));
  const order = ['### New {#api-5-114-0-new-operations}', '### Changed {#api-5-114-0-changed}', '### Removed {#api-5-114-0-removed}'].map((h) => release.indexOf(h));
  assert.ok(order.every((i, n) => i >= 0 && (n === 0 || i > order[n - 1])), `sections in order: ${order}`);
  // One entry per operation or type, its errors, members and values together; a change reaching only beta operations says so
  assert.match(body, /^- \[`ReadersKind`\]\(\/sdk\/types\/readers-kind\/\): adds the value `public`\.$/m);
  assert.match(body, /^- \[`DeleteAgentVersion`\]\(\/sdk\/delete-agent-version\/\): can now return \[`ConflictError`\]\(\/errors\/#error-codes\) \(409\)/m);
  assert.match(body, /^- `UpdateDraftVersion`: no longer returns \[`PRECONDITION_REQUIRED`\]\(\/errors\/PRECONDITION_REQUIRED\/\) \(428\); /m);
  assert.match(body, /^- `GetCaller`: its response's `scopes` is now `OAuthScopeList` \(was `ScopeList`\)\.$/m);
  assert.match(body, /^- `OperationStatus`: adds the value `completed_with_failures`; drops the value `succeeded_with_failures`\.$/m);
  assert.match(release, /^- `PinDraftVersion`$/m);
  // Removing an operation is breaking: the Removed badge takes the breaking style
  assert.match(siteBody, /data-change="breaking">Removed</);
});

test('an error code an error class adds is a change to the operations that give it, linked to its page', () => {
  const [newer, older] = readApiReleases(FIXTURES).releases;
  const { body } = changelogPage([newer], API_PAGES, { errorCodes: ERROR_CODES, codeOperations: CODE_OPERATIONS });
  assert.match(body, /^- `DeleteDocumentVersion`: can now return \[`VERSIONS_NOT_NUMBERED`\]\(\/errors\/VERSIONS_NOT_NUMBERED\/\) \(409\)\.$/m);
  // A code no operation gives: a change to the operations that return its class; a code with no page is named, not linked
  const older_ = changelogPage([older], API_PAGES, { errorCodes: ERROR_CODES, codeOperations: CODE_OPERATIONS }).body;
  assert.match(older_, /^- Operations that return \[`ConflictError`\]\(\/errors\/#error-codes\): can now return .*`TARGET_IN_USE` \(409\)/m);
  assert.match(older_, /^- \[`DeleteAgentVersion`\]\(\/sdk\/delete-agent-version\/\): can now return \[`ConflictError`\]\(\/errors\/#error-codes\) \(409\) and `VERSION_IN_USE` \(409\)\.$/m);
  // A dropped code
  const dropped = apiSections({ api: true, version: '5.120.0', date: '2026-12-10', changes: [{ kind: 'errorCodeRemoved', surface: 'ga', error: 'ConflictError', code: 'VERSIONS_NOT_NUMBERED', status: 409 }] }, API_PAGES, { errorCodes: ERROR_CODES, codeOperations: CODE_OPERATIONS });
  assert.deepEqual(dropped.sections[0].items, ['- `DeleteDocumentVersion`: no longer returns [`VERSIONS_NOT_NUMBERED`](/errors/VERSIONS_NOT_NUMBERED/) (409).']);
});

test('stability changes have their own section, and a change a GA operation reaches is not marked preview', () => {
  const release = {
    api: true, version: '5.120.0', previousVersion: '5.119.0', date: '2026-12-10',
    changes: [
      { kind: 'stabilityChanged', surface: 'ga', operation: 'DeleteAgentVersion', from: 'beta', to: 'ga' },
      { kind: 'memberAdded', surface: 'ga', shape: 'AgentConfiguration', member: 'notes', target: 'String', required: false },
      { kind: 'serviceErrorAdded', surface: 'ga', error: 'PreconditionRequiredError', status: 428 },
    ],
  };
  const { sections } = apiSections(release, API_PAGES, { errorCodes: ERROR_CODES });
  assert.deepEqual(sections.map((s) => s.title), ['Changed operations and types', 'Stability changes']);
  assert.deepEqual(sections[0].items, [
    '- Every operation: can now return [`PRECONDITION_REQUIRED`](/errors/PRECONDITION_REQUIRED/) (428).',
    '- [`AgentConfiguration`](/sdk/types/agent-configuration/): adds `notes` (`String`).',
  ]);
  assert.deepEqual(sections[1].items, ['- [`DeleteAgentVersion`](/sdk/delete-agent-version/): from preview to GA.']);
});

test('an API release links every operation, type and error code to its page, and an operation with no page yet is named, not linked', () => {
  const [, older] = readApiReleases(FIXTURES).releases;
  const { body, operations } = changelogPage([older], API_PAGES, { errorCodes: ERROR_CODES });
  assert.match(body, /^- \[Add items to a batch\]\(\/sdk\/batch-create-ingestion-batch-items\/\) \(`BatchCreateIngestionBatchItems`\)$/m);
  // No page for CancelDocumentProcessing in this site: its title and name, unlinked
  assert.match(body, /^- Stop processing a document \(`CancelDocumentProcessing`\)$/m);
  // The HTTP API's page is not the SDK reference's: DeleteDocument has only an /api/ page here, so it is not linked
  assert.match(body, /^- `DeleteDocument`: /m);
  // A type with a page is linked where it is a member's type too
  assert.match(body, /^- \[`AgentConfiguration`\]\(\/sdk\/types\/agent-configuration\/\): adds `answers` \(\[`AnswerSettings`\]\(\/sdk\/types\/answer-settings\/\)\), `connectors` \(`ConnectorBindingList`\)/m);
  assert.deepEqual(operations, ['BatchCreateIngestionBatchItems', 'CreateDocument', 'DeleteAgentVersion']);
  // Every link is to a page the site builds
  const slugs = new Set(API_PAGES.map((p) => `/${p.slug}/`));
  for (const [, href] of body.slice(body.indexOf('## API')).matchAll(/\]\((\/[^)#]*)(?:#[^)]*)?\)/g)) assert.ok(slugs.has(href), `${href} is a page`);
});

test('the feed carries API releases beside the SDK releases, and every API release passes the public-wording check', () => {
  const releases = mergeReleases(parseChangelog(SAMPLE), readApiReleases(FIXTURES).releases);
  const feed = atomFeed(releases, API_PAGES, { base: 'https://build.caitlyn.ai', errorCodes: ERROR_CODES });
  assert.equal((feed.match(/<entry>/g) ?? []).length, 4);
  assert.match(feed, /<title>Caitlyn API 5\.115\.0<\/title>\n {4}<id>https:\/\/build\.caitlyn\.ai\/changelog\/#api-5-115-0<\/id>/);
  assert.match(feed, /<summary>API release, 17 November 2026: 2 changes to the Caitlyn API\.<\/summary>/);
  assert.match(feed, /href=&quot;https:\/\/build\.caitlyn\.ai\/sdk\/types\/readers-kind\/&quot;/);
  assert.match(feed, /<title>Caitlyn SDKs 0\.9\.1<\/title>/);
  const { body, siteBody } = changelogPage(releases, API_PAGES, { errorCodes: ERROR_CODES, codeOperations: CODE_OPERATIONS });
  for (const line of [...body.split('\n'), ...siteBody.split('\n')]) assert.deepEqual(lineProblems(line), [], line);
});

test('a change\'s hand-written highlights are its entry\'s nested list, each linking its page within the site', () => {
  const markdown = `# [0.9.0](https://github.com/caitlyn-ai/sdk/compare/v0.8.2...v0.9.0) (2026-11-17)\n\n\n### Features\n\n* SDK 0.9.0: callable scopes and watch and wait ([92e92e5](https://github.com/caitlyn-ai/sdk/commit/92e92e5))\n  * **Callable scopes:** a scope sends nothing. See [Groups and operations](https://build.caitlyn.ai/sdk/#groups-and-operations).\n  * **Watch and wait:** \`wait()\` for its end. See [Streaming](https://build.caitlyn.ai/streaming/).\n\n\n### BREAKING CHANGES\n\n* SDK 0.9.0: callable scopes and watch and wait\n`;
  const [r] = parseChangelog(markdown);
  assert.equal(r.changes.length, 1);
  assert.equal(r.changes[0].breaking, true);
  assert.equal(r.changes[0].highlights.length, 2);
  const { body, siteBody } = changelogPage([r], PAGES);
  // The subject's own word links ("watch": Streaming) give way to the highlights'
  assert.match(body, /^- SDK 0\.9\.0: callable scopes and watch and wait\n {2}- \*\*Callable scopes:\*\* a scope sends nothing\. See \[Groups and operations\]\(\/sdk\/#groups-and-operations\)\.\n {2}- \*\*Watch and wait:\*\* `wait\(\)` for its end\. See \[Streaming\]\(\/streaming\/\)\.$/m);
  assert.match(siteBody, /data-change="breaking">Breaking<\/span><\/p>\n\n- <span class="caitlyn-entry-title">SDK 0\.9\.0: callable scopes and watch and wait<\/span>\n {2}- \*\*Callable scopes:\*\*/);
});

test('the page opens with one sentence and the feed', () => {
  const { body } = changelogPage(parseChangelog(SAMPLE), PAGES);
  assert.equal(body.split('\n')[0], 'Every SDK and API release, newest first. Read a breaking change before you upgrade. Follow them in a feed reader with the [Atom feed](/changelog/feed.xml).');
});

// A beta is the beta side of the site's Stable | Beta switch: the page shows the stable releases unless the reader picks
// Beta (one choice site-wide), "On this page" follows it, a reader without scripts gets a link that shows the betas,
// and the Markdown copy and the main feed have the stable releases alone. The beta feed has the betas too.
test('a beta is shown only on the switch\'s Beta side, and the stable feed and the Markdown copy leave it out', () => {
  const withBeta = parseChangelog(`# [0.10.0-beta.1](https://github.com/caitlyn-ai/sdk/compare/v0.9.1...v0.10.0-beta.1) (2026-12-04)


### Features

* **typescript:** a beta-only feature ([2222222](https://github.com/caitlyn-ai/sdk/commit/2222222bbb))

${SAMPLE}`);
  assert.ok(withBeta[0].beta);
  const betaFeedUrl = 'https://build.caitlyn.ai/changelog/beta.xml';
  const { body, siteBody } = changelogPage(withBeta, [], { betaFeedUrl });
  // The site: the beta's row is on the Beta side, with the switch above the releases and the betas' feed beside Slack's
  const row = siteBody.split('<section ').find((s) => s.includes('0.10.0-beta.1'));
  assert.match(row, /data-channel-only="beta"/);
  assert.match(siteBody, /data-set-channel="stable"[^>]*>Stable 0\.9\.1<\/button><button[^>]*data-set-channel="beta"[^>]*>Beta 0\.10\.0-beta\.1</);
  // One Slack box, following the switch: the stable feed's command, or the beta feed's in its place, each saying which
  // feed it is; on Beta, that the beta feed has the stable releases too
  assert.equal(siteBody.match(/<div class="caitlyn-follow">/g).length, 1);
  const follow = siteBody.slice(siteBody.indexOf('<div class="caitlyn-follow">'), siteBody.indexOf('</div>', siteBody.indexOf('<div class="caitlyn-follow">')));
  assert.match(follow, /<p data-channel-only="stable"><strong>Get each stable release in Slack\.<\/strong>[^<]*from the stable feed/);
  assert.match(follow, /<p data-channel-only="beta"><strong>Get each release and beta in Slack\.<\/strong>[^<]*from the beta feed/);
  assert.match(follow, /<span data-channel-only="stable"><button[^>]*data-copy="\/feed subscribe https:\/\/build\.caitlyn\.ai\/changelog\/feed\.xml"/);
  assert.match(follow, /<span data-channel-only="beta"><button[^>]*data-copy="\/feed subscribe https:\/\/build\.caitlyn\.ai\/changelog\/beta\.xml"/);
  assert.match(follow, /<p data-channel-only="beta" class="caitlyn-follow-note">The beta feed has the stable releases too\.<\/p>/);
  // The lead's feed link follows it too
  assert.match(siteBody, /<span data-channel-only="stable">\[Atom feed\]\(\/changelog\/feed\.xml\)<\/span><span data-channel-only="beta">\[beta Atom feed\]\(\/changelog\/beta\.xml\)<\/span>/);
  for (const s of siteBody.split('<section ').slice(1).filter((s) => !s.includes('0.10.0-beta.1'))) assert.doesNotMatch(s.split('>')[0], /data-channel-only/);
  // Without scripts: a link to the target that shows the betas, and the target itself
  assert.match(siteBody, /<p class="caitlyn-changelog-nojs"><a href="#betas">Show the betas too<\/a><\/p>/);
  assert.match(siteBody, /<span id="betas"><\/span>/);
  // The Markdown copy: stable releases alone, and a line linking the beta feed
  assert.doesNotMatch(body, /0\.10\.0-beta\.1|In beta/);
  assert.match(body, /## 0\.9\.1 /);
  assert.ok(body.includes(`[beta feed](${betaFeedUrl})`));
  // The feeds: the stable one leaves the beta out, the beta one has it, titled as a beta
  const stableFeed = atomFeed(withBeta, [], { base: 'https://build.caitlyn.ai' });
  const betaFeed = atomFeed(withBeta, [], { base: 'https://build.caitlyn.ai', feed: '/changelog/beta.xml', betas: true });
  assert.doesNotMatch(stableFeed, /0\.10\.0-beta\.1/);
  assert.match(betaFeed, /<title>Caitlyn SDKs 0\.10\.0-beta\.1 \(beta\)<\/title>/);
  assert.match(betaFeed, /<title>Caitlyn SDKs 0\.9\.1<\/title>/);
  assert.match(betaFeed, /rel="self" type="application\/atom\+xml" href="https:\/\/build\.caitlyn\.ai\/changelog\/beta\.xml"/);
  // No beta: no switch, no line, no target
  const stableOnly = changelogPage(parseChangelog(SAMPLE), [], { betaFeedUrl });
  assert.doesNotMatch(stableOnly.siteBody, /data-set-channel|#betas|beta\.xml|data-channel-only/);
  assert.match(stableOnly.siteBody, /<div class="caitlyn-follow">\n<p><strong>Get each release in Slack\.<\/strong>/);
  assert.doesNotMatch(stableOnly.body, /beta feed/);
  // The stylesheet: a beta's "On this page" entry follows the switch, and #betas shows the betas without scripts
  const css = fs.readFileSync(path.join(import.meta.dirname, '../src/styles/components.css'), 'utf8');
  // With the script the switch decides; without it, the stable side unless #betas (or #install-a-beta) is followed
  assert.match(css, /:root\[data-channel='stable'\] \[data-channel-only='beta'\]/);
  assert.match(css, /:root:not\(\[data-channel\]\):not\(:has\(#betas:target, #install-a-beta:target\)\) \[data-channel-only='beta'\]/);
  assert.match(css, /:is\(starlight-toc, mobile-starlight-toc\) li:has\(> a\[href\^='#v'\]\[href\*='-beta-'\], > a\[href='#unreleased-in-beta'\]\)/);
  // Following the link without scripts swaps the stable side out, as the switch does
  assert.match(css, /:root:not\(\[data-channel\]\):has\(#betas:target, #install-a-beta:target\) \[data-channel-only='stable'\] \{/);
  // The link is for a reader without scripts, and the switch for one with them (the head script sets data-channel)
  assert.match(css, /:root:not\(\[data-channel\]\) \.caitlyn-changelog-switch,[^{]*:root\[data-channel\] \.caitlyn-changelog-nojs,[^{]*\{\s*display: none;/);
});

// On the Beta side the In beta row has only what its tag has, and what main has merged since sits above it as an
// Unreleased entry: no install commands, since nothing installs it yet. With no beta since the last stable release,
// that entry is everything since the release. The stable side, the Markdown copy and both feeds have neither.
const BETA_NOTES = `# [0.10.0-beta.1](https://github.com/caitlyn-ai/sdk/compare/v0.9.1...v0.10.0-beta.1) (2026-12-04)


### Features

* **typescript:** in the beta's tag ([2222222](https://github.com/caitlyn-ai/sdk/commit/2222222bbb))
`;
const pendingSince = (since) => {
  const [r] = parseChangelog(`# Unreleased (2026-12-06)


### Features

* **python:** merged since the beta ([3333333](https://github.com/caitlyn-ai/sdk/commit/3333333ccc))
`);
  return { ...r, since, pending: true };
};

test('the Beta side: what main has since the newest beta is an Unreleased entry above the In beta row, which has only its tag', () => {
  const releases = [pendingSince('0.10.0-beta.1'), ...parseChangelog(BETA_NOTES), ...parseChangelog(SAMPLE)];
  const { body, siteBody } = changelogPage(releases, []);
  const rows = siteBody.split('<section ').slice(1);
  // Unreleased first, then In beta, then the stable releases; the first two on the Beta side alone
  assert.match(rows[0], /^class="caitlyn-release" data-kind="unreleased" data-channel-only="beta">/);
  assert.match(rows[0], /## Unreleased \{#unreleased-in-beta\}/);
  assert.match(rows[0], /Merged since 0\.10\.0-beta\.1, and not in a beta yet: these changes arrive in the next beta or the next stable release\./);
  assert.match(rows[0], /merged since the beta/i);
  assert.doesNotMatch(rows[0], /npm install|pip install|cargo add|Install a beta|in the beta's tag/i);
  assert.match(rows[1], /^class="caitlyn-release" data-kind="beta" data-channel-only="beta">/);
  assert.match(rows[1], /in the beta's tag/i);
  assert.doesNotMatch(rows[1], /merged since the beta/i);
  assert.doesNotMatch(rows[2].split('>')[0], /data-channel-only/);
  // The stable side's copy and the feeds have neither
  assert.doesNotMatch(body, /Unreleased|merged since the beta|in the beta's tag/i);
  const betaFeed = atomFeed(releases, [], { base: 'https://build.caitlyn.ai', feed: '/changelog/beta.xml', betas: true });
  assert.match(betaFeed, /0\.10\.0-beta\.1/);
  assert.doesNotMatch(betaFeed, /Unreleased|merged since the beta|unreleased-in-beta/i);
  assert.doesNotMatch(atomFeed(releases, [], { base: 'https://build.caitlyn.ai' }), /Unreleased|0\.10\.0-beta\.1/);
});

test('with no beta since the last stable release, the Unreleased entry is everything since that release, and the switch still shows it', () => {
  const releases = [pendingSince('0.9.1'), ...parseChangelog(SAMPLE)];
  const { body, siteBody } = changelogPage(releases, []);
  const rows = siteBody.split('<section ').slice(1);
  assert.match(rows[0], /^class="caitlyn-release" data-kind="unreleased" data-channel-only="beta">/);
  assert.match(rows[0], /Merged since 0\.9\.1, and not in a beta yet/);
  assert.equal(rows.filter((r) => /data-kind="beta"/.test(r)).length, 0);
  assert.match(siteBody, /data-set-channel="beta"[^>]*>Beta unreleased</);
  assert.match(siteBody, /<span id="betas"><\/span>/);
  assert.doesNotMatch(body, /Unreleased|merged since the beta/i);
  assert.match(body, /beta feed/);
});

// Every beta since the last stable release is its own entry on the Beta side, newest first, each with only its own
// changes, its own date, a link to Install a beta and its own diff; Unreleased stays above them; the
// switch names the newest; and the beta feed has one entry per beta, each with its own changes.
test('each beta is its own entry, newest first, with only its own changes, and the beta feed has one entry per beta', () => {
  const [beta2] = parseChangelog(`# [0.10.0-beta.2](https://github.com/caitlyn-ai/sdk/compare/v0.10.0-beta.1...v0.10.0-beta.2) (2026-12-05)


### Features

* **go:** only beta two has this ([4444444](https://github.com/caitlyn-ai/sdk/commit/4444444ddd))
`);
  const [beta1] = parseChangelog(BETA_NOTES);
  const releases = [pendingSince('0.10.0-beta.2'), beta2, beta1, ...parseChangelog(SAMPLE)];
  const { body, siteBody } = changelogPage(releases, []);
  const rows = siteBody.split('<section ').slice(1);
  assert.deepEqual(rows.slice(0, 4).map((r) => /^class="caitlyn-release" data-kind="(\w+)"/.exec(r)[1]), ['unreleased', 'beta', 'beta', 'sdk']);
  const [pending, two, one] = rows;
  assert.match(pending, /merged since the beta/i);
  assert.doesNotMatch(pending, /only beta two has this|in the beta's tag/i);
  // beta.2: its own change, its own date, intro since beta.1, its own install commands and diff
  assert.match(two, /## In beta: 0\.10\.0-beta\.2 .*\{#v0-10-0-beta-2\}/);
  assert.match(two, /only beta two has this/i);
  assert.doesNotMatch(two, /in the beta's tag|merged since the beta/i);
  assert.match(two, /5 December 2026/);
  assert.match(two, /A beta, not a stable release: the changes since 0\.10\.0-beta\.1 that this beta has\./);
  assert.match(two, /that this beta has\. See <a href="\/getting-started\/#install-a-beta">Install a beta<\/a>\./);
  assert.doesNotMatch(two, /go get|npm install|cargo add|pip install/);
  assert.match(two, /href="https:\/\/github\.com\/caitlyn-ai\/sdk\/compare\/v0\.10\.0-beta\.1\.\.\.v0\.10\.0-beta\.2"/);
  // beta.1: only its own
  assert.match(one, /## In beta: 0\.10\.0-beta\.1 .*\{#v0-10-0-beta-1\}/);
  assert.match(one, /in the beta's tag/i);
  assert.doesNotMatch(one, /only beta two has this/i);
  assert.match(one, /4 December 2026/);
  assert.match(one, /the changes since 0\.9\.1 that this beta has/);
  assert.doesNotMatch(one, /go get|npm install|cargo add|pip install/);
  for (const r of [pending, two, one]) assert.match(r.split('>')[0], /data-channel-only="beta"/);
  // The switch names the newest beta; the stable side's copy has none of them
  assert.match(siteBody, /data-set-channel="beta"[^>]*>Beta 0\.10\.0-beta\.2</);
  assert.doesNotMatch(body, /beta two|beta's tag|In beta/i);
  // The beta feed: one entry per beta, each with only its own changes, and no Unreleased
  const feed = atomFeed(releases, [], { base: 'https://build.caitlyn.ai', feed: '/changelog/beta.xml', betas: true });
  const entries = feed.split('<entry>').slice(1);
  const of = (v) => entries.find((e) => e.includes(`<title>Caitlyn SDKs ${v} (beta)</title>`));
  assert.ok(of('0.10.0-beta.2') && of('0.10.0-beta.1'));
  assert.match(of('0.10.0-beta.2'), /only beta two has this/i);
  assert.doesNotMatch(of('0.10.0-beta.2'), /in the beta&#39;s tag|in the beta's tag/i);
  assert.match(of('0.10.0-beta.1'), /in the beta.s tag/i);
  assert.doesNotMatch(of('0.10.0-beta.1'), /only beta two has this/i);
  assert.doesNotMatch(feed, /merged since the beta|unreleased-in-beta/i);
});

// A beta with no entry, as 0.13.0-beta.8 was: its model changed only in a description. It says so plainly, and not the
// stable release's "No change to the SDKs themselves", which reads as though the beta were a stable release.
test('a beta with no entry says it has no changes to list since the beta before it; a stable release is as it was', () => {
  const [empty] = parseChangelog(`# [0.13.0-beta.8](https://github.com/caitlyn-ai/sdk/compare/v0.13.0-beta.7...v0.13.0-beta.8) (2026-12-06)\n`);
  assert.ok(empty.beta);
  const releases = [empty, ...parseChangelog(SAMPLE)];
  const { siteBody } = changelogPage(releases, []);
  const row = siteBody.split('<section ').slice(1).find((r) => /In beta: 0\.13\.0-beta\.8/.test(r));
  assert.ok(row, siteBody);
  assert.match(row, /A beta, not a stable release\. It has no changes to list since 0\.13\.0-beta\.7\. See <a href="\/getting-started\/#install-a-beta">Install a beta<\/a>\./);
  assert.doesNotMatch(row, /user-visible/);
  assert.doesNotMatch(row, /No change to the SDKs themselves|the changes since/);
  const [view] = releaseViews(releases, []).views;
  assert.equal(view.intro, 'A beta, not a stable release. It has no changes to list since 0.13.0-beta.7. See [Install a beta](/getting-started/#install-a-beta).');
  // With no beta or release before it to name, it names none
  const [first] = parseChangelog('# 0.13.0-beta.1 (2026-12-01)\n');
  assert.equal(releaseViews([first], []).views[0].intro, 'A beta, not a stable release. It has no changes to list. See [Install a beta](/getting-started/#install-a-beta).');
});

// Three betas tagged on one day, as 0.13.0's were (04:20, 11:20 and 20:15 UTC), above the stable release before them
const SAME_DAY = ['3', '2', '1']
  .map((n) => `# [0.13.0-beta.${n}](https://github.com/caitlyn-ai/sdk/compare/v0.12.0...v0.13.0-beta.${n}) (2026-12-01)\n\n\n### Features\n\n* beta ${n} adds a thing ([${n.repeat(7)}](https://github.com/caitlyn-ai/sdk/commit/${n.repeat(7)}))\n`)
  .join('\n')
  .concat('\n', SAMPLE);
const TAG_TIMES = new Map([
  ['0.13.0-beta.1', '2026-12-01T04:20:30Z'],
  ['0.13.0-beta.2', '2026-12-01T11:20:23Z'],
  ['0.13.0-beta.3', '2026-12-01T20:15:25Z'],
]);
const entryTimes = (feed) => feed.split('<entry>').slice(1).map((e) => [/<title>(.*?)<\/title>/.exec(e)[1], /<updated>(.*?)<\/updated>/.exec(e)[1]]);

test("each SDK release's feed entry has its tag's time, so releases on one day are told apart, newest first", () => {
  const sdk = addTagTimes(parseChangelog(SAME_DAY), TAG_TIMES);
  const api = { api: true, version: '5.120.0', previousVersion: '5.119.0', date: '2026-12-01', changes: [] };
  const feed = atomFeed(mergeReleases(sdk, [api]), [], { base: 'https://build.caitlyn.ai', feed: '/changelog/beta.xml', betas: true });
  assert.deepEqual(entryTimes(feed), [
    // CHANGELOG.md's 0.9.1 (a stand-in, dated the day after), with no tag time here
    ['Caitlyn SDKs 0.9.1', '2026-12-02T00:00:00Z'],
    ['Caitlyn SDKs 0.13.0-beta.3 (beta)', '2026-12-01T20:15:25Z'],
    ['Caitlyn SDKs 0.13.0-beta.2 (beta)', '2026-12-01T11:20:23Z'],
    ['Caitlyn SDKs 0.13.0-beta.1 (beta)', '2026-12-01T04:20:30Z'],
    // An API release has a date alone
    ['Caitlyn API 5.120.0', '2026-12-01T00:00:00Z'],
    ['Caitlyn SDKs 0.9.0', '2026-11-30T00:00:00Z'],
  ]);
  assert.match(feed.split('<entry>')[0], /<updated>2026-12-02T00:00:00Z<\/updated>/);
  // The feed's own time is its newest entry's, so it moves with each beta: before beta.3, with it, and with 0.9.1
  const upTo = (n) => atomFeed(sdk.filter((r) => r.beta && Number(r.version.at(-1)) <= n), [], { base: 'https://build.caitlyn.ai', betas: true }).split('<entry>')[0];
  assert.match(upTo(1), /<updated>2026-12-01T04:20:30Z<\/updated>/);
  assert.match(upTo(2), /<updated>2026-12-01T11:20:23Z<\/updated>/);
  assert.match(upTo(3), /<updated>2026-12-01T20:15:25Z<\/updated>/);
  // The stable feed leaves the betas out, and is as new as its newest stable release
  const stable = atomFeed(mergeReleases(sdk, []), [], { base: 'https://build.caitlyn.ai' });
  assert.match(stable.split('<entry>')[0], /<updated>2026-12-02T00:00:00Z<\/updated>/);
  // The page still gives each its date alone
  const { siteBody } = changelogPage(mergeReleases(sdk, [api]), []);
  assert.match(siteBody, /Beta, <time datetime="2026-12-01">1 December 2026<\/time>/);
  assert.doesNotMatch(siteBody, /T\d\d:\d\d/);
});

test("a release whose tag isn't here, or whose tag's time is on another day, is dated at midnight", () => {
  const times = new Map([
    ['0.13.0-beta.3', '2026-12-01T20:15:25Z'],
    // Not the date CHANGELOG.md gives 0.9.1 (2026-12-02), so left out
    ['0.9.1', '2026-12-03T01:00:00Z'],
  ]);
  const releases = addTagTimes(parseChangelog(SAME_DAY), times);
  assert.equal(releases.find((r) => r.version === '0.13.0-beta.2').time, undefined);
  assert.equal(releases.find((r) => r.version === '0.9.1').time, undefined);
  const feed = atomFeed(mergeReleases(releases, []), [], { base: 'https://build.caitlyn.ai', betas: true });
  const at = Object.fromEntries(entryTimes(feed));
  assert.equal(at['Caitlyn SDKs 0.13.0-beta.3 (beta)'], '2026-12-01T20:15:25Z');
  assert.equal(at['Caitlyn SDKs 0.13.0-beta.2 (beta)'], '2026-12-01T00:00:00Z');
  assert.equal(at['Caitlyn SDKs 0.13.0-beta.1 (beta)'], '2026-12-01T00:00:00Z');
  assert.equal(at['Caitlyn SDKs 0.9.1'], '2026-12-02T00:00:00Z');
  // The order is still the page's: by date, then as listed
  assert.deepEqual(Object.keys(at), ['Caitlyn SDKs 0.9.1', 'Caitlyn SDKs 0.13.0-beta.3 (beta)', 'Caitlyn SDKs 0.13.0-beta.2 (beta)', 'Caitlyn SDKs 0.13.0-beta.1 (beta)', 'Caitlyn SDKs 0.9.0']);
  assert.match(feed.split('<entry>')[0], /<updated>2026-12-02T00:00:00Z<\/updated>/);
  // No time at all: every entry at midnight, as before
  assert.ok(entryTimes(atomFeed(addTagTimes(parseChangelog(SAME_DAY), new Map()), [], { base: 'https://build.caitlyn.ai', betas: true })).every(([, t]) => t.endsWith('T00:00:00Z')));
});

test("a tag's time is its tagger date when it is annotated, else its commit's, in UTC", () => {
  const times = parseTagTimes(['v0.13.0-beta.1\t2026-12-01T17:20:30+13:00\t2026-12-01T04:00:00Z', 'v0.12.0\t\t2026-11-30T08:14:32+13:00', 'go/v0.12.0\t\t2026-11-30T08:14:32+13:00', 'vnext\t\tnot a date', ''].join('\n'));
  assert.deepEqual([...times], [
    ['0.13.0-beta.1', '2026-12-01T04:20:30Z'],
    ['0.12.0', '2026-11-29T19:14:32Z'],
  ]);
});

test('the release tags are read from git: annotated and lightweight', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'changelog-tags-'));
  try {
    tagRepo(dir);
    const warnings = [];
    const times = readTagTimes(dir, { warn: (m) => warnings.push(m) });
    assert.equal(times.get('0.12.0'), '2026-11-29T19:14:32Z');
    assert.equal(times.get('0.13.0-beta.1'), '2026-12-01T04:20:30Z');
    assert.deepEqual(warnings, []);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("when git can't read the tags, there are no times, the build carries on, and a warning names git's error", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'changelog-no-git-'));
  try {
    const read = (where) => {
      const warnings = [];
      const times = readTagTimes(where, { warn: (m) => warnings.push(m) });
      return { times, warnings };
    };
    // A real, empty directory that isn't a repository (git stops looking at the temporary directory's parent)
    process.env.GIT_CEILING_DIRECTORIES = path.dirname(dir);
    const empty = read(dir);
    assert.equal(empty.times.size, 0);
    assert.equal(empty.warnings.length, 1);
    assert.match(empty.warnings[0], /could not read the release tags' times \(git for-each-ref: .*not a git repository.*, exit 128\)/i);
    // A directory that doesn't exist (ENOENT): no git error to name, the error itself instead
    const missing = read(path.join(dir, 'missing'));
    assert.equal(missing.times.size, 0);
    assert.match(missing.warnings[0], /could not read the release tags' times \(git for-each-ref: .*ENOENT/);
    // One bad ref, a tag naming an object that isn't here (as a stale tag in a runner's cached clone can), makes the
    // whole listing fail: every time is lost, and the warning says so
    const repo = path.join(dir, 'repo');
    fs.mkdirSync(repo);
    tagRepo(repo);
    fs.writeFileSync(path.join(repo, '.git/refs/tags/v0.14.0'), `${'1'.repeat(40)}\n`);
    const bad = read(repo);
    assert.equal(bad.times.size, 0);
    assert.equal(bad.warnings.length, 1);
    // git's message varies (Linux git names the missing object; some builds crash with a signal), so only its form
    assert.match(bad.warnings[0], /could not read the release tags' times \(git for-each-ref: .+, (?:exit \d+|killed by SIG\w+)\)/);
    // A repository with no release tags is no problem
    const none = path.join(dir, 'none');
    fs.mkdirSync(none);
    git(none, ['init', '-q'], '2026-11-29T19:14:32Z');
    assert.deepEqual(read(none), { times: new Map(), warnings: [] });
  } finally {
    delete process.env.GIT_CEILING_DIRECTORIES;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

const GIT_ENV = { GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.com', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.com', GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
const git = (cwd, args, date) => execFileSync('git', args, { cwd, env: { ...process.env, ...GIT_ENV, GIT_COMMITTER_DATE: date, GIT_AUTHOR_DATE: date }, stdio: 'ignore' });
/** A repository with a lightweight release tag, v0.12.0, and an annotated beta tagged later than its commit. */
function tagRepo(dir) {
  git(dir, ['init', '-q'], '2026-11-29T19:14:32Z');
  git(dir, ['commit', '-q', '--allow-empty', '-m', 'release'], '2026-11-29T19:14:32Z');
  git(dir, ['tag', 'v0.12.0'], '2026-11-29T19:14:32Z');
  // Tagged later than its commit: the tag's own time wins
  git(dir, ['tag', '-a', '-m', 'beta', 'v0.13.0-beta.1'], '2026-12-01T04:20:30Z');
}
