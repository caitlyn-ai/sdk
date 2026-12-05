// The release notes (scripts/release-notes.mjs): change files, the section semantic-release writes into CHANGELOG.md,
// the merge request check, and the Unreleased entry a merge request's preview opens its Changelog with. The section is
// read back by the Changelog page (scripts/docs-changelog.mjs), so these tests go through both.
//
// fixtures/release-notes/<version>/ are the change files 0.10.0, 0.10.1 and 0.11.0 would have had, written from their
// merge requests (!76, !78 and !82) for the dry run that regenerates their notes. Run: npm test (in docs/site).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { THIS_MR, atomFeed, changelogPage, parseChangelog, releaseViews } from '../../../scripts/docs-changelog.mjs';
import { agreementProblems, apiGroups, collect, lateProblems, parseChangeFile, parseCommit, renderSection, sitePages, withoutCovered } from '../../../scripts/release-notes.mjs';
import { lineProblems } from '../../../scripts/docs-wording.mjs';

const root = path.resolve(import.meta.dirname, '../../..');
const backfill = path.join(import.meta.dirname, 'fixtures/release-notes');

/**
 * This checkout as a repository of its own, built once: one commit of every tracked file as the working tree has it.
 * The tests that need a history build it on this, never on a clone of the checkout itself. CI's checkout is shallow
 * and partial, and cloning it needs objects it never fetched: the clone fails, or not, by which ones happen to be
 * there. Built from the files, the fixture is the same whatever the checkout's shape, and fetches nothing.
 */
let checkoutRepo;
const checkout = () => {
  if (checkoutRepo) return checkoutRepo;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'checkout-'));
  process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
  for (const file of execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean)) {
    const from = path.join(root, file);
    if (!fs.existsSync(from)) continue; // deleted in the working tree, or outside a sparse checkout
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.copyFileSync(from, path.join(dir, file));
  }
  const env = { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.com', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.com' };
  for (const args of [['init', '-q'], ['add', '-A', '-f', '.'], ['-c', 'commit.gpgsign=false', 'commit', '-q', '-m', 'chore: this checkout']]) execFileSync('git', args, { cwd: dir, env, stdio: 'ignore' });
  return (checkoutRepo = dir);
};

const FILE = `---
type: feat
scope: typescript
summary: one page of any list
---

- **One page:** \`list().page()\` reads one page. See [Read one page](/pagination/#read-one-page).
- **The next page:** \`page.nextPage()\` reads the next,
  with the same input. See [Pagination](https://build.caitlyn.ai/pagination/).
`;

test('a change file is its type, scope, summary and highlights; a highlight may run over several lines', () => {
  const f = parseChangeFile(FILE, 'changes/pages.md');
  assert.deepEqual(f.problems, []);
  assert.equal(f.type, 'feat');
  assert.equal(f.scope, 'typescript');
  assert.equal(f.breaking, false);
  assert.equal(f.summary, 'one page of any list');
  assert.equal(f.highlights.length, 2);
  assert.match(f.highlights[1], /reads the next, with the same input\. See/);
});

test('a change file that would publish badly names each problem', () => {
  const problems = (text) => parseChangeFile(text, 'changes/x.md').problems.join('\n');
  assert.match(problems('no front matter'), /no front matter/);
  assert.match(problems('---\ntype: feature\nsummary: x\n---\n'), /type is "feature"/);
  assert.match(problems('---\ntype: feat\n---\n'), /no summary/);
  assert.match(problems('---\ntype: feat\nsummary: a line.\n---\n'), /ends with a full stop/);
  assert.match(problems('---\ntype: feat\ncolour: red\nsummary: x\n---\n'), /"colour"/);
  assert.match(problems('---\ntype: feat\nsummary: x\n---\n- no lead. See [P](/pagination/).\n'), /bold lead/);
  assert.match(problems('---\ntype: feat\nsummary: x\n---\n- **Lead:** no link at all.\n'), /links no page/);
  assert.match(problems('---\ntype: feat\nsummary: x\n---\n- **Lead:** see [it](/pagination).\n'), /names no page/);
  assert.match(problems('---\ntype: feat\nsummary: x\n---\n- **Lead:** [MR](https://git.customd.com/custom-d/caitlyn/sdk/-/merge_requests/1) and [P](/pagination/).\n'), /neither a page/);
  assert.match(problems('---\ntype: feat\nbreaking: true\nsummary: x\n---\n'), /needs a highlight saying what to change/);
  assert.match(problems('---\ntype: feat\nsummary: x\n---\nA paragraph.\n'), /outside the list/);
});

test('the backfilled change files for 0.10.0, 0.10.1 and 0.11.0 read well', () => {
  for (const v of fs.readdirSync(backfill)) {
    for (const f of fs.readdirSync(path.join(backfill, v))) {
      const parsed = parseChangeFile(fs.readFileSync(path.join(backfill, v, f), 'utf8'), `${v}/${f}`);
      assert.deepEqual(parsed.problems, [], `${v}/${f}`);
    }
  }
});

test('a commit is read as semantic-release reads it: a ! or a BREAKING CHANGE footer breaks', () => {
  assert.deepEqual(parseCommit({ subject: 'feat(go)!: scopes' }), { hash: null, type: 'feat', scope: 'go', breaking: true, subject: 'scopes' });
  assert.equal(parseCommit({ subject: 'fix: x', body: 'BREAKING CHANGE: y' }).breaking, true);
  assert.equal(parseCommit({ subject: 'Merge branch x' }), null);
});

// A release's notes, as semantic-release writes them, read back by the Changelog page
const pages = [
  { slug: 'pagination', title: 'Pagination', kind: 'pages' },
  { slug: 'sdk/cancel-ingestion-batch-item', title: 'Cancel a batch item', kind: 'reference', operation: { name: 'CancelIngestionBatchItem' } },
  { slug: 'sdk/types/ingestion-batch-status', title: 'IngestionBatchStatus', kind: 'types' },
];
const api = [
  { kind: 'operationAdded', surface: 'beta', operation: 'CancelIngestionBatchItem', stability: 'beta', title: 'Cancel a batch item' },
  { kind: 'enumValueRemoved', surface: 'beta', shape: 'IngestionBatchStatus', value: 'expired' },
];
const file = parseChangeFile(FILE, 'changes/pages.md');
const entries = [
  { type: 'feat', scope: file.scope, breaking: true, subject: file.summary, highlights: file.highlights, commit: 'abcdef1234567890' },
  { type: 'fix', scope: null, breaking: false, subject: 'a commit with no change file', highlights: [], commit: '1234567abcdef' },
];
const section = renderSection({ version: '0.12.0', previousTag: 'v0.11.0', date: '2026-12-01', entries, apiGroups: apiGroups(api, { pages }) });

test('the section is CHANGELOG.md\'s form: compare link, entries with their commits and highlights, the API, breaking changes', () => {
  assert.match(section, /^# \[0\.12\.0\]\(https:\/\/github\.com\/caitlyn-ai\/sdk\/compare\/v0\.11\.0\.\.\.v0\.12\.0\) \(2026-12-01\)\n/);
  assert.match(section, /\n### Features\n\n\* \*\*typescript:\*\* one page of any list \(\[abcdef1\]\(https:\/\/github\.com\/caitlyn-ai\/sdk\/commit\/abcdef1234567890\)\)\n {2}\* \*\*One page:\*\*/);
  assert.match(section, /See \[Read one page\]\(https:\/\/build\.caitlyn\.ai\/pagination\/#read-one-page\)/, 'links are absolute, for GitHub readers');
  assert.match(section, /\n### New operations\n\n\* \[Cancel a batch item\]\(https:\/\/build\.caitlyn\.ai\/sdk\/cancel-ingestion-batch-item\/\) \(`CancelIngestionBatchItem`\)\n/);
  assert.match(section, /\n### Breaking API changes\n\n\* \[`IngestionBatchStatus`\]\(https:\/\/build\.caitlyn\.ai\/sdk\/types\/ingestion-batch-status\/\): drops the value `expired`\.\n/);
  assert.match(section, /\n### BREAKING CHANGES\n\n\* \*\*typescript:\*\* one page of any list\n/);
  assert.equal(section.match(/git\.customd\.com/), null);
  assert.match(renderSection({ version: '0.12.1', previousTag: 'v0.12.0', date: '2026-12-02', entries: [entries[1]] }), /^## \[0\.12\.1\]/, 'a patch release is a level-two heading');
});

test('the Changelog page reads the section back: badges, highlights within the site, the API under its own badges', () => {
  const [release] = parseChangelog(section);
  assert.equal(release.version, '0.12.0');
  const { views } = releaseViews([release], pages);
  const groups = Object.fromEntries(views[0].groups.map((g) => [g.label, g]));
  assert.deepEqual(views[0].groups.map((g) => g.label), ['Breaking', 'Breaking in the API', 'Fixed', 'New in the API']);
  assert.equal(groups['Breaking in the API'].badge, 'breaking');
  assert.equal(groups['New in the API'].badge, 'new');
  assert.match(groups.Breaking.items[0], /\n {2}- \*\*One page:\*\* .*See \[Read one page\]\(\/pagination\/#read-one-page\)/, 'highlights link within the site');
  assert.match(groups['New in the API'].items[0], /^- \[Cancel a batch item\]\(\/sdk\/cancel-ingestion-batch-item\/\)/);
  assert.equal(views[0].compare.text, 'Show diff');
});

test('the page: badges name the kind of change, "See" is a footnote, a change many operations share leads them, and Slack is explained', () => {
  const changelog = fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8');
  const { siteBody, body } = changelogPage(parseChangelog(changelog), [], { feed: '/changelog/feed.xml' });
  assert.match(siteBody, /<span class="caitlyn-stability" data-change="changed">Changed<\/span><span class="caitlyn-release-scope">in the API<\/span>/);
  assert.match(siteBody, /<span class="caitlyn-see">See \[Retries\]\([^)]+\)\.<\/span>/);
  assert.match(siteBody, /^- Each request's `ifMatch` is now `EntityTagCondition` \(was `EntityTag`\), in 14 operations:<span class="caitlyn-api-subjects">(<span class="caitlyn-api-subject">\[`\w+`\]\([^)]+\)<\/span>){14}<\/span>$/m);
  // The Slack command is a button that copies it (the docs kit's scripts/copy-command.ts)
  assert.match(siteBody, /<div class="caitlyn-follow">\n<p><strong>Get each release in Slack\.<\/strong>/);
  assert.match(siteBody, /<button type="button" class="caitlyn-copy-command" data-copy="\/feed subscribe https:\/\/build\.caitlyn\.ai\/changelog\/feed\.xml" aria-label="Copy the command: [^"]+"><code>\/feed subscribe https:\/\/build\.caitlyn\.ai\/changelog\/feed\.xml<\/code>/);
  assert.match(body, /run `\/feed subscribe https:\/\/build\.caitlyn\.ai\/changelog\/feed\.xml`/, 'the Markdown copy keeps the command inline');
  // The Markdown copy keeps the plain line, with no styling spans
  assert.match(body, /^- Each request's `ifMatch` .*, in 14 operations: \[`CreateDocumentVersion`\]/m);
  assert.doesNotMatch(body, /caitlyn-(see|entry-title|api-subject)/);
});

test('the feed carries the highlights and the API changes too, and passes the public-wording check', () => {
  const feed = atomFeed(parseChangelog(section), pages, { base: 'https://build.caitlyn.ai' });
  assert.match(feed, /One page:/);
  assert.match(feed, /Breaking in the API/);
  // The summary, what Slack's RSS app shows under the title: the breaking change first, then the headline changes
  assert.match(feed, /<summary>Includes a breaking change\. One page of any list\. [^<]*And \d+ changes? in the API\.<\/summary>/);
  assert.match(feed, /href=&quot;https:\/\/build\.caitlyn\.ai\/pagination\/#read-one-page&quot;/);
});

test("a merge request's Unreleased entry heads the page, marks its own entries, and never reaches the feed", () => {
  const preview = renderSection({ version: 'Unreleased', date: '2026-12-01', entries });
  assert.match(preview, /^# Unreleased \(2026-12-01\)\n/);
  const [unreleased] = parseChangelog(preview);
  assert.equal(unreleased.unreleased, true);
  unreleased.since = 'v0.11.0';
  for (const c of unreleased.changes) c.thisMr = c.subject === 'one page of any list';
  const page = changelogPage([unreleased, ...parseChangelog(section)], pages);
  assert.match(page.siteBody, /<section class="caitlyn-release" data-kind="unreleased"[^>]*>[\s\S]*?## Unreleased \{#unreleased\}/);
  assert.match(page.siteBody, /what main has since v0\.11\.0, the latest stable release, with this merge request merged/);
  assert.ok(page.siteBody.includes(`**TypeScript:** One page of any list</span> ${THIS_MR}`), 'its own entry is marked');
  assert.ok(!page.siteBody.includes(`A commit with no change file</span> ${THIS_MR}`), 'an entry merged before it is not');
  assert.match(page.body, /\*\*TypeScript:\*\* One page of any list \*\(This merge request\)\*/, 'the Markdown copy says it in words');
  assert.ok(page.siteBody.indexOf('{#unreleased}') < page.siteBody.indexOf('{#v0-12-0}'));
  const feed = atomFeed([unreleased, ...parseChangelog(section)], pages, { base: 'https://build.caitlyn.ai' });
  assert.equal(feed.match(/Unreleased/), null);
});

test('a releasing title needs a change file of its type, and ! and breaking: true go together', () => {
  const feat = parseChangeFile(FILE, 'changes/pages.md');
  const breaking = { ...feat, breaking: true };
  assert.deepEqual(agreementProblems({ title: 'feat(typescript): pages', added: [feat] }), []);
  assert.deepEqual(agreementProblems({ title: 'build: faster make check', added: [] }), []);
  assert.deepEqual(agreementProblems({ title: 'fix(docs): a typo', added: [] }), [], 'a docs fix is left off the Changelog, so needs no file');
  assert.match(agreementProblems({ title: 'feat: pages', added: [] }).join(), /add a change file/);
  assert.match(agreementProblems({ title: 'fix: pages', added: [feat] }).join(), /type is feat, but the title's is fix/);
  assert.match(agreementProblems({ title: 'feat!: pages', added: [feat] }).join(), /needs breaking: true/);
  assert.match(agreementProblems({ title: 'feat: pages', added: [breaking] }).join(), /needs a ! before its colon: "feat!: pages"/);
  assert.match(agreementProblems({ title: 'chore: tidy', added: [feat] }).join(), /makes none: use feat/);
  const dropped = [{ kind: 'enumValueRemoved', shape: 'IngestionBatchStatus', value: 'expired' }];
  assert.match(agreementProblems({ title: 'feat: pages', added: [feat], breakingApi: dropped }).join(), /break callers \(enumValueRemoved IngestionBatchStatus\.expired\)/);
  assert.deepEqual(agreementProblems({ title: 'feat!: pages', added: [breaking], breakingApi: dropped }), []);
});

// A release happens if and only if a package input changes (scripts/package-inputs.mjs), so the title has to agree
// with what the merge request changes, both ways
test('a releasing title must change a package, and a change to a package needs a releasing title', () => {
  const feat = parseChangeFile(FILE, 'changes/pages.md');
  const rust = [{ name: 'caitlyn-sdk-core', files: ['rust/caitlyn-sdk-core/src/client.rs'] }];
  const none = [];
  assert.deepEqual(agreementProblems({ title: 'feat(typescript): pages', added: [feat], packages: rust }), []);
  assert.deepEqual(agreementProblems({ title: 'docs: a typo', added: [], packages: none }), []);
  assert.deepEqual(agreementProblems({ title: 'ci: a faster pipeline', added: [], packages: none }), []);
  // A releasing title that changes no package: what fix(docs) and feat on tooling used to release
  for (const title of ['fix(docs): a typo', 'feat: a faster model:main', 'perf(ci): cache cargo', 'feat!: drop a guide']) {
    assert.match(agreementProblems({ title, added: [], packages: none }).join(), /makes a release, but this merge request changes no package/, title);
  }
  // A non-releasing title that changes a package
  for (const title of ['chore: bump reqwest', 'ci: retry a 503', 'docs(rust): a comment', 'test: a case', 'build: a lock file', 'refactor(rust): split client.rs', 'style: format']) {
    assert.match(agreementProblems({ title, added: [], packages: rust }).join(), /changes what packages ship, caitlyn-sdk-core \(rust\/caitlyn-sdk-core\/src\/client\.rs\), so it makes a release: use fix, feat or perf/, title);
  }
});

test('a file written after its change merged names the commit, and is checked against that commit, not the title', () => {
  const late = parseChangeFile(FILE.replace('type: feat\n', 'type: feat\ncommit: c3b60ec0\n'), 'changes/ranges.md');
  assert.equal(late.describes, 'c3b60ec0');
  assert.deepEqual(late.problems, []);
  assert.match(parseChangeFile(FILE.replace('type: feat\n', 'type: feat\ncommit: HEAD~1\n'), 'x.md').problems.join(), /give the hash of the commit it describes/);
  const commit = (subject) => parseCommit({ hash: 'c3b60ec0', subject });
  const one = (over) => lateProblems([{ file: late, commit: commit('feat: every SDK refuses a value outside its range'), found: true, released: false, covered: false, ...over }]);
  assert.deepEqual(one({}), []);
  assert.match(one({ found: false }).join(), /not on the target branch/);
  // Not found in a history still shallow is not knowing: a different problem, saying so
  assert.match(one({ found: false, unknown: true }).join(), /too shallow to tell whether it is on the target branch/);
  assert.doesNotMatch(one({ found: false, unknown: true }).join(), /which is not on the target branch/);
  assert.match(one({ released: true }).join(), /already released/);
  assert.match(one({ covered: true }).join(), /already has a change file/);
  assert.match(one({ commit: commit('fix: ranges') }).join(), /type is feat, but commit c3b60ec0's is fix/);
  assert.match(one({ commit: commit('feat!: ranges') }).join(), /breaking is false, but commit c3b60ec0 is breaking/);
  assert.match(one({ commit: commit('chore: ranges') }).join(), /makes no release/);
});

// The dry run: 0.10.0, 0.10.1 and 0.11.0's notes regenerated from their tags and the backfilled change files
const hasTags = (() => {
  try {
    for (const tag of ['v0.9.0', 'v0.10.0', 'v0.10.1', 'v0.11.0']) execFileSync('git', ['rev-parse', '--verify', '--quiet', `${tag}^{commit}`], { cwd: root, stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
})();
test('the dry run regenerates 0.10.0, 0.10.1 and 0.11.0: every change file, every API change, nothing internal', { skip: hasTags ? false : 'this checkout has no release tags (a shallow clone)' }, async () => {
  const site = await sitePages();
  const run = (version, from, to) => {
    const dir = path.join(backfill, version);
    const files = fs.readdirSync(dir).map((f) => parseChangeFile(fs.readFileSync(path.join(dir, f), 'utf8'), f));
    return renderSection({ version, previousTag: from, date: '2026-11-20', ...collect({ from, to, files, site }) });
  };
  const v0100 = run('0.10.0', 'v0.9.0', 'v0.10.0');
  const v0101 = run('0.10.1', 'v0.10.0', 'v0.10.1');
  const v0110 = run('0.11.0', 'v0.10.1', 'v0.11.0');
  assert.match(v0100, /\* aligned error codes and safer batch uploads \(\[314e0dd\]/, "the file takes its release commit's place");
  assert.match(v0100, /### Breaking API changes\n\n\* \[`IngestionBatchStatus`\]\([^)]+\): drops the value `expired`\./);
  assert.match(v0101, /### New operations\n\n\* \[[^\]]+\]\(https:\/\/build\.caitlyn\.ai\/sdk\/cancel-ingestion-batch-item\/\) \(`CancelIngestionBatchItem`\)/);
  assert.match(v0101, /`uploadWindowSeconds`/);
  assert.match(v0101, /### Changed operations and types\n[^#]*`ifMatch` is now `EntityTagCondition` \(was `EntityTag`\)/, 'If-Match takes every entity tag it did, and *');
  assert.doesNotMatch(v0101, /### Breaking API changes/, 'a plain string that takes more values breaks no one');
  assert.doesNotMatch(v0101, /IngestionBatchBody/, 'a mixin is no type a reader meets');
  assert.doesNotMatch(v0110, /### (New operations|Changed operations|Breaking API)/, '0.11.0 left the model as it was');
  assert.doesNotMatch(`${v0100}${v0101}${v0110}`, /SDK 0\.1\d\.\d/, "no merge request title's internal phrasing");
  for (const line of `${v0100}${v0101}${v0110}`.split('\n')) assert.deepEqual(lineProblems(line), [], line);
});

test("the Unreleased preview reads main as the merge request branched from it, not main's tip", (t) => {
  // A clone with this checkout's scripts, where main has moved on past the branch: an entry merged since may link a
  // page this branch's tree lacks, which failed the preview's docs build (!105) until the branch merged main in
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'unreleased-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.com', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.com' } });
  execFileSync('git', ['clone', '-q', '--shared', '--no-checkout', checkout(), dir]);
  git('checkout', '-q', '--detach', execFileSync('git', ['rev-parse', 'HEAD'], { cwd: checkout(), encoding: 'utf8' }).trim());
  fs.cpSync(path.join(root, 'scripts'), path.join(dir, 'scripts'), { recursive: true });
  fs.cpSync(path.join(root, 'docs/kit/src'), path.join(dir, 'docs/kit/src'), { recursive: true });
  if (fs.existsSync(path.join(root, 'build/model'))) fs.cpSync(path.join(root, 'build/model'), path.join(dir, 'build/model'), { recursive: true });
  const branch = git('rev-parse', 'HEAD').trim();
  git('checkout', '-q', '-b', 'moved-on');
  fs.writeFileSync(path.join(dir, 'changes/zz-moved-on.md'), '---\ntype: feat\nsummary: a change main gained after the branch\n---\n');
  git('add', 'changes/zz-moved-on.md');
  git('commit', '-q', '-m', 'feat: a change main gained after the branch');
  const preview = () =>
    execFileSync(process.execPath, ['scripts/release-notes.mjs', 'unreleased'], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, CI_MERGE_REQUEST_TARGET_BRANCH_NAME: 'moved-on', CI_MERGE_REQUEST_TITLE: 'test: a branch behind main' } });
  git('checkout', '-q', '--detach', branch);
  assert.doesNotMatch(preview(), /a change main gained after the branch/, 'a branch behind main previews main as it branched');
  git('merge', '-q', '--ff-only', 'moved-on');
  assert.match(preview(), /a change main gained after the branch/, 'merging main in brings the preview up to date');
});

test('what main has since the newest beta: from its tag, or with no beta since the last stable release, from that release', (t) => {
  // A clone with this checkout's scripts and tags of its own: a stable release, a change, a beta, another change
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'since-beta-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.com', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.com' } });
  execFileSync('git', ['clone', '-q', '--shared', '--no-checkout', '--no-tags', checkout(), dir]);
  git('checkout', '-q', '--detach', execFileSync('git', ['rev-parse', 'HEAD'], { cwd: checkout(), encoding: 'utf8' }).trim());
  fs.cpSync(path.join(root, 'scripts'), path.join(dir, 'scripts'), { recursive: true });
  fs.cpSync(path.join(root, 'docs/kit/src'), path.join(dir, 'docs/kit/src'), { recursive: true });
  if (fs.existsSync(path.join(root, 'build/model'))) fs.cpSync(path.join(root, 'build/model'), path.join(dir, 'build/model'), { recursive: true });
  git('tag', 'v90.0.0');
  const change = (name, summary) => {
    fs.writeFileSync(path.join(dir, `changes/${name}.md`), `---\ntype: feat\nsummary: ${summary}\n---\n`);
    git('add', `changes/${name}.md`);
    git('commit', '-q', '-m', `feat: ${summary}`);
  };
  change('zz-in-the-beta', 'a change the beta has');
  git('tag', 'v90.1.0-beta.1');
  change('zz-since-the-beta', 'a change merged since the beta');
  const since = (...args) => execFileSync(process.execPath, ['scripts/release-notes.mjs', 'since-beta', ...args], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const fromBeta = since('90.1.0-beta.1');
  assert.match(fromBeta, /^# Unreleased \(\d{4}-\d{2}-\d{2}\)$/m);
  assert.match(fromBeta, /a change merged since the beta/);
  assert.doesNotMatch(fromBeta, /a change the beta has/, 'the beta\'s own changes are its In beta row\'s');
  // No beta since the last stable release: everything since that release
  const fromStable = since();
  assert.match(fromStable, /a change the beta has/);
  assert.match(fromStable, /a change merged since the beta/);
  // Nothing since the beta: no entry
  git('tag', 'v90.1.0-beta.2');
  assert.equal(since('90.1.0-beta.2'), '');
});

test("a merge request's preview counts its Unreleased entry from the newest beta, and shows the betas below it", (t) => {
  // A clone with this checkout's scripts and tags of its own: a stable release, beta.1, beta.2, a change merged to main
  // since, and a merge request branched from there adding a change file of its own
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'preview-since-beta-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.com', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.com' } });
  execFileSync('git', ['clone', '-q', '--shared', '--no-checkout', '--no-tags', checkout(), dir]);
  git('checkout', '-q', '--detach', execFileSync('git', ['rev-parse', 'HEAD'], { cwd: checkout(), encoding: 'utf8' }).trim());
  fs.cpSync(path.join(root, 'scripts'), path.join(dir, 'scripts'), { recursive: true });
  fs.cpSync(path.join(root, 'docs/kit/src'), path.join(dir, 'docs/kit/src'), { recursive: true });
  if (fs.existsSync(path.join(root, 'build/model'))) fs.cpSync(path.join(root, 'build/model'), path.join(dir, 'build/model'), { recursive: true });
  const change = (name, summary, commit = true) => {
    fs.writeFileSync(path.join(dir, `changes/${name}.md`), `---\ntype: feat\nsummary: ${summary}\n---\n`);
    if (!commit) return;
    git('add', `changes/${name}.md`);
    git('commit', '-q', '-m', `feat: ${summary}`);
  };
  git('tag', 'v90.0.0');
  change('zz-in-beta-1', 'a change beta one has');
  git('tag', 'v90.1.0-beta.1');
  change('zz-in-beta-2', 'a change beta two has');
  git('tag', 'v90.1.0-beta.2');
  change('zz-since-beta-2', 'a change merged since beta two');
  git('branch', '-q', 'main-here');
  // The merge request's own change file, not yet committed (the preview reads the working tree)
  change('zz-this-mr', 'a change this merge request makes', false);
  const run = () => {
    const out = execFileSync(process.execPath, ['scripts/release-notes.mjs', 'unreleased'], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, CI_MERGE_REQUEST_TARGET_BRANCH_NAME: 'main-here', CI_MERGE_REQUEST_TITLE: 'feat: a change this merge request makes' } });
    return out;
  };
  const preview = run();
  assert.match(preview, /a change merged since beta two/);
  assert.match(preview, /a change this merge request makes/);
  assert.doesNotMatch(preview, /a change beta one has|a change beta two has/, 'the betas\' own changes are their In beta entries');
  // Its stderr names the tag it counts from
  const from = execFileSync('sh', ['-c', `${JSON.stringify(process.execPath)} scripts/release-notes.mjs unreleased 2>&1 >/dev/null | grep '^Counted from'`], { cwd: dir, encoding: 'utf8', env: { ...process.env, CI_MERGE_REQUEST_TARGET_BRANCH_NAME: 'main-here', CI_MERGE_REQUEST_TITLE: 'feat: a change this merge request makes' } });
  assert.equal(from.trim(), 'Counted from v90.1.0-beta.2');
  // With no beta since the last stable release, it counts from that release
  git('tag', '-d', 'v90.1.0-beta.1', 'v90.1.0-beta.2');
  const fromStable = run();
  assert.match(fromStable, /a change beta one has/);
  assert.match(fromStable, /a change merged since beta two/);
});

test("the preview's page: Unreleased first, naming the beta it counts from, then each beta in the timeline, with no switch", () => {
  const [unreleased] = parseChangelog(renderSection({ version: 'Unreleased', date: '2026-12-01', entries }));
  unreleased.since = 'v0.12.0-beta.2';
  for (const c of unreleased.changes) c.thisMr = c.subject === 'one page of any list';
  const beta = (version, subject) => parseChangelog(`# [${version}](https://github.com/x/compare/a...b) (2026-11-2${version.at(-1)})\n\n### Features\n\n* ${subject} ([abc1234](https://github.com/x/commit/abc1234))\n`)[0];
  const betas = [beta('0.12.0-beta.2', 'a change beta two has'), beta('0.12.0-beta.1', 'a change beta one has')];
  assert.ok(betas.every((b) => b.beta));
  const page = changelogPage([unreleased, ...betas, ...parseChangelog(section)], pages);
  assert.match(page.siteBody, /what main has since v0\.12\.0-beta\.2, the newest beta, with this merge request merged\. Entries marked "This merge request" are its own\./);
  assert.ok(page.siteBody.includes(`**TypeScript:** One page of any list</span> ${THIS_MR}`), 'its own entries keep their mark');
  // Both betas, below Unreleased and above the stable release, shown as the live Beta view shows them
  const at = (id) => page.siteBody.indexOf(`{#${id}}`);
  assert.ok(at('unreleased') < at('v0-12-0-beta-2') && at('v0-12-0-beta-2') < at('v0-12-0-beta-1') && at('v0-12-0-beta-1') < at('v0-12-0'));
  assert.doesNotMatch(page.siteBody, /data-channel-only="beta"/, 'nothing behind the switch');
  assert.doesNotMatch(page.siteBody, /caitlyn-channel-switch/, 'and no switch');
  assert.match(page.siteBody, /## In beta: 0\.12\.0-beta\.2/);
  // With nothing since the beta, it says so, and no word on which entries are its own
  const [empty] = parseChangelog(renderSection({ version: 'Unreleased', date: '2026-12-01', entries: [] }));
  empty.since = 'v0.12.0-beta.2';
  assert.match(changelogPage([empty, ...betas], pages).siteBody, /with this merge request merged\. Nothing yet\./);
  // The contents list the betas too: the rule hiding them applies only where they are behind the switch
  const css = fs.readFileSync(path.join(import.meta.dirname, '../src/styles/components.css'), 'utf8');
  assert.match(css, /:has\(\.caitlyn-releases > \[data-channel-only='beta'\]\) :is\(starlight-toc, mobile-starlight-toc\) li:has\(/);
  assert.match(page.siteBody, /<div class="caitlyn-releases">\n\n<section/, 'no beta row behind the switch in the preview');
  // The Markdown copy stays the stable releases', with the line linking the beta feed
  assert.doesNotMatch(page.body, /0\.12\.0-beta\.[12] \{#/);
  assert.match(page.body, /beta\.xml/);
});

// Each entry is something a developer acts on: no heading with nothing under it, and no line the API's generated list
// says again
test('a change file with no highlights must say entry: none, which adds no entry; covers names what the API list says again', () => {
  const head = (extra) => `---\ntype: feat\n${extra}summary: groundwork for operations to come\n---\n`;
  assert.match(parseChangeFile(head(''), 'a.md').problems.join('\n'), /a heading with nothing under it/);
  const silent = parseChangeFile(head('commit: 0ffdd4dd\nentry: none\n'), 'b.md');
  assert.deepEqual(silent.problems, []);
  assert.equal(silent.silent, true);
  assert.match(parseChangeFile(head('entry: some\n'), 'c.md').problems.join('\n'), /the only value is none/);
  assert.match(parseChangeFile(`${head('entry: none\n')}\n${'- **A lead:** words. See [Pagination](/pagination/).'}\n`, 'd.md').problems.join('\n'), /highlights would never show/);
  assert.match(parseChangeFile(head('breaking: true\nentry: none\n'), 'e.md').problems.join('\n'), /can't be entry: none/);
  const covers = parseChangeFile(`${head('covers: PublishAgentVersion, PutAccess\n')}\n- **A lead:** words. See [Retries](/retries/).\n`, 'f.md');
  assert.deepEqual(covers.problems, []);
  assert.deepEqual(covers.covers, ['PublishAgentVersion', 'PutAccess']);
  assert.match(parseChangeFile(`${head('covers: publish agent\n')}\n- **A lead:** words. See [Retries](/retries/).\n`, 'g.md').problems.join('\n'), /give operation or type names/);
  const groups = [
    { key: 'changed', heading: 'Changed operations and types', items: [
      { md: 'x', subject: '[`PublishAgentVersion`](/sdk/publish-agent-version/) and [`ResetDraftVersion`](/sdk/reset-draft-version/)' },
      { md: 'y', subject: '[`PutAccess`](/sdk/put-access/)' },
      { md: 'z', subject: '[`ListAgents`](/sdk/list-agents/) and [`PutAccess`](/sdk/put-access/)' },
    ] },
    { key: 'new', heading: 'New operations', items: [{ md: 'w', subject: '[`PutAccess`](/sdk/put-access/)' }] },
  ];
  // A line goes only when every name it gives is covered; a group with none left goes too
  assert.deepEqual(withoutCovered(groups, new Set(['PublishAgentVersion', 'ResetDraftVersion', 'PutAccess'])).map((g) => g.items.map((i) => i.md)), [['z']]);
  assert.equal(withoutCovered(groups, new Set()), groups);
});

test("a beta's entry takes main's wording: an edited file, a dropped one, a split one, while its changes stay its tag's", (t) => {
  // A clone with this checkout's scripts: a stable tag, then a beta with two change files, then main edits one, drops
  // the other in favour of two files describing its commit, and marks a third, later change entry: none
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'beta-wording-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.com', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.com' } });
  execFileSync('git', ['clone', '-q', '--shared', '--no-checkout', '--no-tags', checkout(), dir]);
  git('checkout', '-q', '--detach', execFileSync('git', ['rev-parse', 'HEAD'], { cwd: checkout(), encoding: 'utf8' }).trim());
  fs.cpSync(path.join(root, 'scripts'), path.join(dir, 'scripts'), { recursive: true });
  fs.cpSync(path.join(root, 'docs/kit/src'), path.join(dir, 'docs/kit/src'), { recursive: true });
  if (fs.existsSync(path.join(root, 'build/model'))) fs.cpSync(path.join(root, 'build/model'), path.join(dir, 'build/model'), { recursive: true });
  const write = (name, front, body = '') => fs.writeFileSync(path.join(dir, `changes/${name}.md`), `---\n${front}---\n${body}`);
  const commit = (msg) => {
    git('add', '-A', 'changes');
    git('commit', '-q', '-m', msg);
    return git('rev-parse', '--short=8', 'HEAD').trim();
  };
  git('tag', 'v90.0.0');
  write('zz-edited', 'type: feat\nsummary: an entry as the beta said it\n', '\n- **Old:** words. See [Pagination](/pagination/).\n');
  commit('feat: an entry as the beta said it');
  write('zz-split', 'type: fix\nsummary: two fixes under one long heading\n', '\n- **One:** words. See [Retries](/retries/).\n- **Two:** words. See [Errors](/errors/).\n');
  // A change to a package, so the commit is a release's (a file describing a commit names a releasing one)
  fs.appendFileSync(path.join(dir, 'typescript/packages/sdk-core/src/zz-fixture.ts'), 'export {};\n');
  git('add', 'typescript/packages/sdk-core/src/zz-fixture.ts');
  const split = commit('fix: two fixes under one long heading');
  git('tag', 'v90.1.0-beta.1');
  // Main's editorial pass, after the beta
  write('zz-edited', 'type: feat\nsummary: an entry as main says it now\n', '\n- **New:** words. See [Pagination](/pagination/).\n');
  fs.rmSync(path.join(dir, 'changes/zz-split.md'));
  write('zz-split-one', `type: fix\ncommit: ${split}\nsummary: the first fix\n`, '\n- **One:** words. See [Retries](/retries/).\n');
  write('zz-split-two', `type: fix\ncommit: ${split}\nsummary: the second fix\n`, '\n- **Two:** words. See [Errors](/errors/).\n');
  commit('docs: the editorial pass');
  const [beta] = execFileSync(process.execPath, ['scripts/release-notes.mjs', 'betas'], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).split(/(?=^# )/m);
  assert.match(beta, /^# \[90\.1\.0-beta\.1\]/);
  assert.match(beta, /an entry as main says it now/);
  assert.doesNotMatch(beta, /as the beta said it|two fixes under one long heading/);
  assert.match(beta, /the first fix/);
  assert.match(beta, /the second fix/);
  // The editorial commit is no change of the beta's, and the 90.1.0 stable notes say the same
  assert.doesNotMatch(beta, /the editorial pass/);
  const stable = execFileSync(process.execPath, ['scripts/release-notes.mjs', 'notes', '90.1.0'], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  assert.match(stable, /an entry as main says it now/);
  assert.match(stable, /the first fix[\s\S]*the second fix|the second fix[\s\S]*the first fix/);
  assert.doesNotMatch(stable, /two fixes under one long heading/);
  // The merge request that makes the split passes its check: the file it deletes no longer covers the commit
  const check = (target) => execFileSync(process.execPath, ['scripts/release-notes.mjs', 'check'], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, CI_MERGE_REQUEST_TARGET_BRANCH_NAME: target, CI_MERGE_REQUEST_TITLE: 'docs: the editorial pass' } });
  assert.match(check('v90.1.0-beta.1'), /agree/);
  // Kept, the old file still covers it, and a new file naming its commit is refused
  write('zz-split', 'type: fix\nsummary: two fixes under one long heading\n', '\n- **One:** words. See [Retries](/retries/).\n');
  assert.throws(() => check('v90.1.0-beta.1'), (e) => /commit [0-9a-f]+ already has a change file/.test(e.stdout + e.stderr));
});

test('the check fetches the history a shallow checkout lacks, and says when it still cannot tell what is on the target branch', (t) => {
  // A repository with a releasing commit that merged without its change file, then 25 more commits on the target branch,
  // and a merge request adding the file that names it: a CI checkout 1 commit deep can't see that commit
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'shallow-check-'));
  t.after(() => fs.rmSync(work, { recursive: true, force: true }));
  const upstream = path.join(work, 'upstream');
  const env = { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.com', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.com' };
  const gitIn = (cwd) => (...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env });
  execFileSync('git', ['clone', '-q', '--shared', '--no-checkout', '--no-tags', checkout(), upstream]);
  const up = gitIn(upstream);
  up('checkout', '-q', '-b', 'main-here', execFileSync('git', ['rev-parse', 'HEAD'], { cwd: checkout(), encoding: 'utf8' }).trim());
  up('tag', 'v90.0.0');
  fs.appendFileSync(path.join(upstream, 'typescript/packages/sdk-core/src/zz-fixture.ts'), 'export {};\n');
  up('add', 'typescript/packages/sdk-core/src/zz-fixture.ts');
  up('commit', '-q', '-m', 'fix: a fix that merged without its change file');
  const fix = up('rev-parse', '--short=8', 'HEAD').trim();
  for (let i = 0; i < 25; i++) up('commit', '-q', '--allow-empty', '-m', `chore: filler ${i}`);
  up('checkout', '-q', '-b', 'the-mr');
  fs.writeFileSync(path.join(upstream, 'changes/zz-late.md'), `---\ntype: fix\ncommit: ${fix}\nsummary: a fix that merged without its change file\n---\n\n- **Late:** words. See [Retries](/retries/).\n`);
  up('add', 'changes/zz-late.md');
  up('commit', '-q', '-m', 'docs: the change file it lacked');
  const shallowClone = (name) => {
    const dir = path.join(work, name);
    execFileSync('git', ['clone', '-q', '--depth', '1', '--branch', 'the-mr', `file://${upstream}`, dir], { env });
    // This checkout's scripts and prepared model, as the job's image has them
    fs.cpSync(path.join(root, 'scripts'), path.join(dir, 'scripts'), { recursive: true });
    fs.cpSync(path.join(root, 'docs/kit/src'), path.join(dir, 'docs/kit/src'), { recursive: true });
  fs.cpSync(path.join(root, 'docs/kit/src'), path.join(dir, 'docs/kit/src'), { recursive: true });
    if (fs.existsSync(path.join(root, 'build/model'))) fs.cpSync(path.join(root, 'build/model'), path.join(dir, 'build/model'), { recursive: true });
    assert.equal(gitIn(dir)('rev-parse', '--is-shallow-repository').trim(), 'true');
    return dir;
  };
  const check = (dir) => {
    try {
      return { ok: true, out: execFileSync(process.execPath, ['scripts/release-notes.mjs', 'check'], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...env, CI: 'true', CI_MERGE_REQUEST_TARGET_BRANCH_NAME: 'main-here', CI_MERGE_REQUEST_TITLE: 'docs: the change file it lacked' } }) };
    } catch (e) {
      return { ok: false, out: `${e.stdout}${e.stderr}` };
    }
  };
  // It deepens to what it needs, the merge base and the target branch down to its last stable release, and the commit
  // is found; it never fetches the whole history (scripts/git-history.mjs)
  const fetched = shallowClone('fetched');
  const passed = check(fetched);
  assert.ok(passed.ok, passed.out);
  assert.equal(gitIn(fetched)('rev-parse', '--is-shallow-repository').trim(), 'true', 'it fetched the whole history, not just what it needs');
  const commits = Number(gitIn(fetched)('rev-list', '--count', '--all').trim());
  assert.ok(commits < 200, `${commits} commits fetched`);
  // With nothing to fetch from, it says it can't tell, not that the commit isn't on the target branch
  const stranded = shallowClone('stranded');
  gitIn(stranded)('remote', 'set-url', 'origin', path.join(work, 'nowhere'));
  const failed = check(stranded);
  assert.equal(failed.ok, false);
  assert.match(failed.out, /too shallow to tell/);
  assert.doesNotMatch(failed.out, /which is not on the target branch/);
});

test('each beta since the last stable release has only its own changes, newest first; a beta of a released version is left out', (t) => {
  // A clone with this checkout's scripts and tags of its own: a beta of 90.0.0, then 90.0.0 itself, then a change and
  // beta.1 of 90.1.0, a change and beta.2, and a change merged since
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'each-beta-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.com', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.com' } });
  execFileSync('git', ['clone', '-q', '--shared', '--no-checkout', '--no-tags', checkout(), dir]);
  git('checkout', '-q', '--detach', execFileSync('git', ['rev-parse', 'HEAD'], { cwd: checkout(), encoding: 'utf8' }).trim());
  fs.cpSync(path.join(root, 'scripts'), path.join(dir, 'scripts'), { recursive: true });
  fs.cpSync(path.join(root, 'docs/kit/src'), path.join(dir, 'docs/kit/src'), { recursive: true });
  if (fs.existsSync(path.join(root, 'build/model'))) fs.cpSync(path.join(root, 'build/model'), path.join(dir, 'build/model'), { recursive: true });
  const change = (name, summary) => {
    fs.writeFileSync(path.join(dir, `changes/${name}.md`), `---\ntype: feat\nsummary: ${summary}\n---\n`);
    git('add', `changes/${name}.md`);
    git('commit', '-q', '-m', `feat: ${summary}`);
  };
  change('zz-in-the-old-beta', 'a change in the beta of the released version');
  git('tag', 'v90.0.0-beta.1');
  git('tag', 'v90.0.0');
  change('zz-in-beta-1', 'a change beta one has');
  git('tag', 'v90.1.0-beta.1');
  change('zz-in-beta-2', 'a change beta two has');
  git('tag', 'v90.1.0-beta.2');
  change('zz-since-beta-2', 'a change merged since beta two');
  const run = (...args) => execFileSync(process.execPath, ['scripts/release-notes.mjs', ...args], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const sections = run('betas').split(/(?=^# )/m);
  assert.deepEqual(sections.map((s) => /^# \[([^\]]+)\]/.exec(s)?.[1]), ['90.1.0-beta.2', '90.1.0-beta.1'], 'newest first, and no beta of 90.0.0');
  const [two, one] = sections;
  assert.match(two, /\/compare\/v90\.1\.0-beta\.1\.\.\.v90\.1\.0-beta\.2\)/);
  assert.match(two, /a change beta two has/);
  assert.doesNotMatch(two, /a change beta one has|merged since beta two/);
  assert.match(one, /\/compare\/v90\.0\.0\.\.\.v90\.1\.0-beta\.1\)/);
  assert.match(one, /a change beta one has/);
  assert.doesNotMatch(one, /a change beta two has|in the beta of the released version/);
  assert.match(run('since-beta', '90.1.0-beta.2'), /a change merged since beta two/);
  // A single beta
  git('checkout', '-q', '--detach', 'v90.1.0-beta.1');
  const single = run('betas');
  assert.equal(single.match(/^# /gm).length, 1);
  assert.match(single, /^# \[90\.1\.0-beta\.1\]/);
  // No beta since the last stable release
  git('checkout', '-q', '--detach', 'v90.0.0');
  assert.equal(run('betas'), '');
});

// A commit the model:main job makes says only which app commit it was built from: the API's own changes say what it
// brought, and one that brought none to the public API is no line in the notes, the Changelog, the feeds or GitHub's
// release (all read these notes). Any other model commit is unchanged.
test("model:main's own commit is no line of the notes, whether or not the API changed", () => {
  const modelMain = { hash: 'a'.repeat(40), type: 'feat', scope: 'model', subject: 'regenerate the SDKs from app commit 1fc6e688e1a8', breaking: false, changesPackage: true };
  const other = { hash: 'b'.repeat(40), type: 'feat', scope: 'model', subject: 'the model gains a field the docs explain', breaking: false, changesPackage: true };
  // An empty range: no change file and no API change, so only these commits could make lines
  const r = collect({ from: 'HEAD', to: 'HEAD', extra: [modelMain, other], site: { pages: [] } });
  assert.deepEqual(r.api, []);
  assert.ok(!r.entries.some((e) => /regenerate the SDKs from app commit/.test(e.subject)), 'no model:main line');
  assert.ok(r.entries.some((e) => e.subject === other.subject), 'another model commit with no API change still says itself');
  const section = renderSection({ version: '9.9.9-beta.1', previousTag: 'v9.9.8', date: '2026-12-01', ...r });
  assert.doesNotMatch(section, /regenerate the SDKs/);
  const [release] = parseChangelog(section);
  const { siteBody } = changelogPage([release], []);
  assert.doesNotMatch(siteBody, /regenerate the SDKs/i);
  assert.doesNotMatch(atomFeed([release], [], { base: 'https://build.caitlyn.ai', betas: true }), /regenerate the SDKs/i);
});
