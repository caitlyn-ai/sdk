// The release notes: each SDK release's section of CHANGELOG.md, which the developer site's Changelog and its feed,
// the GitLab release and the GitHub release all show. semantic-release runs it as its notes generator
// (.releaserc.yml, generateNotesCmd), so nobody writes or edits notes at release time. A section has:
//
//   - one entry per change file (changes/<name>.md, CONTRIBUTING.md "Release notes") added since the previous release:
//     its summary, linked to the commit that added it, and its highlights, each linking the pages it is about;
//   - a line for each releasing commit (feat, fix, perf, revert, or `!`) that added no change file, as before;
//   - what changed in the public API, from the model at the previous release tag to the one being released
//     (scripts/model-diff.mjs), each operation and type linked to its reference page. The model:main job's
//     `feat(model)` commits are covered by these, so they get no line of their own unless the API did not change;
//   - BREAKING CHANGES, listing every breaking change file, as semantic-release lists breaking commits.
//
// A stable release can have files of its own, changes/releases/<version>/ (CONTRIBUTING.md "Release notes"): an
// overview its section opens with, and entries that each stand in for the change files they name (`replaces`), so the
// stable section reads as what changed since the last stable release rather than beta by beta. Only that release's
// notes read them; the betas' notes, the Unreleased entry and the change files themselves stay as they are.
//
// Commands:
//   node scripts/release-notes.mjs notes VERSION [LAST_TAG]   the section for VERSION, from LAST_TAG (default: the
//                                                              newest stable v* tag) to HEAD (semantic-release)
//   node scripts/release-notes.mjs check                      a merge request's change files and title agree, and
//                                                              read well (the changes:check job)
//   node scripts/release-notes.mjs dry-run VERSION FROM TO DIR
//                                                              the section VERSION would have had, from tag FROM to
//                                                              tag TO, with DIR's change files as if each had come
//                                                              with that range's releasing commit of its type
//   node scripts/release-notes.mjs betas                      every beta since the last stable release, newest first,
//                                                             each with only its own changes: the Changelog's In beta entries
//   node scripts/release-notes.mjs beta BETA_VERSION           that one beta's own changes, as betas gives it: its GitLab
//                                                             release's notes (scripts/gitlab-release.mjs) and its GitHub
//                                                             release's (.github/workflows/release-github.yml)
//   node scripts/release-notes.mjs since-beta [BETA_VERSION]  what main has since that beta's tag (or, with none, since
//                                                             the last stable release): the Changelog's Unreleased entry
//   node scripts/release-notes.mjs unreleased                 the Unreleased section a merge request's docs preview
//                                                              shows (scripts/docs-build.mjs), as Markdown
//
// The check and the preview read the merge request from GitLab's predefined variables: CI_MERGE_REQUEST_TITLE,
// CI_MERGE_REQUEST_DIFF_BASE_SHA and CI_MERGE_REQUEST_TARGET_BRANCH_NAME.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { isBreaking, modelChanges, widens } from './model-diff.mjs';
import { apiSections, errorLinks } from './docs-changelog.mjs';
import { lineProblems } from './docs-wording.mjs';
import { betaOnly, changedFiles, commitFiles, touched as packagesTouched } from './package-inputs.mjs';
import { gitHistory } from './git-history.mjs';

export const root = path.resolve(import.meta.dirname, '..');
export const CHANGES_DIR = 'changes';
/** A stable release's own files: changes/releases/<version>/overview.md and entries with `replaces`. */
export const RELEASES_DIR = `${CHANGES_DIR}/releases`;
const GITHUB = 'https://github.com/caitlyn-ai/sdk';
export const SITE = 'https://build.caitlyn.ai';
/** A releasing type's CHANGELOG.md heading, in the order a section lists them. */
export const TYPE_HEADINGS = { feat: 'Features', fix: 'Bug Fixes', perf: 'Performance Improvements', revert: 'Reverts' };
/** The headings of the API's changes, in order; the breaking ones are listed together, last. */
export const API_HEADINGS = { 'new-operations': 'New operations', changed: 'Changed operations and types', stability: 'Stability changes', breaking: 'Breaking API changes' };
// Entries about the developer docs or this repository's CI change nothing in the SDKs (scripts/docs-changelog.mjs
// leaves them off the page), so they need no change file
const HIDDEN_SCOPES = new Set(['docs', 'ci']);
const HEADER = /^(\w+)(?:\(([^)]*)\))?(!)?: (.*)$/;
const FIELDS = ['type', 'scope', 'breaking', 'summary', 'commit', 'entry', 'covers', 'replaces', 'unbreaks'];

const git = (args, { allowFail = false } = {}) => {
  try {
    return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 256 * 1024 * 1024 }).replace(/\n$/, '');
  } catch (e) {
    if (allowFail) return null;
    throw new Error(`git ${args.join(' ')}: ${e.stderr?.toString().trim() || e.message}`);
  }
};

// ------------------------------------------------------------------------------------------------ change files

/**
 * A change file: front matter (type, scope, breaking, summary, and commit for a file written after its change merged)
 * and a body that is a list of highlights, each `- **Lead:** what and why. See [Page](/page/).` Returns the parts, and
 * its problems as messages (none when it is fine).
 *
 * `entry: none` is a change with nothing for a developer to act on (groundwork for operations to come, or a fix that
 * only changes what makes a release): it covers its commit, so the commit makes no line of its own, and adds no entry.
 * `covers: A, B` names the operations and types whose generated lines under the API's changes this entry says already,
 * so the notes leave those lines out.
 *
 * `release: true` reads a stable release's own entry (changes/releases/<version>/<name>.md): it must name, in
 * `replaces: a, b`, the change files (without .md) it stands in for in that release's notes. A change file can't.
 * `unbreaks: a` names a breaking file it replaces that breaks nothing since the last stable release (a name only a
 * beta had), so the entry may say it without being breaking itself.
 */
export function parseChangeFile(text, file = 'a change file', { release = false } = {}) {
  const problems = [];
  const fm = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(text.replace(/\r\n/g, '\n'));
  if (!fm) return { file, problems: [`${file}: starts with no front matter between --- lines`] };
  const meta = {};
  for (const raw of fm[1].split('\n')) {
    const line = raw.replace(/\s+#.*$/, '').trim();
    if (!line || line.startsWith('#')) continue;
    const kv = /^([a-z]+):\s*(.*)$/.exec(line);
    if (!kv) problems.push(`${file}: the front matter line "${line}" is not "key: value"`);
    else if (!FIELDS.includes(kv[1])) problems.push(`${file}: the front matter has "${kv[1]}", which is none of ${FIELDS.join(', ')}`);
    else meta[kv[1]] = kv[2].replace(/^(["'])(.*)\1$/, '$2');
  }
  const type = meta.type;
  if (!TYPE_HEADINGS[type]) problems.push(`${file}: type is "${type ?? ''}"; give one of ${Object.keys(TYPE_HEADINGS).join(', ')}`);
  if (meta.breaking !== undefined && !['true', 'false'].includes(meta.breaking)) problems.push(`${file}: breaking is "${meta.breaking}"; give true or false`);
  const breaking = meta.breaking === 'true';
  const scope = meta.scope || null;
  const summary = (meta.summary ?? '').trim();
  const describes = meta.commit || null;
  if (meta.entry !== undefined && meta.entry !== 'none') problems.push(`${file}: entry is "${meta.entry}"; the only value is none, for a change with nothing to act on`);
  const silent = meta.entry === 'none';
  const covers = (meta.covers ?? '').split(',').map((n) => n.trim()).filter(Boolean);
  for (const n of covers) if (!/^[A-Z][A-Za-z0-9]*$/.test(n)) problems.push(`${file}: covers names "${n}"; give operation or type names, as the model has them, separated by commas`);
  if (describes && !/^[0-9a-f]{7,40}$/.test(describes)) problems.push(`${file}: commit is "${describes}"; give the hash of the commit it describes`);
  const replaces = (meta.replaces ?? '').split(',').map((n) => n.trim()).filter(Boolean);
  for (const n of replaces) if (!/^[a-z0-9][a-z0-9-]*$/.test(n)) problems.push(`${file}: replaces names "${n}"; give change files' names without .md (changes/<name>.md), separated by commas`);
  if (release && !replaces.length) problems.push(`${file}: names no change file in replaces; a release's own entry stands in for the change files it names`);
  if (release && describes) problems.push(`${file}: has commit, which a release's own entry can't: it takes the commit of the first change file it replaces`);
  if (!release && replaces.length) problems.push(`${file}: has replaces, which only a stable release's own entry has (changes/releases/<version>/)`);
  const unbreaks = (meta.unbreaks ?? '').split(',').map((n) => n.trim()).filter(Boolean);
  for (const n of unbreaks) if (!replaces.includes(n)) problems.push(`${file}: unbreaks names ${n}, which it doesn't replace; name only files in its replaces`);
  if (!release && unbreaks.length) problems.push(`${file}: has unbreaks, which only a stable release's own entry has (changes/releases/<version>/)`);
  if (!summary) problems.push(`${file}: has no summary, the entry's first line`);
  else if (/\.$/.test(summary)) problems.push(`${file}: the summary ends with a full stop; it is a line, not a sentence`);

  const highlights = [];
  let current = null;
  for (const line of fm[2].split('\n')) {
    const item = /^[-*] (.*)$/.exec(line);
    if (item) highlights.push((current = item[1].trim()));
    else if (!line.trim()) current = null;
    else if (current !== null && /^\s+\S/.test(line)) highlights[highlights.length - 1] = `${highlights.at(-1)} ${line.trim()}`;
    else problems.push(`${file}: "${line.trim().slice(0, 60)}" is outside the list; the body is a list of highlights`);
  }
  for (const h of highlights) {
    const short = h.slice(0, 60);
    if (!/^\*\*[^*]+:\*\* \S/.test(h)) problems.push(`${file}: the highlight "${short}" does not start with a bold lead, "**Lead:** "`);
    if (!docLinks(h).length) problems.push(`${file}: the highlight "${short}" links no page of the developer docs; end it with "See [Page](/page/)."`);
    problems.push(...linkProblems(h, file));
  }
  if (breaking && !highlights.length) problems.push(`${file}: is breaking, so it needs a highlight saying what to change`);
  if (silent && breaking) problems.push(`${file}: is breaking, so it can't be entry: none: a breaking change always says what to change`);
  if (silent && highlights.length) problems.push(`${file}: is entry: none, so its highlights would never show; drop them or the field`);
  if (!silent && !highlights.length && !breaking) problems.push(`${file}: has no highlights, so its entry would be a heading with nothing under it; add what changed for a developer, or mark it entry: none`);
  for (const [what, text2] of [['summary', summary], ['scope', scope ?? ''], ...highlights.map((h) => ['highlight', h])]) {
    for (const p of lineProblems(text2)) problems.push(`${file}: the ${what} ${p}`);
  }
  return { file, type, scope, breaking, summary, highlights, describes, silent, covers, replaces, unbreaks, problems };
}

/** The links in a line that go neither to a page of the developer docs nor to the public repository. */
function linkProblems(md, file) {
  const problems = [];
  for (const href of [...md.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1])) {
    if (!href.startsWith('/') && !href.startsWith(`${SITE}/`) && !href.startsWith(`${GITHUB}/`)) problems.push(`${file}: the link ${href} is neither a page of the developer docs nor the public repository`);
    else if (href.startsWith('/') && !/\/(#[\w-]+)?$/.test(href)) problems.push(`${file}: the link ${href} names no page (page links end in /)`);
  }
  return problems;
}

/**
 * A stable release's own files (changes/releases/<version>/), as [{ file, text }]: overview.md, one paragraph its
 * section opens with (the few changes that matter most, for someone upgrading), and entries in the change-file format
 * that each stand in for the change files they name in `replaces`. Returns { overview, entries, problems }.
 */
export function parseRelease(files) {
  const problems = [];
  let overview = null;
  const entries = [];
  for (const { file, text } of files) {
    if (path.basename(file) === 'overview.md') {
      const body = text.replace(/\r\n/g, '\n').trim();
      if (!body) problems.push(`${file}: is empty; say the release's few headline changes in a paragraph, or delete it`);
      else if (/^---\n/.test(body)) problems.push(`${file}: has front matter; the overview is a paragraph alone`);
      else if (/\n\s*\n/.test(body) || /^\s*(?:[-*#>]|\d+\.)\s/m.test(body)) problems.push(`${file}: is more than one paragraph (a blank line, a list, a heading or a quote); the overview is one paragraph, and the entries say the rest`);
      else {
        overview = body.split('\n').map((l) => l.trim()).join(' ');
        if (!docLinks(overview).length) problems.push(`${file}: links no page of the developer docs; link the guide or page for each headline change`);
        problems.push(...linkProblems(overview, file), ...lineProblems(overview).map((p) => `${file}: the overview ${p}`));
      }
    } else entries.push(parseChangeFile(text, file, { release: true }));
  }
  return { overview, entries, problems: [...problems, ...entries.flatMap((e) => e.problems)] };
}

/**
 * A stable release's own files at `ref` (or, with `ref` null, in the working tree), parsed (parseRelease); null when
 * it has none.
 */
export function readRelease(version, ref = 'HEAD') {
  const dir = `${RELEASES_DIR}/${version}`;
  // Each name with whether it is a file (a blob), so a folder or a file not ending .md is refused, not skipped
  const names = ref
    ? (git(['ls-tree', `${ref}:${dir}`], { allowFail: true }) ?? '').split('\n').filter(Boolean).map((l) => ({ name: l.split('\t')[1], file: l.split(/\s+/)[1] === 'blob' }))
    : [...new Map(gitWorkFiles(dir).map((f) => f.slice(dir.length + 1).split('/')).map((p) => [p[0], { name: p[0], file: p.length === 1 }])).values()];
  const read = names.filter((n) => n.file && n.name.endsWith('.md'));
  const stray = names.filter((n) => !read.includes(n)).map((n) => `${dir}/${n.name}${n.file ? '' : '/'}: is read by nothing; a release's own files are overview.md and <name>.md entries, at the top of ${dir}/`);
  if (!read.length && !stray.length) return null;
  const files = read.map((n) => n.name).sort().map((n) => ({ file: `${dir}/${n}`, text: ref ? show(ref, `${dir}/${n}`) : readWork(`${dir}/${n}`) }));
  const release = files.length ? parseRelease(files) : { overview: null, entries: [], problems: [] };
  return { ...release, problems: [...release.problems, ...stray] };
}

/** The developer-docs links in a line, site-relative ("/streaming/", "/sdk/#groups"). */
export const docLinks = (md) =>
  [...md.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]).filter((h) => h.startsWith('/') || h.startsWith(`${SITE}/`)).map((h) => h.replace(SITE, ''));

/** A conventional commit's header (and a BREAKING CHANGE footer), as semantic-release reads it; null when it is not one. */
export function parseCommit({ hash = null, subject, body = '' }) {
  const m = HEADER.exec(subject.trim().replace(/^(?:\[?(?:Draft|WIP)\]?:?\s*|\(Draft\)\s*)/i, ''));
  if (!m) return null;
  return { hash, type: m[1], scope: m[2] || null, breaking: !!m[3] || /^BREAKING[ -]CHANGE: /m.test(body), subject: m[4] };
}
/** Whether a commit makes a release (and so takes a line of the notes). */
export const releases = (c) => !!c && (!!TYPE_HEADINGS[c.type] || c.breaking);

// ------------------------------------------------------------------------------------------------ git reads

/** The newest stable release tag (vX.Y.Z, never a beta's) reachable from `ref`, or null before the first release. */
export const lastTag = (ref = 'HEAD') => git(['describe', '--tags', '--abbrev=0', '--match', 'v[0-9]*.[0-9]*.[0-9]*', '--exclude', 'v*-*', ref], { allowFail: true });
const resolves = (ref) => !!ref && git(['rev-parse', '--verify', '--quiet', `${ref}^{commit}`], { allowFail: true }) !== null;
/** Whether a path is a change file: changes/<name>.md, the README excepted. */
const isChangeFile = (f) => new RegExp(`^${CHANGES_DIR}/[^/]+\\.md$`).test(f) && f !== `${CHANGES_DIR}/README.md`;
/** The change files in `ref`'s tree: changes/*.md, its README excepted. */
const changeFilesAt = (ref) =>
  ref ? (git(['ls-tree', '--name-only', `${ref}:${CHANGES_DIR}`], { allowFail: true }) ?? '').split('\n').filter((f) => f.endsWith('.md') && f !== 'README.md').map((f) => `${CHANGES_DIR}/${f}`) : [];
const show = (ref, file) => git(['show', `${ref}:${file}`], { allowFail: true });
const modelAt = (ref) => {
  const text = ref ? show(ref, 'model/model.json') : null;
  return text ? JSON.parse(text) : null;
};
/**
 * The API's changes from one model to another, as the notes list them: scripts/model-diff.mjs's, less the changes to
 * mixins (a structure's shared members, such as IngestionBatchBody), which no SDK names and no page documents; each
 * change shows on the structures that use the mixin.
 */
export function apiChanges(before, after) {
  const mixins = new Set([before, after].flatMap((m) => Object.entries(m?.shapes ?? {}).filter(([, s]) => s.traits?.['smithy.api#mixin']).map(([id]) => id.split('#')[1])));
  return modelChanges(before, after)
    .filter((c) => !(c.shape && mixins.has(c.shape)))
    .map((c) => (widens(c, before, after) ? { ...c, widens: true } : c));
}
/** The commit that added `file` between `from` and `to` (a squash commit, as merge requests are squashed). */
const addedBy = (from, to, file) => git(['log', '--diff-filter=A', '--format=%H', from ? `${from}..${to}` : to, '--', file], { allowFail: true })?.split('\n').filter(Boolean).at(-1) ?? null;
/** The full hash of a commit, or null when there is none. */
const resolveCommit = (ref) => git(['rev-parse', '--verify', '--quiet', `${ref}^{commit}`], { allowFail: true });

/** A commit's subject and body. */
function commitMessage(hash) {
  const [subject, body = ''] = git(['show', '-s', '--format=%s%x1f%b', hash]).split('\x1f');
  return { subject, body };
}

/** Every commit from `from` (exclusive) to `to`, oldest first, as { hash, subject, body }. */
function commitsIn(from, to) {
  const out = git(['log', '--reverse', '--no-merges', '--format=%H%x1f%s%x1f%b%x1e', from ? `${from}..${to}` : to]);
  return out
    .split('\x1e')
    .map((r) => r.replace(/^\n/, ''))
    .filter(Boolean)
    .map((r) => {
      const [hash, subject, body] = r.split('\x1f');
      return { hash, subject, body: body ?? '' };
    });
}
const utcDate = (iso) => new Date(iso).toISOString().slice(0, 10);
// The working tree's change files and model: in CI the commit being built; locally, what you have not committed yet too
const workFiles = () => (fs.existsSync(path.join(root, CHANGES_DIR)) ? fs.readdirSync(path.join(root, CHANGES_DIR)).filter((f) => f.endsWith('.md') && f !== 'README.md').map((f) => `${CHANGES_DIR}/${f}`).sort() : []);
const readWork = (file) => fs.readFileSync(path.join(root, file), 'utf8');
/**
 * The files under `dir` in the working tree that git would commit (tracked or not ignored), as paths from the root:
 * a file git ignores, such as .DS_Store or an editor's swap file, is no file of the repository's.
 */
const gitWorkFiles = (dir) => (git(['ls-files', '--cached', '--others', '--exclude-standard', '--', dir], { allowFail: true }) ?? '').split('\n').filter((f) => f && fs.existsSync(path.join(root, f))).sort();
const workModel = () => JSON.parse(readWork('model/model.json'));

// ------------------------------------------------------------------------------------------------ the site's pages

/**
 * The pages the API's changes link to, as the docs build makes them from the model: every reference page
 * (scripts/docs-reference.mjs referencePages) and the Errors page. The docs build passes its own list instead.
 */
export async function sitePages() {
  if (!fs.existsSync(path.join(root, 'build/model/model.json'))) execFileSync(process.execPath, [path.join(root, 'scripts/prepare-model.mjs')], { cwd: root, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, SDK_CHANNEL: 'beta' } });
  const { loadModel } = await import('./docs-model.mjs');
  const { referencePages } = await import('./docs-reference.mjs');
  const ast = loadModel();
  // The SDK reference's pages are at /sdk/: the generator still writes /reference/, which the docs build moves
  const pages = referencePages(ast).pages.map((p) => ({ ...p, slug: p.slug.replace(/^reference\//, 'sdk/'), kind: p.group === 'errors' ? 'errors' : p.group === 'types' ? 'types' : 'reference' }));
  if (fs.existsSync(path.join(root, 'docs/errors.md'))) pages.push({ slug: 'errors', title: 'Errors', kind: 'pages' });
  return { pages, ...errorLinks(ast) };
}

// ------------------------------------------------------------------------------------------------ a release

/**
 * The API's changes as the notes list them: { key, heading, items: [{ md, subject }] } in API_HEADINGS order. The
 * breaking changes (scripts/model-diff.mjs isBreaking) are listed together under their own heading, so a reader
 * sees them first; the rest under new operations, changed operations and types, and stability changes. Links are
 * site-relative.
 */
export function apiGroups(changes, { pages, errorCodes = {}, codeOperations = {} }) {
  const groups = [];
  const subjectOf = (md) => md.replace(/^- /, '').split(/: | \((?:preview|experimental)\)/)[0];
  const rest = apiSections({ changes: changes.filter((c) => !isBreaking(c)) }, pages, { errorCodes, codeOperations }).sections;
  for (const s of rest) groups.push({ key: s.slug, heading: API_HEADINGS[s.slug] ?? s.title, items: s.items.map((md) => ({ md: md.replace(/^- /, ''), subject: subjectOf(md) })) });
  const breaking = apiSections({ changes: changes.filter(isBreaking) }, pages, { errorCodes, codeOperations }).sections;
  // A removed operation's line is its name alone in apiSections; here it sits among other changes, so it says so
  const items = breaking.flatMap((s) => s.items.map((md) => ({ md: `${md.replace(/^- /, '')}${s.slug === 'removed' ? ': removed.' : ''}`, subject: subjectOf(md) })));
  if (items.length) groups.push({ key: 'breaking', heading: API_HEADINGS.breaking, items });
  return groups.sort((a, b) => Object.keys(API_HEADINGS).indexOf(a.key) - Object.keys(API_HEADINGS).indexOf(b.key));
}

/**
 * What a release's notes say: { entries, api } from the change files and the commits from `from` to `to`, and the
 * model's changes between them. `files` replaces the change files (a dry run's); `extra` adds commits not yet made
 * (a merge request's title, which becomes its squash commit).
 *
 * `wording` reads the change files' text at another ref than `to` (eachBeta's: main's, so a correction there reaches a
 * beta's entry without its tag moving). A file that ref no longer has is left out, and that ref's files that describe
 * one of the range's commits (`commit:`) are added, as an edit there splits or replaces a file.
 */
/**
 * The history from `from` to `to` (tags or commits), which a release's notes are read from. A CI checkout is 20 commits
 * deep, so a range such as v0.9.0..v0.10.0 may not be in it: then `from` and `to` are fetched by name and `to`'s
 * history deepened back to `from` (scripts/git-history.mjs), no further. Throws when it can't: notes read from part
 * of a range would leave out changes and commit links, which is guessing.
 */
export function rangeHistory(from, to) {
  if (!from || git(['rev-parse', '--is-shallow-repository'], { allowFail: true }) !== 'true') return;
  const h = gitHistory({ cwd: root });
  const isTag = (r) => /^v\d/.test(r);
  const tags = [from, to].filter((r) => isTag(r) && !resolves(r));
  if (tags.length) h.tagTips(tags);
  if (git(['merge-base', '--is-ancestor', from, to], { allowFail: true }) !== null) return;
  if (h.connect(from, to) !== true) throw new Error(`release-notes: can't tell what changed from ${from} to ${to}: this checkout's history is shallow, and deepening it to ${from} failed`);
}

export function collect({ from, to = 'HEAD', files = null, extra = [], modelFrom = from, modelTo = to, site, wording = null, release = null }) {
  rangeHistory(from, to);
  // A release is the commits that changed a package (scripts/release-analyzer.mjs): one that changed none makes no
  // line, whatever its type. `extra` are commits not yet made (a merge request's title), which say for themselves.
  const commits = [...commitsIn(from, to).map((c) => ({ ...parseCommit(c), changesPackage: !betaOnly(c.body) && packagesTouched(commitFiles(c.hash)).length > 0 })), ...extra].filter((c) => releases(c) && c.changesPackage !== false);
  // A file that names the commit it describes (one written after its change merged) stands for that commit
  const own = changeFilesAt(to).filter((f) => !changeFilesAt(from).includes(f));
  const inRange = wording
    ? [
        ...own.filter((f) => show(wording, f) !== null).map((f) => ({ ...parseChangeFile(show(wording, f), f), commit: addedBy(from, to, f) })),
        ...changeFilesAt(wording).filter((f) => !own.includes(f)).map((f) => parseChangeFile(show(wording, f), f)).filter((f) => f.describes),
      ]
    : own.map((f) => ({ ...parseChangeFile(show(to, f), f), commit: addedBy(from, to, f) }));
  const changeFiles = (files ?? inRange).map((f) =>
    f.describes ? { ...f, commit: resolveCommit(f.describes) ?? f.describes } : f,
  ).filter((f) => !f.describes || commits.some((c) => c.hash === f.commit)); // one for an earlier release's commit is that release's
  // A dry run's files have no commit of their own: each stands for a releasing commit of its type in the range
  if (files) {
    const free = [...commits];
    for (const f of changeFiles.filter((c) => !c.describes)) {
      const i = free.findIndex((c) => c.type === f.type);
      if (i >= 0) f.commit = free.splice(i, 1)[0].hash;
    }
  }
  const covered = new Set(changeFiles.map((f) => f.commit).filter(Boolean));
  // A stable release's own entries (changes/releases/<version>/) stand in for the change files they name: those files
  // make no entry, and their commits still make no line. Each takes the commit of the first file it names.
  const { files: shown, problems } = release ? withRelease(changeFiles, release) : { files: changeFiles, problems: [] };
  // modelTo null is the working tree's model (the preview's: the merge request's own snapshot)
  const api = apiChanges(modelAt(modelFrom), modelTo === null ? workModel() : modelAt(modelTo));
  // An entry marked entry: none covers its commit and says nothing; one that covers operations or types takes the place
  // of the API's generated lines that name only those
  const coveredNames = new Set(shown.flatMap((f) => f.covers ?? []));
  const entries = [
    ...shown.filter((f) => !f.silent).map((f) => ({ type: f.type, scope: f.scope, breaking: f.breaking, subject: f.summary, highlights: f.highlights, commit: f.commit, file: f.file, problems: f.problems })),
    // The model:main job's commits are what the API's changes list, unless the API did not change
    // The model:main job's own commits never: the API's changes say what one brought, and one that brought none to the
    // public API ("regenerate the SDKs from app commit …") means nothing to a reader
    ...commits.filter((c) => !covered.has(c.hash) && !MODEL_MAIN.test(c.subject) && !(c.scope === 'model' && api.length)).map((c) => ({ type: TYPE_HEADINGS[c.type] ? c.type : 'feat', scope: c.scope, breaking: c.breaking, subject: c.subject, highlights: [], commit: c.hash, file: null, problems: [] })),
  ];
  return { entries, api, apiGroups: withoutCovered(apiGroups(api, site), coveredNames), overview: release?.overview ?? null, problems };
}

/** A name for a change file, as `replaces` gives it: changes/list-pages.md is list-pages. */
const changeName = (file) => path.basename(file, '.md');

/**
 * The change files a stable release's notes show, with its own entries (`release`, readRelease) in place of the
 * files they name, in name order with the rest, so an entry's file name places it. Returns { files, problems }: a
 * name that is no change file of the release is a problem, as is a release's own file that reads badly, and a
 * breaking file that only entries that break nothing replace (unless one of them says it `unbreaks` it), which would
 * leave a break out of BREAKING CHANGES. An entry takes on the `covers` of the files it replaces, so the API's lines
 * they left out stay out.
 */
export function withRelease(changeFiles, release) {
  const byName = new Map(changeFiles.map((f) => [changeName(f.file), f]));
  const problems = [...release.problems];
  for (const e of release.entries) for (const n of e.replaces) if (!byName.has(n)) problems.push(`${e.file}: replaces ${n}, which is no change file of this release (changes/${n}.md, added since the last stable release)`);
  for (const [name, f] of byName) {
    const by = release.entries.filter((e) => e.replaces.includes(name));
    if (f.breaking && by.length && !by.some((e) => e.breaking && !e.silent) && !by.some((e) => e.unbreaks?.includes(name))) {
      problems.push(`${by.map((e) => e.file).join(', ')}: replace${by.length === 1 ? 's' : ''} ${name}, which is breaking, but none is: make one breaking and say what to change, or, when it breaks nothing since the last stable release, say so with unbreaks: ${name}`);
    }
  }
  const replaced = new Set(release.entries.flatMap((e) => e.replaces));
  const own = release.entries.map((e) => {
    const from = e.replaces.map((n) => byName.get(n)).filter(Boolean);
    return { ...e, covers: [...new Set([...(e.covers ?? []), ...from.flatMap((f) => f.covers ?? [])])], commit: from[0]?.commit ?? null };
  });
  const files = [...changeFiles.filter((f) => !replaced.has(changeName(f.file))), ...own].sort((a, b) => changeName(a.file).localeCompare(changeName(b.file)));
  return { files, problems };
}

/**
 * The API's generated lines less those an entry already says (`covers`): a line whose subject names only covered
 * operations and types. A group left with no line goes too.
 */
export function withoutCovered(groups, names) {
  if (!names.size) return groups;
  const covered = (subject) => {
    const named = [...subject.matchAll(/`([A-Za-z][A-Za-z0-9]*)`/g)].map((m) => m[1]);
    return named.length > 0 && named.every((n) => names.has(n));
  };
  return groups.map((g) => ({ ...g, items: g.items.filter((i) => !covered(i.subject)) })).filter((g) => g.items.length);
}

/** The subject of a commit the model:main job makes (scripts/model-main-publish.sh) */
export const MODEL_MAIN = /^regenerate the SDKs from app commit [0-9a-f]+$/;
const absolute = (md) => md.replace(/\]\((\/[^)\s]*)\)/g, `](${SITE}$1)`);
const isPatch = (version) => /^\d+\.\d+\.[1-9]\d*$/.test(version);

/** A release's section of CHANGELOG.md, as semantic-release's notes generator wrote one, with every link absolute. */
export function renderSection({ version, previousTag, date, entries, apiGroups: groups = [], overview = null }) {
  const tag = /^\d/.test(version) ? `v${version}` : null;
  const title = tag && previousTag ? `[${version}](${GITHUB}/compare/${previousTag}...${tag})` : version;
  const out = [`${isPatch(version) ? '##' : '#'} ${title} (${date})`, '', ''];
  // A stable release's overview (changes/releases/<version>/overview.md) opens it: one paragraph, before any heading
  if (overview) out.push(absolute(overview), '', '');
  const line = (e, withCommit = true) => `* ${e.scope ? `**${e.scope}:** ` : ''}${e.subject}${withCommit && e.commit ? ` ([${e.commit.slice(0, 7)}](${GITHUB}/commit/${e.commit}))` : ''}`;
  for (const [type, heading] of Object.entries(TYPE_HEADINGS)) {
    const these = entries.filter((e) => e.type === type);
    if (!these.length) continue;
    out.push(`### ${heading}`, '');
    for (const e of these) out.push(line(e), ...e.highlights.map((h) => `  * ${absolute(h)}`));
    out.push('', '');
  }
  for (const g of groups) out.push(`### ${g.heading}`, '', ...g.items.map((i) => `* ${absolute(i.md)}`), '', '');
  const breaking = entries.filter((e) => e.breaking);
  if (breaking.length) out.push('### BREAKING CHANGES', '', ...breaking.map((e) => line(e, false)), '', '');
  return `${out.join('\n').replace(/\n+$/, '')}\n`;
}

/**
 * The beta tags since the last stable release, newest first (`v0.12.0-beta.2`, `v0.12.0-beta.1`): those `to` has and the
 * last stable tag doesn't. A beta of a version already released stable is left out: that release's notes cover it.
 */
export function betaTagsSince(to = 'HEAD') {
  const stable = lastTag(to);
  const args = ['tag', '--list', 'v[0-9]*-*', '--merged', to, '--sort=-v:refname', ...(stable ? ['--no-merged', stable] : [])];
  return (git(args, { allowFail: true }) ?? '').split('\n').filter(Boolean);
}

/**
 * Every beta since the last stable release, newest first, each as its own section with only its own changes: from the
 * tag before it (the previous beta, or for the first beta the last stable release) to its own tag, dated by its tag's
 * commit. The Changelog shows each as an "In beta" entry on its Beta side, and the beta feed has each.
 */
export function eachBeta({ site, to = 'HEAD' } = {}) {
  const tags = betaTagsSince(to);
  const stable = lastTag(to);
  return tags.map((tag, i) => {
    const from = tags[i + 1] ?? stable;
    // The wording is main's, so a correction there reaches the beta's entry (collect `wording`); which changes it has
    // is still its tag's
    const r = collect({ from, to: tag, site, wording: 'HEAD' });
    return renderSection({ version: tag.slice(1), previousTag: from, date: utcDate(git(['log', '-1', '--format=%cI', tag])), ...r });
  });
}

/**
 * One beta's own notes (`version`, such as 0.12.0-beta.2): its changes from the tag before it, the previous beta of the
 * same version or, for the first, the stable release before it, to its own tag, dated by its tag's commit. The same
 * section eachBeta gives it while it is a beta since the last stable release, and still once its version has shipped
 * stable (eachBeta then leaves it out), so its GitLab and GitHub releases can be made or remade at any time. Throws for
 * a version with no beta tag here.
 *
 * A CI checkout is 20 commits deep, and the tag before a beta may not be in it: with none to count from, the section
 * would have no compare link and every change in the shallow history. So a shallow checkout fetches that tag by name
 * and deepens the beta's history until it reaches it (scripts/git-history.mjs), and when it can't, refuses rather than
 * guess.
 */
export function betaNotes(version, { site } = {}) {
  const tag = `v${version}`;
  const h = gitHistory({ cwd: root });
  if (!resolves(tag) && h.shallow()) h.tagTips([tag]);
  if (!/^v\d+\.\d+\.\d+-/.test(tag) || !resolves(tag)) throw new Error(`release-notes: there is no beta tag ${tag} here`);
  const base = version.split('-')[0];
  const betaNumber = (t) => Number(/-beta\.(\d+)$/.exec(t)?.[1] ?? NaN);
  let from;
  if (h.shallow()) {
    const cant = `release-notes: this checkout's history is shallow, and deepening it to the tag before ${tag} failed, so the release before it can't be told`;
    const remote = h.remoteTags();
    if (!remote) throw new Error(cant);
    const prev = [...remote.keys()].filter((t) => t.startsWith(`v${base}-beta.`) && betaNumber(t) < betaNumber(tag)).sort((a, b) => betaNumber(b) - betaNumber(a))[0];
    if (prev) {
      if (h.connect(prev, tag) !== true) throw new Error(cant);
      from = prev;
    } else {
      from = h.lastStable(tag);
      if (!from) throw new Error(cant);
    }
  } else {
    const earlier = (git(['tag', '--list', `v${base}-*`, '--merged', tag, '--sort=-v:refname'], { allowFail: true }) ?? '').split('\n').filter((t) => t && t !== tag);
    from = earlier[0] ?? lastTag(tag);
  }
  const r = collect({ from, to: tag, site, wording: 'HEAD' });
  return renderSection({ version, previousTag: from, date: utcDate(git(['log', '-1', '--format=%cI', tag])), ...r });
}

/**
 * What main has that no release or beta has yet: every change from the newest beta's tag (`betaVersion`), or, with no
 * beta since the last stable release, from that release's tag, to `to`. The Changelog shows it as the "Unreleased"
 * entry on its Beta side, above the "In beta" entries, whose notes (eachBeta) stop at the newest beta's tag. Returns
 * { markdown, from } (`from` the tag it counts from), or null when nothing that makes a release has merged since.
 */
export function sinceBeta(betaVersion, { site, to = 'HEAD', date = utcDate(Date.now()) } = {}) {
  const betaTag = betaVersion ? `v${betaVersion}` : null;
  const from = betaTag && resolves(betaTag) ? betaTag : lastTag(to);
  if (!from) return null;
  const r = collect({ from, to, site });
  if (!r.entries.length && !r.apiGroups.length) return null;
  return { markdown: renderSection({ version: 'Unreleased', date, ...r }), from };
}

// ------------------------------------------------------------------------------------------------ merge requests

/** The merge request this pipeline runs for, from GitLab's predefined variables (or the given values). */
/**
 * The history the check needs, and no more (scripts/git-history.mjs): where the merge request branched from the target
 * branch, and the target branch's history down to its last stable release, so a commit a change file names, which
 * must be on the target branch and unreleased, is in it. A CI checkout is 20 commits deep (the project's setting,
 * whatever GIT_DEPTH a job asks for), and need not have the target branch at all; each need is fetched by name, in
 * steps, and never the whole history. Returns { unknown }: true when a need couldn't be met, and the check can't tell
 * what is on the target branch.
 */
export function targetHistory(env = process.env) {
  const target = env.CI_MERGE_REQUEST_TARGET_BRANCH_NAME || 'main';
  const h = gitHistory({ cwd: root });
  if (!h.shallow()) {
    if (env.CI && !resolves(`origin/${target}`)) git(['fetch', '--quiet', '--no-tags', 'origin', `+refs/heads/${target}:refs/remotes/origin/${target}`], { allowFail: true });
    return { unknown: false };
  }
  // What is here may already be enough: the target as a local ref (a test's tag, a branch this clone has), its merge
  // base with HEAD, and a stable release in its history. Only what is missing is fetched.
  const here = [`origin/${target}`, target, env.CI_MERGE_REQUEST_DIFF_BASE_SHA].find(resolves);
  if (here && git(['merge-base', here, 'HEAD'], { allowFail: true }) && lastTag(here)) return { unknown: false };
  const base = h.mergeBase(target);
  const stable = base && h.lastStable(`refs/remotes/origin/${target}`);
  return { unknown: !base || !stable };
}

function mergeRequest(env = process.env) {
  const target = env.CI_MERGE_REQUEST_TARGET_BRANCH_NAME || 'main';
  const main = [`origin/${target}`, target, env.CI_MERGE_REQUEST_DIFF_BASE_SHA].find(resolves) ?? 'HEAD';
  const base = git(['merge-base', main, 'HEAD'], { allowFail: true }) ?? main;
  return { title: env.CI_MERGE_REQUEST_TITLE ?? '', main, base };
}

/**
 * The Unreleased section: what the next release's notes would say if it were cut once this merge request merged.
 * The change files and releasing commits merged to main since the newest beta (or, with no beta since the last stable
 * release, since that release), as the live site's Unreleased entry counts (sinceBeta), up to where this merge request
 * branched (so the entries match the tree the site is built from), this merge request's change files,
 * its title as the squash commit it becomes (when it adds no change file), and the model's changes since the last
 * release or beta. The betas' own changes are their In beta entries (eachBeta), below it. Returns { markdown, from,
 * thisMr: { subjects } }: the tag it counts from, and the subjects of the entries and API lines this merge request
 * adds, which the preview marks.
 */
export function unreleased({ site, env = process.env, date = utcDate(Date.now()) } = {}) {
  const mr = mergeRequest(env);
  // Main as this merge request branched from it, not main's tip: the site is built from this branch's tree, so an
  // entry merged to main since would link pages this tree lacks. Merging main in brings the preview up to date.
  const from = betaTagsSince(mr.base)[0] ?? lastTag(mr.base) ?? lastTag('HEAD');
  const onMain = collect({ from, to: mr.base, modelTo: null, site });
  const pending = new Set([...changeFilesAt(from), ...changeFilesAt(mr.base)]);
  // A file naming its commit (one written after that change merged) takes the place of the commit's own line
  const own = workFiles().filter((f) => !pending.has(f)).map((f) => {
    const parsed = parseChangeFile(readWork(f), f);
    return { ...parsed, commit: parsed.describes ? resolveCommit(parsed.describes) : null };
  });
  const replaced = new Set(own.map((f) => f.commit).filter(Boolean));
  onMain.entries = onMain.entries.filter((e) => e.file || !replaced.has(e.commit));
  const title = parseCommit({ subject: mr.title });
  const changesPackage = packagesTouched(changedFiles(mr.base)).length > 0;
  const titleEntry = !own.some((f) => !f.describes) && releases(title) && changesPackage && !HIDDEN_SCOPES.has(title.scope) ? [{ type: TYPE_HEADINGS[title.type] ? title.type : 'feat', scope: title.scope, breaking: title.breaking, subject: title.subject, highlights: [], commit: null }] : [];
  const mine = [...own.map((f) => ({ type: f.type, scope: f.scope, breaking: f.breaking, subject: f.summary, highlights: f.highlights, commit: f.commit })), ...titleEntry];
  // The model's changes this merge request makes: from where it branched to its own tree
  const ownApi = apiGroups(apiChanges(modelAt(mr.base), workModel()), site).flatMap((g) => g.items.map((i) => i.subject));
  const markdown = renderSection({ version: 'Unreleased', date, entries: [...onMain.entries, ...mine], apiGroups: onMain.apiGroups });
  // As CHANGELOG.md writes them, links absolute, so they match the parsed section's subjects
  return { markdown, from, thisMr: { subjects: [...mine.map((e) => e.subject), ...ownApi].map(absolute) } };
}

/**
 * Whether a merge request's title, the change files it adds and the model's breaking changes agree: a releasing
 * title comes with a change file of its type, a `!` with a breaking file and the other way round, and a model change
 * that breaks callers is marked breaking. `added` are parsed change files; `breakingApi` the model's breaking changes.
 */
export function agreementProblems({ title: raw, added = [], breakingApi = [], packages = null }) {
  const problems = [];
  const title = parseCommit({ subject: raw });
  // A release happens if and only if a package input changes (scripts/package-inputs.mjs): the title must say which.
  // `packages` is [{ name, files }], the packages the merge request changes; null skips this (a caller that can't tell).
  if (packages && title) {
    if (releases(title) && !packages.length) problems.push(`the title "${raw}" makes a release, but this merge request changes no package (scripts/package-inputs.mjs): use a type that makes none, such as docs, ci, chore, test, build or refactor`);
    if (!releases(title) && packages.length) {
      const what = packages.map((p) => `${p.name} (${p.files.slice(0, 3).join(', ')}${p.files.length > 3 ? ', …' : ''})`);
      problems.push(`this merge request changes what packages ship, ${what.join('; ')}, so it makes a release: use fix, feat or perf in the title (with a change file), not ${title.type}`);
    }
  }
  const releasing = releases(title) && !HIDDEN_SCOPES.has(title.scope);
  if (releasing && !added.length) problems.push(`the title "${raw}" makes a release, so add a change file, changes/<name>.md, saying what changed and why (CONTRIBUTING.md, "Release notes")`);
  if (!releasing && added.length && title && !HIDDEN_SCOPES.has(title.scope)) problems.push(`${added.map((f) => f.file).join(', ')} describe a release, but the title's type "${title.type}" makes none: use ${[...new Set(added.map((f) => f.type))].join(' or ')} in the title`);
  if (releasing) {
    for (const f of added) if (f.type && TYPE_HEADINGS[title.type] && f.type !== title.type) problems.push(`${f.file}: type is ${f.type}, but the title's is ${title.type}`);
    const fileBreaking = added.some((f) => f.breaking);
    if (title.breaking && !fileBreaking) problems.push('the title is breaking (!), so a change file needs breaking: true and a highlight saying what to change');
    if (fileBreaking && !title.breaking) problems.push(`a change file is breaking, so the title needs a ! before its colon: "${title.type}${title.scope ? `(${title.scope})` : ''}!: ${title.subject}"`);
  }
  if (breakingApi.length && !(title?.breaking && added.some((f) => f.breaking))) {
    const what = breakingApi.slice(0, 5).map((c) => `${c.kind} ${[c.operation, c.shape, c.member, c.value, c.error].filter(Boolean).join('.')}`);
    problems.push(`the model's changes break callers (${what.join(', ')}${breakingApi.length > 5 ? ', …' : ''}): mark the title with ! and add a change file with breaking: true saying what to change`);
  }
  return problems;
}

/** The merge request check's problems: the change files it adds or edits read well, and agree with its title and model. */
export function mrProblems({ env = process.env } = {}) {
  const { unknown: shallow } = targetHistory(env);
  const mr = mergeRequest(env);
  const before = new Set(changeFilesAt(mr.base));
  const touched = workFiles().filter((f) => !before.has(f) || show(mr.base, f) !== readWork(f).replace(/\n$/, ''));
  const parsed = touched.map((f) => parseChangeFile(readWork(f), f));
  const added = parsed.filter((f) => !before.has(f.file));
  const breakingApi = apiChanges(modelAt(mr.base), workModel()).filter(isBreaking);
  // A file naming its commit describes a change already on the target branch, not this merge request's
  const late = added.filter((f) => f.describes);
  const described = late.map((f) => {
    const hash = resolveCommit(f.describes);
    const onMain = hash && git(['merge-base', '--is-ancestor', hash, mr.main], { allowFail: true }) !== null;
    const commit = onMain ? parseCommit({ hash, ...commitMessage(hash) }) : null;
    const tag = onMain ? lastTag(mr.main) : null;
    const released = !!tag && git(['merge-base', '--is-ancestor', hash, tag], { allowFail: true }) !== null;
    // A file this merge request deletes no longer covers it: deleting a commit's file and adding others that name it
    // is how one entry is split or replaced (changes/README.md, "Correcting an entry")
    const kept = new Set(workFiles());
    const covered =
      onMain &&
      (git(['show', '--diff-filter=A', '--name-only', '--format=', hash, '--', `${CHANGES_DIR}/`]).split('\n').some((n) => isChangeFile(n) && kept.has(n)) ||
        changeFilesAt(mr.base).filter((other) => kept.has(other)).some((other) => {
          const d = parseChangeFile(show(mr.base, other), other).describes;
          return d && resolveCommit(d) === hash;
        }));
    // Not found in a history that is still shallow is not knowing, not "not on the target branch"
    return { file: f, commit, found: !!onMain, unknown: !onMain && shallow, released, covered };
  });
  return [
    ...releaseProblems({ base: mr.base }),
    // A checkout still shallow after fetching can't say where the merge request branched or what the target branch has:
    // the rest of the check may have compared too little, so it doesn't pass
    ...(shallow ? [`this checkout's history is too shallow to tell what is on the target branch (${env.CI_MERGE_REQUEST_TARGET_BRANCH_NAME || 'main'}): deepening it to the merge base and the last stable release failed; rerun the job`] : []),
    ...parsed.flatMap((f) => f.problems),
    ...lateProblems(described),
    ...agreementProblems({ title: mr.title, added: added.filter((f) => !f.describes), breakingApi, packages: packagesTouched(changedFiles(mr.base)) }),
  ];
}

/**
 * The problems of the stable releases' own files in the working tree (changes/releases/<version>/) for versions after
 * the last stable release: each reads well, and names in `replaces` only change files added since that release; a file
 * that isn't a top-level .md is refused, not skipped. The files of a version released already, or passed over, are its
 * notes' history: a merge request (compared with `base`) may not add, edit or delete them.
 */
export function releaseProblems({ base = null } = {}) {
  const dir = path.join(root, RELEASES_DIR);
  if (!fs.existsSync(dir)) return [];
  const last = lastTag('HEAD');
  const parts = (v) => v.replace(/^v/, '').split('.').map(Number);
  const after = (v) => !last || parts(v).reduce((cmp, n, i) => cmp || n - parts(last)[i], 0) > 0;
  // The version the betas since the last stable release are of is the one the next stable release is
  const betaOf = betaTagsSince('HEAD')[0]?.replace(/^v/, '').split('-')[0] ?? null;
  const since = new Set(changeFilesAt(last));
  const pending = workFiles().filter((f) => !since.has(f)).map((f) => parseChangeFile(readWork(f), f));
  // A file this merge request adds or edits (compared with where it branched); with no base, every file counts
  const touched = (file) => !base || show(base, file) !== readWork(file).replace(/\n$/, '');
  // Every file under a path in the working tree, however deep, or the path itself when it is a file
  const filesUnder = (at) => gitWorkFiles(at);
  const released = (v) => /^\d+\.\d+\.\d+$/.test(v) && (!after(v) || resolves(`v${v}`));
  const problems = [];
  // A released version's file the merge request deletes: the check sees only what is left, so it asks where it branched
  if (base) {
    for (const f of (git(['ls-tree', '-r', '--name-only', base, '--', RELEASES_DIR], { allowFail: true }) ?? '').split('\n').filter(Boolean)) {
      const version = f.slice(RELEASES_DIR.length + 1).split('/')[0];
      if (released(version) && !fs.existsSync(path.join(root, f))) problems.push(`${f}: is for ${version}, which is released already (the last stable release is ${last}); its notes can't change now, so it can't be deleted`);
    }
  }
  const versions = [...new Set(gitWorkFiles(RELEASES_DIR).map((f) => f.slice(RELEASES_DIR.length + 1).split('/')[0]))].sort();
  const next = versions.filter((v) => /^\d+\.\d+\.\d+$/.test(v) && after(v) && !resolves(`v${v}`));
  if (next.length > 1) problems.push(`${RELEASES_DIR}: has files for ${next.join(', ')}; only the next stable release has files of its own`);
  for (const version of versions) {
    const at = `${RELEASES_DIR}/${version}`;
    if (!/^\d+\.\d+\.\d+$/.test(version)) {
      problems.push(`${at}: is no stable version (X.Y.Z); a release's own files are for a stable release`);
      continue;
    }
    if (released(version)) {
      // A released version's files are its notes' history: left as they are, and never added to, edited or deleted
      for (const f of filesUnder(at).filter(touched)) problems.push(`${f}: is for ${version}, which is released already (the last stable release is ${last}); its notes can't change now`);
      continue;
    }
    if (betaOf && version !== betaOf) {
      problems.push(`${at}: is for ${version}, but the betas since ${last} are of ${betaOf}, the next stable release; its files go in ${RELEASES_DIR}/${betaOf}/`);
      continue;
    }
    const release = readRelease(version, null);
    if (release) problems.push(...withRelease(pending, release).problems);
  }
  return [...new Set(problems)];
}

/**
 * The problems of change files that name the commit they describe: it must be on the target branch, make a release
 * of the file's type, not be released yet, agree on breaking, and have no other file. `described` is
 * [{ file, commit, found, released, covered }].
 */
export function lateProblems(described) {
  const problems = [];
  for (const { file: f, commit: c, found, unknown, released, covered } of described) {
    if (!found && unknown) problems.push(`${f.file}: names commit ${f.describes}, and this checkout's history is too shallow to tell whether it is on the target branch (deepening it to the target branch's last stable release didn't reach it); rerun the job`);
    else if (!found) problems.push(`${f.file}: names commit ${f.describes}, which is not on the target branch`);
    else if (released) problems.push(`${f.file}: names commit ${f.describes}, which is already released; its notes are in CHANGELOG.md`);
    else if (!releases(c)) problems.push(`${f.file}: names commit ${f.describes}, whose title makes no release`);
    else {
      const type = TYPE_HEADINGS[c.type] ? c.type : 'feat';
      if (f.type && f.type !== type) problems.push(`${f.file}: type is ${f.type}, but commit ${f.describes}'s is ${type}`);
      if (f.breaking !== c.breaking) problems.push(`${f.file}: breaking is ${f.breaking}, but commit ${f.describes} ${c.breaking ? 'is' : 'is not'} breaking`);
    }
    if (covered) problems.push(`${f.file}: commit ${f.describes} already has a change file`);
  }
  return problems;
}

// ------------------------------------------------------------------------------------------------ the commands

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(import.meta.filename)) {
  const [cmd, ...args] = process.argv.slice(2);
  const fail = (msg, code = 2) => {
    console.error(msg);
    process.exit(code);
  };
  if (cmd === 'notes') {
    const [version, given] = args;
    if (!/^\d+\.\d+\.\d+/.test(version ?? '')) fail('Usage: node scripts/release-notes.mjs notes VERSION [LAST_TAG]');
    const from = given || lastTag('HEAD');
    const site = await sitePages();
    // A stable release's own files (changes/releases/<version>/): its overview, and entries in place of change files
    const release = /^\d+\.\d+\.\d+$/.test(version) ? readRelease(version, 'HEAD') : null;
    const r = collect({ from, to: 'HEAD', site, release });
    const bad = [...new Set([...r.problems, ...r.entries.flatMap((e) => e.problems)])];
    if (bad.length) fail(`The change files cannot be released as they are:\n${bad.map((p) => `  - ${p}`).join('\n')}`, 1);
    process.stdout.write(renderSection({ version, previousTag: from, date: utcDate(Date.now()), ...r }));
  } else if (cmd === 'dry-run') {
    const [version, from, to, dir] = args;
    if (!version || !from || !to || !dir) fail('Usage: node scripts/release-notes.mjs dry-run VERSION FROM TO DIR');
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort().map((f) => parseChangeFile(fs.readFileSync(path.join(dir, f), 'utf8'), path.join(dir, f)));
    const site = await sitePages();
    const r = collect({ from, to, files, site });
    for (const p of r.entries.flatMap((e) => e.problems)) console.error(`warning: ${p}`);
    process.stdout.write(renderSection({ version, previousTag: from, date: utcDate(git(['log', '-1', '--format=%cI', to])), ...r }));
  } else if (cmd === 'check') {
    const problems = mrProblems();
    if (problems.length) {
      console.error(`This merge request's release notes need ${problems.length === 1 ? 'a change' : 'changes'}:`);
      for (const p of problems) console.error(`  - ${p}`);
      console.error('Fix them, push, or edit the title and rerun this job (GitLab starts no pipeline for a title edit).');
      process.exit(1);
    }
    console.log('release-notes: the change files, the title and the model agree');
  } else if (cmd === 'unreleased') {
    const site = await sitePages();
    const { markdown, from, thisMr } = unreleased({ site });
    process.stdout.write(markdown);
    console.error(`Counted from ${from}`);
    if (thisMr.subjects.length) console.error(`This merge request adds: ${thisMr.subjects.join(' | ')}`);
  } else if (cmd === 'betas') {
    const site = await sitePages();
    process.stdout.write(eachBeta({ site }).join('\n'));
  } else if (cmd === 'beta') {
    if (!args[0]) fail('Usage: node scripts/release-notes.mjs beta BETA_VERSION, such as 0.12.0-beta.2');
    const site = await sitePages();
    try {
      process.stdout.write(betaNotes(args[0].replace(/^v/, ''), { site }));
    } catch (e) {
      fail(e.message, 1);
    }
  } else if (cmd === 'since-beta') {
    const site = await sitePages();
    const next = sinceBeta(args[0] || null, { site });
    if (next) process.stdout.write(next.markdown);
    console.error(next ? `since ${next.from}` : 'nothing since the newest beta or release');
  } else fail('Usage: node scripts/release-notes.mjs notes|check|dry-run|unreleased|betas|beta|since-beta …');
}
