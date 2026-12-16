// The developer docs build (docs/README.md). It writes
//   build/docs/site/              the static site the publish jobs upload: Astro Starlight's HTML, a Markdown
//                                 copy of every page beside it (guides/x/index.html and guides/x.md), and llms.txt
//   build/docs/pages.json         one entry per page: its Markdown copy's path, public URL, title and metadata
// The pages are the hand-written ones in docs/ (scripts/docs-guides.mjs) and the API reference generated from the
// model (scripts/docs-reference.mjs). Markdown is the canonical output: each page is first written as Markdown
// with its knowledge-base metadata as front matter (scripts/docs-metadata.mjs), which is what the Markdown copy
// is; the HTML is built from the same text. The build fails on front matter ingestion would skip, on a guide
// whose code differs from its example, and on a page Starlight did not write.
// Usage: node scripts/docs-build.mjs   (reads build/model/model.json; scripts/docs-build.sh runs prepare-model and
//        installs docs/site first)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { frontMatter, metadataProblems, sinceProblems, sinceVersion } from './docs-metadata.mjs';
import { MARKER, readPages } from './docs-guides.mjs';
import { fillIfMatchOptional, fillNotAvailable, ifMatchOptional, kebab, loadModel, operations, root } from './docs-model.mjs';
import { RENAMED_TYPES, referencePages, sdkOverview } from './docs-reference.mjs';
import { SDK_TYPES, addIngestionIntro, apiOverview, apiPages, entryTips, publishedOpenapi, sdkReturns, sdkTypePages, sidebarGroups, sidebarLabel } from './docs-api.mjs';
import { documentProblems, lineProblems } from './docs-wording.mjs';
import { describePages } from './docs-descriptions.mjs';
import { modelPages } from './model-descriptions.mjs';
import { builtPageProblems } from '../docs/kit/src/seo/built-pages.mjs';
import { llmsLinkProblems, llmsTxt } from '../docs/kit/src/seo/llms.mjs';
import { HOME_TITLE, LIVE_URL, PAGE_DATES_FILE, SITE_TITLE, datePages, indexNowBody, indexNowUrls, isLive, lastModified, pageDatesJson, pageHash, readPageDates, robotsTxt, sitemapIndexXml, sitemapSections, sitemapXml } from './docs-sitemap.mjs';
import { gitHistory } from './git-history.mjs';
import { addTagTimes, atomFeed, changelogPage, errorLinks, mergeReleases, parseChangelog, readApiReleases, readTagTimes } from './docs-changelog.mjs';
import { loadSdkSince, publishes } from './docs-sdk-since.mjs';
import { betaTagsSince, eachBeta, sinceBeta, unreleased } from './release-notes.mjs';
import { CLI_SECTIONS, TREE_FILE, cliExamples, cliPages, cliProblems, commandProblems, commandsByOperation, errorSection, llmsFiles, loadCli, swallowedPlaceholders, uncapturedOutput, unrunConsoleBlocks } from './docs-cli.mjs';
import { ERROR_CODES } from '../docs/error-codes.mjs';
import { BETA_MARKER, sidebarBeta, soleTopic, apiChannels, changeArrival, channels, cliNotice, cliRelease, cliVersions, fillChannelToggles, fillCliInstall, fillCliRelease, fillInstall, fillSdkRelease, liftBeta, plainChannels, withCliNotice } from './docs-releases.mjs';
import { modelChanges } from './model-diff.mjs';
import { PRODUCT_DOCS, builtProductLinkProblems, productDocsPages, productDocsTitles, settleProductLinks } from './docs-product-links.mjs';

// Where the site is served: https://build.caitlyn.ai, at the root; a merge request's preview is the same build at the
// root of its own host (docs:preview). pages.json, llms.txt, the sitemap and the moved pages name these addresses.
const PROD_URL = LIVE_URL;
// The pages with a link-preview card of their own: 1200×630, from the marketing design system's Edge cover
const OG_IMAGES = { changelog: { path: '/images/og/changelog.png', alt: 'Caitlyn Changelog: SDK and API releases' } };
const out = path.join(root, 'build/docs');
const site = path.join(out, 'site');
const project = path.join(root, 'docs/site');
const content = path.join(project, 'src/content/docs');
const generated = path.join(project, 'src/generated');

const ast = loadModel();
// The CLI's description of itself (docs/cli/tree.json) and its command manifest: the CLI section's command reference,
// and the CLI tab and "In the CLI" sections elsewhere (scripts/docs-cli.mjs)
const cli = loadCli();
let invalid = 0;
const fail = (where, problem) => {
  console.error(`${where}: ${problem}`);
  invalid++;
};

// ------------------------------------------------------------------------------------------------- the pages

/** The newest release tag (v1.2.3), for the install instructions; `vX.Y.Z` when the checkout has no tags. */
function latestRelease() {
  try {
    const tags = execFileSync('git', ['tag', '--list', 'v*', '--sort=-v:refname'], { cwd: root, encoding: 'utf8' }).split('\n').filter((t) => /^v\d+\.\d+\.\d+$/.test(t));
    return tags[0] ?? 'vX.Y.Z';
  } catch {
    return 'vX.Y.Z';
  }
}
const release = latestRelease();
if (release === 'vX.Y.Z') console.warn('docs-build: no v* release tag in this checkout, so the install instructions say vX.Y.Z');
// The site describes the latest stable release and marks what only a beta has (scripts/docs-releases.mjs): the
// releases from the tags; what main's model adds or changes against the stable release's, for the reference's Beta
// labels and switches (on the model the reference reads, as ast.channels); and whether the CLI has a release yet
const releaseChannels = channels();
ast.channels = apiChannels({ ch: releaseChannels, diff: modelChanges });
const cliReleased = cliRelease();
const cliVersion = cliVersions(cliReleased);
const cliBeta = cliNotice(cliReleased, { arrived: changeArrival('the-caitlyn-cli'), stable: releaseChannels.stable });
// The CLI's llms files say the notice once, in words (scripts/docs-cli.mjs llmsFiles)
const cliArrived = changeArrival('the-caitlyn-cli');
const cliLine = `> The CLI is ${cliReleased?.beta ?? cliArrived?.beta ? `new in ${cliReleased?.beta ?? cliArrived.beta}` : 'new'} and has no ${cliReleased ? 'stable ' : ''}release yet.`;
console.log(`docs-build: the latest stable release is ${releaseChannels.stable ?? 'none'}, the newest beta ${releaseChannels.beta ?? 'none'}. Against ${releaseChannels.stable ?? 'no stable release'}, main adds ${ast.channels.operations.size} operations, ${ast.channels.members.size} members and ${ast.channels.enumValues.size} enum values, and changes ${ast.channels.changed.size} members. The CLI ${cliReleased ? `is released (${cliReleased.stable ?? cliReleased.beta})` : 'has no release yet'}.`);

/** A hand-written page's body (its "Not available yet" marker already filled, scripts/docs-model.mjs): without front matter, its `# title`, or the example markers (build plumbing). */
function handWrittenBody(markdown) {
  const lines = markdown.replace(/^---\n[\s\S]*?\n---\n/, '').split('\n');
  const title = lines.findIndex((l) => /^# /.test(l));
  if (title >= 0) lines.splice(title, 1);
  return lines
    .filter((l) => !MARKER.test(l.trim()))
    .join('\n')
    .replaceAll('{{sdkRelease}}', release)
    .replaceAll('{{cliVersion}}', cliVersion.version)
    .replaceAll('{{cliMinor}}', cliVersion.minor)
    .replace(/^\n+/, '');
}

// Sections of hand-written pages that are not about the SDKs: each is a folder under docs/, shown in the sidebar
// after the guides with its pages in the order given (a page not listed goes last).
const SECTIONS = [
  { dir: 'embed', label: 'Embed', order: ['quick-start', 'embed-widget', 'iframe'] },
  { dir: 'sign-in', label: 'Sign-in and identity', order: ['options', 'microsoft', 'google-workspace', 'auth0'] },
  { dir: 'tools', label: 'Tools and connectors', order: ['deploy-an-mcp-server', 'user-identity-headers', 'amazon-connect-connector-role', 'connect-an-mcp-client'] },
];
const sectionPages = (s, list) => {
  const rank = (p) => { const i = s.order.indexOf(p.slug.slice(s.dir.length + 1)); return i < 0 ? s.order.length : i; };
  return list.filter((p) => p.kind === s.dir).sort((x, y) => rank(x) - rank(y));
};

const pages = [];
// The release each operation first served (the published model's, as the reference pages show it): a hand-written
// page's sinceVersion is at least the latest among the operations it lists
const opReleases = new Map(operations(ast).map((o) => [o.name, o.since]));
// Each hand-written page's links to the product docs at docs.caitlyn.ai (scripts/docs-product-links.mjs), by its slug
const productLinks = new Map();
for (const p of readPages()) {
  for (const problem of p.problems) fail(p.file, problem);
  if (p.productLinks.length) productLinks.set(p.slug, { links: p.productLinks, file: p.file });
  if (p.metadata) for (const problem of sinceProblems(p.metadata, opReleases)) fail(p.file, problem);
  const section = SECTIONS.find((s) => p.slug.startsWith(`${s.dir}/`));
  const isCli = p.slug === 'cli' || p.slug.startsWith('cli/');
  if (isCli && p.metadata && p.metadata.pageType !== 'cli') fail(p.file, `pageType is "${p.metadata.pageType}", not cli`);
  // The Beta label on each new section (`<!-- sdk-release: … -->`), the stable-or-beta switch on each section written
  // both ways (`<!-- channel-toggle: … -->`), the SDKs' and the CLI's install commands, and the CLI's notice (scripts/docs-releases.mjs)
  const sdkRelease = fillSdkRelease(fillNotAvailable(p.markdown, { operations: p.metadata?.operations ?? [] }), { stable: releaseChannels.stable });
  const toggles = fillChannelToggles(sdkRelease.markdown, { stable: releaseChannels.stable });
  for (const problem of [...sdkRelease.problems, ...toggles.problems]) fail(p.file, problem);
  const filled = fillCliRelease(fillCliInstall(fillInstall(toggles.markdown, releaseChannels), cliReleased), cliReleased);
  const body = handWrittenBody(fillIfMatchOptional(filled, ifMatchOptional(ast)));
  pages.push({ slug: p.slug, title: p.title, metadata: p.metadata, description: p.description, handWritten: p.handWritten, body: isCli ? withCliNotice(body, cliBeta) : body, source: p.file, kind: p.slug.startsWith('guides/') ? 'guides' : isCli ? 'cli' : section ? section.dir : 'pages' });
}
// Each operation's SDK release (scripts/docs-sdk-since.mjs), from the release tags' models; a build that publishes
// stops when it can't read them, any other leaves the SDK release out of the Since rows
const sdkSince = (() => {
  const { since, problems } = loadSdkSince();
  for (const p of problems) {
    if (publishes()) fail('the SDK releases', p);
    else console.warn(`warning: ${p}`);
  }
  return since;
})();
// Every link to the product docs names a page the live docs.caitlyn.ai has, as its sitemap lists them, and its card
// shows that page's own title, as its llms.txt gives it (a different title in the front matter only warns). A sitemap
// that can't be read after its retries stops the live build, and a release's tag build and any other warn; an llms.txt
// that can't be read only warns, and the cards show the front matter's titles (scripts/docs-product-links.mjs
// settleProductLinks).
if (productLinks.size) {
  const read = await Promise.allSettled([productDocsPages(), productDocsTitles()]);
  const { fails, warnings } = settleProductLinks([...productLinks.values()], read);
  for (const [where, problem] of fails) fail(where, problem);
  for (const warning of warnings) console.warn(`warning: ${warning}`);
}
const reference = referencePages(ast, { cli: { examples: cliExamples(cli.tree), commands: commandsByOperation(cli.tree) }, sdkSince });
for (const p of reference.pages) {
  for (const problem of metadataProblems(p.metadata)) fail(`${p.slug} (generated)`, problem);
  // An error code's page says what the CLI does with it: its exit code and the CLI's hint (scripts/docs-cli.mjs)
  if (p.group === 'errors') {
    const inCli = errorSection(p.title, cli.tree);
    if (inCli) p.body = p.body.replace(/^## Check for it$/m, `${inCli}\n## Check for it`);
  }
  pages.push({ ...p, source: 'the model', kind: p.group === 'errors' ? 'errors' : p.group === 'types' ? 'types' : 'reference' });
}
// The CLI's command reference, exit codes and errors index (scripts/docs-cli.mjs), with the hand-written pages in
// docs/cli/
const cliGenerated = cliPages(cli, { errorCodes: ERROR_CODES });
for (const p of cliGenerated) {
  for (const problem of metadataProblems(p.metadata)) fail(`${p.slug} (generated)`, problem);
  pages.push({ ...p, body: withCliNotice(p.body, cliBeta) });
}
for (const problem of cliProblems(cli, cliGenerated, { errorCodes: ERROR_CODES })) fail(TREE_FILE, problem);
// The groups the sidebars, the overviews and the OpenAPI document's tags share: the client tree (scripts/docs-api.mjs)
const tree = reference.tree;

// The SDK reference's overview (/sdk/): Getting started's install and first call, and Authentication's modes table
// (its links made to point at that page), as their readers know them
const gettingStarted = pages.find((p) => p.slug === 'getting-started')?.body ?? '';
const mdSection = (body, heading) => new RegExp(`^## ${heading}\\n([\\s\\S]*?)(?=^## )`, 'm').exec(body)?.[1] ?? '';
const tabGroup = (md) => /((?:^```\w+ tab="[^"]+"\n[\s\S]*?^```\n?)+)/m.exec(md)?.[1] ?? '';
const authBody = pages.find((p) => p.slug === 'authentication')?.body ?? '';
const modesTable = /^\| Mode \|[\s\S]*?(?=\n\n)/m.exec(authBody)?.[0] ?? '';
const overviewParts = { install: tabGroup(mdSection(gettingStarted, 'Install')), firstCall: tabGroup(mdSection(gettingStarted, 'Make a first call')), modes: modesTable.replace(/\]\(#/g, '](/authentication/#') };
for (const [part, md] of Object.entries(overviewParts)) if (!md.trim()) fail('scripts/docs-build.mjs', `the SDK reference's overview found no ${part} in Getting started or Authentication`);
pages.push({
  slug: 'sdk',
  title: 'Caitlyn v3 SDKs',
  metadata: { pageType: 'sdk', sinceVersion: Math.min(...reference.ops.map((o) => sinceVersion(o.since))), resources: [...new Set(reference.pages.filter((p) => p.operation).flatMap((p) => p.metadata.resources))], integrations: [], operations: reference.ops.map((o) => o.name) },
  ...sdkOverview(ast, reference.ops, reference.pages, { ...overviewParts, tree }),
  source: 'the model',
  kind: 'reference',
  group: 'overview',
  server: true,
});

// The HTTP API's reference (/api/, scripts/docs-api.mjs): the site's copy of the model's OpenAPI document, published at
// /api/openapi.json, and an overview and a page per operation built from it. Its text passes the same public-wording
// check as the pages.
const { doc: openapi, problems: openapiProblems } = publishedOpenapi(JSON.parse(fs.readFileSync(path.join(root, 'model/openapi.json'), 'utf8')), {
  ops: [...reference.ops, ...reference.apiOnly],
  tree,
  sdkSlug: (op) => `sdk/${kebab(op.name)}`,
  examples: reference.examples,
});
for (const problem of openapiProblems) fail('model/openapi.json', problem);
for (const problem of documentProblems(openapi)) fail('the published OpenAPI document', problem);
const api = apiPages(openapi, {
  ast,
  ops: [...reference.ops, ...reference.apiOnly],
  sdkPages: new Map(reference.pages.filter((p) => p.operation).map((p) => [p.operation.name, p])),
  typePages: reference.typePages,
  tree,
  unreleased: reference.unreleased,
  next: reference.next,
});
pages.push({
  slug: 'api',
  title: 'Caitlyn v3 HTTP API',
  metadata: { pageType: 'reference', sinceVersion: Math.min(...api.pages.map((p) => p.metadata.sinceVersion)), resources: [...new Set(api.pages.flatMap((p) => p.metadata.resources))], integrations: [], operations: api.pages.map((p) => p.operation.name) },
  ...apiOverview(api.pages, { tree }),
  source: 'the OpenAPI document',
  kind: 'api',
  group: 'overview',
  server: true,
  apiAnchors: api.anchors,
});
for (const p of api.pages) pages.push({ ...p, source: 'the OpenAPI document', kind: 'api' });
// What each SDK call returns and raises, in each language, for the response panes of both references' operation pages
// (src/components/OperationPanel.astro); the HTTP view keeps the HTTP response alone
const returned = sdkReturns({ ast, ops: reference.ops, tree, typePages: reference.typePages, sdkSlug: (op) => `sdk/${kebab(op.name)}` });
const noSdkMethod = new Set(reference.apiOnly.map((o) => o.name));
for (const p of pages) {
  if (!p.operation) continue;
  if (noSdkMethod.has(p.operation.name)) continue; // the HTTP API's page alone: no SDK call returns anything
  const r = returned[p.operation.name];
  for (const lang of ['typescript', 'python', 'go', 'rust']) if (!r?.returns[lang]) fail(`${p.slug} (generated)`, `no ${lang} return type for ${p.operation.name}: scripts/docs-api.mjs sdkReturns could not read it from the SDK`);
  p.operation = { ...p.operation, returns: r?.returns ?? {}, errorClasses: r?.errorClasses ?? {} };
}
// Every type a response pane names has a page: a model type's, an operation's Response section, or its entry in the
// SDK types area (scripts/docs-api.mjs sdkTypePages), whose pages are the SDK reference's
for (const [name, r] of Object.entries(returned)) {
  for (const [lang, names] of Object.entries(r.unlinked)) for (const n of names) fail(`sdk/${kebab(name)} (generated)`, `the ${lang} return type ${n} has no page: give its family in scripts/docs-api.mjs sdkTypeFamily`);
}
for (const p of sdkTypePages(returned[SDK_TYPES])) pages.push({ ...p, source: 'the SDKs', kind: 'reference' });
// "New to ingestion?" under the summary of every ingestion page, once the guide it points at is a page (scripts/docs-api.mjs)
if (!addIngestionIntro(pages)) console.warn('docs-build: no guides/how-ingestion-works page yet, so the ingestion pages leave out "New to ingestion?"');
// The SDK reference lives under /sdk/ (the HTTP API's reference is /api/). Its pages were /reference/, which the pages
// and the generator still write: each slug and link moves here, and every old address redirects to its new one.
const SDK_REFERENCE = 'sdk';
const moved = new Map();
for (const p of pages) {
  if (p.slug.startsWith('reference/')) {
    const to = `${SDK_REFERENCE}/${p.slug.slice('reference/'.length)}`;
    moved.set(`/${p.slug}/`, `/${to}/`);
    p.slug = to;
  }
  p.body = p.body.replace(/\]\(\/reference\//g, `](/${SDK_REFERENCE}/`);
  if (p.siteBody) p.siteBody = p.siteBody.replace(/\]\(\/reference\//g, `](/${SDK_REFERENCE}/`);
}
// The type pages one type per thing replaced (scripts/docs-reference.mjs RENAMED_TYPES) redirect to the thing's page,
// at the SDK reference's address and its old /reference/ one
for (const [from, to] of Object.entries(RENAMED_TYPES)) {
  const target = `/${SDK_REFERENCE}/types/${kebab(to)}/`;
  if (!pages.some((p) => `/${p.slug}/` === target)) fail('scripts/docs-reference.mjs', `RENAMED_TYPES sends ${from} to ${to}, which has no type page`);
  if (pages.some((p) => p.slug === `${SDK_REFERENCE}/types/${kebab(from)}`)) fail('scripts/docs-reference.mjs', `RENAMED_TYPES redirects ${from}, which still has a type page`);
  moved.set(`/${SDK_REFERENCE}/types/${kebab(from)}/`, target);
  moved.set(`/reference/types/${kebab(from)}/`, target);
}
// Every redirect (src/generated/redirects.json) sends its reader to a page the site builds, and none comes from one
for (const [from, to] of moved) {
  if (!pages.some((p) => `/${p.slug ? `${p.slug}/` : ''}` === to)) fail('the redirects', `${from} redirects to ${to}, which is no page`);
  if (pages.some((p) => `/${p.slug}/` === from)) fail('the redirects', `${from} redirects, but is a page`);
}
// The Changelog (/changelog/, scripts/docs-changelog.mjs): every SDK release in CHANGELOG.md, which semantic-release
// writes, and every API release in model/changes/ (scripts/model-pull.sh keeps each published model's changes.json
// there), newest first, with links to the pages each change touches; its Atom feed is written beside it after the build
const CHANGELOG_FEED = '/changelog/feed.xml';
// Every release with the betas too, for a reader who follows them (scripts/docs-changelog.mjs atomFeed)
const CHANGELOG_BETA_FEED = '/changelog/beta.xml';
const sdkReleases = parseChangelog(fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8'));
if (!sdkReleases.length) fail('CHANGELOG.md', 'no release headings the Changelog can read');
for (const r of sdkReleases) if (!r.changes.length) fail('CHANGELOG.md', `the ${r.version} release lists no change the Changelog can read`);
const apiReleases = readApiReleases(path.join(root, 'model/changes'));
for (const problem of apiReleases.problems) fail('the API releases', problem);
// Each error class's codes, so an API change's error links to its code's page, and the operations each code belongs to
const { errorCodes, codeOperations } = errorLinks(ast);
// A merge request's preview (DOCS_UNRELEASED, docs:build) opens with an Unreleased entry: what the next release's
// notes would say once it merges, from the change files and commits merged to main since the last release, its own
// change files or title, and the model's changes (scripts/release-notes.mjs unreleased). Its own entries are marked.
// The live site never shows one, and the feed leaves it out.
if (process.env.DOCS_UNRELEASED === 'on') {
  const { markdown, from, thisMr } = unreleased({ site: { pages, errorCodes, codeOperations } });
  const [preview] = parseChangelog(markdown);
  if (preview) {
    preview.since = from;
    const mine = new Set(thisMr.subjects);
    for (const c of preview.changes) c.thisMr = mine.has(c.subject) || mine.has(c.subject.split(/: | \((?:preview|experimental)\)/)[0]);
    sdkReleases.unshift(preview);
  }
} else {
  // Everywhere else, what main has since the newest beta (or, with none since, since the last stable release) is an
  // Unreleased entry on the Changelog's Beta side, above the In beta row, and in no feed
  const next = sinceBeta(betaTagsSince()[0]?.slice(1) ?? null, { site: { pages, errorCodes, codeOperations } });
  const [pending] = next ? parseChangelog(next.markdown) : [];
  if (pending) {
    pending.since = next.from.replace(/^v/, '');
    pending.pending = true;
    sdkReleases.unshift(pending);
  }
}
// Each beta since the latest stable release is an "In beta" entry of its own, newest first, with only its own changes
// (scripts/release-notes.mjs eachBeta), after an Unreleased entry; the stable feed leaves them out, the beta feed has
// each. A beta of a version already released stable is in that release's notes instead.
{
  const betas = eachBeta({ site: { pages, errorCodes, codeOperations } }).map((notes) => parseChangelog(notes)[0]);
  if (betas.some((b) => !b?.beta)) fail('CHANGELOG.md', 'a beta since the last stable release has no notes the Changelog can read');
  sdkReleases.splice(sdkReleases[0]?.unreleased ? 1 : 0, 0, ...betas.filter(Boolean));
  if (releaseChannels.beta && !betas.some((b) => b?.version === releaseChannels.beta)) fail('CHANGELOG.md', `the newest beta, ${releaseChannels.beta}, has no tag in this checkout`);
}
// Each SDK release's feed entry is dated by its tag's time (scripts/docs-changelog.mjs addTagTimes), so a feed reader
// sees each of several betas in a day; a release whose tag this checkout lacks is dated at midnight
addTagTimes(sdkReleases, readTagTimes(root));
const releases = mergeReleases(sdkReleases, apiReleases.releases);
{
  const { body, siteBody, operations } = changelogPage(releases, pages, { feed: CHANGELOG_FEED, feedUrl: `${PROD_URL}${CHANGELOG_FEED}`, betaFeed: CHANGELOG_BETA_FEED, betaFeedUrl: `${PROD_URL}${CHANGELOG_BETA_FEED}`, errorCodes, codeOperations });
  pages.push({
    slug: 'changelog',
    title: 'Changelog',
    metadata: { pageType: 'changelog', sinceVersion: 0, resources: [], integrations: [], operations },
    body,
    siteBody,
    source: 'CHANGELOG.md',
    kind: 'pages',
  });
}
/**
 * The ids a link can name on a page: its headings' (github-slugger over each heading's text, or its {#id}, as on the
 * site), and any element's own id in the site's form of the page (Getting started's <span id="install-a-beta">).
 */
function anchors(page) {
  const ids = new Set(['_top']);
  for (const m of (page.siteBody ?? page.body).replace(/^```[\s\S]*?^```/gm, '').matchAll(/<[a-z][\w-]*\s[^>]*?\bid="([^"]+)"/g)) ids.add(m[1]);
  const seen = new Map();
  let fence = false;
  for (const line of page.body.split('\n')) {
    if (/^```/.test(line)) fence = !fence;
    const h = !fence && /^#{1,6}\s+(.*?)\s*#*\s*$/.exec(line);
    if (!h) continue;
    const explicit = /[ \t]+\{#([^\s{}]+)\}[ \t]*$/.exec(h[1]);
    if (explicit) {
      ids.add(explicit[1]);
      continue;
    }
    const text = h[1].replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[`*_]/g, '');
    const base = text.toLowerCase().replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, '').replace(/ /g, '-');
    const n = seen.has(base) ? seen.get(base) + 1 : 0;
    seen.set(base, n);
    ids.add(n ? `${base}-${n}` : base);
  }
  return ids;
}
const bySlugEarly = new Map(pages.map((p) => [p.slug, p]));
const slugs = new Set();
for (const p of pages) {
  if (slugs.has(p.slug)) fail(p.slug, 'two pages have this address');
  slugs.add(p.slug);
  if (/\.[^/]*$/.test(p.slug.split('/').pop())) fail(p.slug, 'the last path segment has a dot, which the hosting would serve as a file');
}
// No raw HTML headings: Astro gives them no id, while citation anchors count them (docs/site/test/heading-ids.test.mjs)
for (const p of pages) if (/^\s*<h[1-6][\s>]/im.test(p.body)) fail(p.source, 'a raw HTML heading; write it as a Markdown heading');
// Nothing on a page points readers at how Caitlyn is built (scripts/docs-wording.mjs). Prose is checked outside code;
// hosts and merge request links are checked everywhere.
for (const p of pages) {
  const where = p.source === 'the model' || p.source === 'the OpenAPI document' ? `${p.slug} (generated)` : p.source;
  let fence = false;
  for (const line of p.body.split('\n')) {
    if (/^\s*```/.test(line)) fence = !fence;
    for (const problem of lineProblems(line, { prose: !(fence || /^<!-- (example|output):/.test(line)) })) fail(where, problem);
  }
}
// The JSON Schema files the CLI's command pages link to: each generated command's input and output, at
// /cli/schemas/<command>.<input|output>.json
const cliSchemaFiles = new Map();
for (const [name, schemas] of Object.entries(cli.snapshot.schemas ?? {})) {
  for (const [which, schema] of Object.entries(schemas)) cliSchemaFiles.set(`/cli/schemas/${name.replace(/ /g, '-')}.${which}.json`, schema);
}
// Every `caitlyn …` on any page names a real command with real flags (scripts/docs-cli.mjs), and a hand-written page's
// console session comes from an example that runs (examples/cli/)
for (const [where, problem] of commandProblems(pages, cli.tree)) fail(where, problem);
for (const p of pages) if (p.kind === 'cli' && p.source !== TREE_FILE) for (const problem of unrunConsoleBlocks(p)) fail(p.source, problem);
for (const p of pages) if (p.source !== TREE_FILE) for (const problem of uncapturedOutput(p)) fail(p.source, problem);
// A placeholder such as <workspace> in prose is read as an HTML tag and vanishes from the page (https:///api/mcp):
// outside code it must be escaped (\<workspace>), as the CLI's help text is (cli/internal/commands/describe)
for (const p of pages) {
  const where = p.source === 'the model' || p.source === 'the OpenAPI document' || p.source === TREE_FILE ? `${p.slug} (generated)` : p.source;
  for (const problem of swallowedPlaceholders(p.body)) fail(where, problem);
}
// Every site-relative link must name a page (with its trailing slash), an anchor on it, or a published file.
for (const p of pages) {
  for (const m of p.body.matchAll(/\]\((\/[^)\s]*)\)/g)) {
    const [target, anchor] = m[1].split('#');
    if (target === '/llms.txt' || target === '/cli/llms.txt' || target === '/api/openapi.json' || target === CHANGELOG_FEED || target === CHANGELOG_BETA_FEED) continue;
    // A command's input and output schemas, which the build publishes beside the CLI's pages (below)
    if (/^\/cli\/schemas\/[\w.-]+\.json$/.test(target) && cliSchemaFiles.has(target)) continue;
    // A file the site publishes as it is, such as a screenshot in docs/site/public/images/
    if (!target.endsWith('/') && fs.existsSync(path.join(project, 'public', target))) continue;
    const slug = target.replace(/^\/|\/$/g, '');
    if (!target.endsWith('/') || !slugs.has(slug)) fail((p.source === 'the model' || p.source === 'the OpenAPI document') ? `${p.slug} (generated)` : p.source, `the link ${m[1]} names no page (page links end in /)`);
    else if (anchor !== undefined && !anchors(bySlugEarly.get(slug)).has(anchor)) fail((p.source === 'the model' || p.source === 'the OpenAPI document') ? `${p.slug} (generated)` : p.source, `the link ${m[1]} names no heading on that page`);
  }
}
// Every absolute link to the site (https://build.caitlyn.ai/…) in a page, and in the CLI's own help, error hints and
// agent instructions (cli/internal, whose links reach people in a terminal), must name a page and a heading on it, or a
// file the site publishes. A link built by joining strings (".../errors/" + code) is checked as far as it is written.
// Before this check, the CLI sent people to /cli/ci/, which had never been written.
{
  const LIVE_FILES = /^\/(?:releases\/|_fonts\/|llms\.txt$|cli\/llms\.txt$|api\/openapi\.json$|cli\/schemas\/|images\/|sitemap(?:-index)?\.xml$|robots\.txt$)/;
  const checkLink = (url, where) => {
    const href = url.replace(/[.,;:]+$/, '').slice(LIVE_URL.length) || '/';
    const [target, anchor] = href.split('#');
    if (LIVE_FILES.test(target) || CHANGELOG_FEED === target || CHANGELOG_BETA_FEED === target) return;
    // A Markdown copy of a page (/errors.md)
    if (target.endsWith('.md') && (slugs.has(target.slice(1, -3)) || target === '/index.md')) return;
    const slug = target.replace(/^\/|\/$/g, '');
    // Without its trailing slash the hosting serves the page too: the API's problem types are written that way
    if (!slugs.has(slug)) fail(where, `the link ${url} names no page on the site`);
    else if (anchor && !anchors(bySlugEarly.get(slug)).has(anchor)) fail(where, `the link ${url} names no heading on that page`);
  };
  const SITE_LINK = /https:\/\/build\.caitlyn\.ai(?:\/[\w\-./#~%]*)?/g;
  for (const p of pages) for (const [url] of p.body.matchAll(SITE_LINK)) checkLink(url, p.source === 'the model' || p.source === 'the OpenAPI document' || p.source === TREE_FILE ? `${p.slug} (generated)` : p.source);
  const goFiles = fs.readdirSync(path.join(root, 'cli/internal'), { recursive: true }).map((f) => path.join('cli/internal', f)).filter((f) => f.endsWith('.go') && !f.endsWith('_test.go'));
  for (const f of goFiles) for (const [url] of fs.readFileSync(path.join(root, f), 'utf8').matchAll(SITE_LINK)) checkLink(url, f);
}
// Every page's meta description (scripts/docs-descriptions.mjs): a hand-written page's own, from its front matter, or a
// generated page's template, each 110 to 160 characters, and no two pages' the same (a search engine shows a page whose
// description another page has as a duplicate)
{
  const opDocs = new Map([...reference.ops, ...reference.apiOnly].map((o) => [o.name, o.doc ?? '']));
  for (const { where, problem } of describePages(pages, { opDocs })) fail(where, problem);
  // model:main checks the model's descriptions before there is a build (scripts/model-descriptions.mjs), listing the
  // generated pages itself: every page it lists is one of these, with this description, and every page generated from
  // the model or the CLI is one it lists, or it could pass a model this build refuses
  const built = new Map(pages.map((p) => [p.slug, p]));
  const checked = modelPages(ast, cli).pages;
  for (const c of checked) {
    const p = built.get(c.slug);
    if (!p) fail('scripts/model-descriptions.mjs', `it checks /${c.slug}/, which the build doesn't make`);
    else if (p.description !== c.description) fail('scripts/model-descriptions.mjs', `it gives /${c.slug}/ "${c.description}", and the build "${p.description}"`);
  }
  const listed = new Set(checked.map((c) => c.slug));
  for (const p of pages) {
    const generated = (p.source === 'the model' || p.source === 'the OpenAPI document' || p.cliPath) && p.group !== 'overview';
    if (generated && !listed.has(p.slug)) fail('scripts/model-descriptions.mjs', `it doesn't check /${p.slug}/, which the build generates`);
  }
}
if (invalid) {
  console.error(`docs-build: ${invalid} problems; fix them before publishing.`);
  process.exit(1);
}

/** The first paragraph, as plain text, for the page's description. */
function description(body) {
  const para = body.split(/\n\s*\n/).find((b) => b.trim() && !/^(#|>|\||```|-|\d+\.|<)/.test(b.trim())) ?? '';
  const text = para.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[`*_]/g, '').replace(/\s+/g, ' ').trim();
  return text.length > 200 ? `${text.slice(0, 197).replace(/\s+\S*$/, '')}…` : text;
}

/** The canonical Markdown: knowledge-base front matter, the title (with the id Starlight gives it), the body. */
/** An operation's or helper's page has its name under its title (`CreateDocument`). */
// A section written for both the stable release and the beta is both, one after the other (scripts/docs-releases.mjs)
const canonical = (p) => `${frontMatter(p.metadata)}\n# ${p.title} {#_top}\n\n${p.subtitle ? `\`${p.subtitle}\`\n\n` : ''}${plainChannels(p.body).trimEnd()}\n`;

// --------------------------------------------------------------------------------- the Starlight project

fs.rmSync(content, { recursive: true, force: true });
fs.rmSync(generated, { recursive: true, force: true });
fs.mkdirSync(content, { recursive: true });
fs.mkdirSync(generated, { recursive: true });
const yaml = (v) => JSON.stringify(v); // JSON strings are valid YAML scalars

// The start pages, in the sidebar's order
const START = ['getting-started', 'how-to-integrate', 'authentication', 'errors', 'retries', 'streaming', 'pagination', 'telemetry', 'guides-in-the-app', 'faq', 'changelog'];
// The start pages' labels: what each is about, so a card's label tells the reader something
const START_LABELS = {
  '': 'Overview',
  authentication: 'Sign-in',
  errors: 'SDK behaviour',
  retries: 'SDK behaviour',
  streaming: 'SDK behaviour',
  pagination: 'SDK behaviour',
  telemetry: 'SDK behaviour',
  faq: 'Questions',
  changelog: 'Releases',
  'guides-in-the-app': 'Guides',
};
// Where a page sits, for the kicker above its title (docs/site/src/components/PageTitle.astro) and its card label
const sectionLabel = (page) => {
  if (page.kind === 'guides') return 'Guide';
  if (page.kind === 'reference') return 'SDK reference';
  if (page.kind === 'api') return 'API reference';
  if (page.kind === 'types') return 'Type';
  if (page.kind === 'errors') return 'Error code';
  if (page.kind === 'cli') return page.group === 'reference' ? 'CLI reference' : 'CLI';
  if (page.kind === 'pages') return START_LABELS[page.slug] ?? 'Start here';
  const first = page.slug.split('/')[0];
  return first.charAt(0).toUpperCase() + first.slice(1).replace(/-/g, ' ');
};

// The icon on a page's card (docs/kit/src/components/NextCards.astro): Starlight's own icon set, by page, then by
// section, then by kind
const ICONS = {
  'getting-started': 'rocket',
  authentication: 'padlock',
  errors: 'warning',
  retries: 'clock',
  streaming: 'comment-alt',
  pagination: 'list-format',
  telemetry: 'analytics',
  faq: 'question-circle',
  changelog: 'rss',
  'how-to-integrate': 'puzzle',
  'guides-in-the-app': 'open-book',
  embed: 'window',
  'sign-in': 'padlock',
  tools: 'setting',
};
const KIND_ICONS = { guides: 'open-book', reference: 'puzzle', api: 'puzzle', types: 'document', errors: 'warning', cli: 'seti:shell' };
const cardIcon = (page) => ICONS[page.slug] ?? ICONS[page.slug.split('/')[0]] ?? KIND_ICONS[page.kind] ?? 'information';

// "What's next" on each page: the site's own map (docs/site/src/whats-next.json), resolved to titles and
// descriptions here so the component needs no lookup. A link to no page fails the build.
const whatsNextMap = JSON.parse(fs.readFileSync(path.join(project, 'src/whats-next.json'), 'utf8'));
const pageBySlug = new Map(pages.map((p) => [p.slug, p]));
const whatsNext = (slug) =>
  (whatsNextMap[slug] ?? []).map((entry) => {
    const target = typeof entry === 'string' ? entry : entry.page;
    const t = pageBySlug.get(target);
    if (!t) {
      fail('docs/site/src/whats-next.json', `"${slug}" lists "${target}", which is no page`);
      return null;
    }
    return { link: `/${target ? `${target}/` : ''}`, title: entry.label ?? t.title, description: description(t.body), section: sectionLabel(t), icon: cardIcon(t) };
  }).filter(Boolean);

/**
 * A page's own closing "Next" section (## Next, ## Next steps or ## What's next) becomes its "What's next" cards: each
 * list item that links to a page is a card, with the item's own text as its description; any other item (a pointer
 * to the app's Help) stays as a note under the cards. The section leaves the Starlight body only; the Markdown copies
 * keep it as written. Returns null when the page has no such section.
 */
const NEXT_HEADING = /^## (?:Next|Next steps|What's next)\s*$/m;
const plainText = (md) => md.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[`*_]/g, '').replace(/\s+/g, ' ').trim();
const sentence = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const contentNext = (p) => {
  const match = NEXT_HEADING.exec(p.body);
  if (!match) return null;
  const rest = p.body.slice(match.index + match[0].length);
  if (/^## /m.test(rest)) return null; // only a closing section
  const items = rest.split(/\n(?=- )/).map((i) => i.trim()).filter((i) => i.startsWith('- ')).map((i) => i.slice(2).replace(/\s+/g, ' '));
  if (!items.length || rest.replace(/^- .*(\n {2,}.*)*$/gm, '').trim()) return null; // not a plain list
  const cards = [];
  const notes = [];
  for (const item of items) {
    const link = /^\[([^\]]+)\]\((\/[^)#\s]*)(?:#[^)]*)?\)(?::\s*|\s+[-–]\s*)?(.*)$/.exec(item);
    const target = link && pageBySlug.get(link[2].replace(/^\/|\/$/g, ''));
    if (!target) {
      notes.push(inlineHtml(item));
      continue;
    }
    cards.push({
      link: `/${target.slug ? `${target.slug}/` : ''}`,
      title: target.title,
      description: sentence(plainText(link[3])) || description(target.body),
      section: sectionLabel(target),
      icon: cardIcon(target),
    });
  }
  if (!cards.length) return null;
  return { cards, notes, body: p.body.slice(0, match.index).trimEnd() + '\n' };
};

const card = (t) => ({ link: `/${t.slug ? `${t.slug}/` : ''}`, title: t.title, description: description(t.body), section: sectionLabel(t), icon: cardIcon(t) });
/** The pages in the same sidebar group as this one, starting after it and wrapping round */
const neighbours = (p) => {
  const rank = (q) => (q.kind === 'pages' && START.includes(q.slug) ? START.indexOf(q.slug) : START.length);
  const group = pages.filter((q) => q.kind === p.kind && (q.group ?? '') === (p.group ?? '') && q.slug !== '').sort((x, y) => rank(x) - rank(y));
  const at = group.findIndex((q) => q.slug === p.slug);
  return [...group.slice(at + 1), ...group.slice(0, Math.max(at, 0))].filter((q) => q.slug !== p.slug).map(card);
};
/**
 * A type page's own cards, ahead of its neighbours in the sidebar (which are only the next types alphabetically): the
 * guides that use the most of its operations, then the SDK reference pages of the operations that use it.
 */
const typeNext = (p) => {
  const ops = p.metadata.operations ?? [];
  const guides = pages
    .filter((q) => q.kind === 'guides')
    .map((q) => ({ q, shared: ops.filter((o) => (q.metadata.operations ?? []).includes(o)).length }))
    .filter((g) => g.shared > 0)
    .sort((a, b) => b.shared - a.shared)
    .map((g) => g.q);
  const opPages = ops.map((o) => pages.find((q) => q.kind === 'reference' && !q.removed && q.operation?.name === o)).filter(Boolean);
  return [...guides, ...opPages].map(card);
};
const dedupe = (cards, p) => {
  const seen = new Set([`/${p.slug}/`]);
  return cards.filter((c) => !seen.has(c.link) && seen.add(c.link)).slice(0, 6);
};

/** The landing page's first paragraph, which its hero shows instead (the .md copy keeps it in place). */
const firstParagraph = (body) => /^\s*([^\n#>|`<-][\s\S]*?)(?:\n\s*\n|$)/.exec(body)?.[1] ?? '';
const inlineHtml = (md) =>
  md
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, text, href) => `<a href="${href}">${text}</a>`)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\s+/g, ' ')
    .trim();

for (const p of pages) {
  const file = path.join(content, `${p.slug || 'index'}.md`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  let body = p.siteBody ?? p.body;
  const landing = [];
  if (!p.slug) {
    // The landing page opens with the hero (docs/kit/src/components/Hero.astro): its title, its first paragraph
    // as the tagline, and the two places most readers start.
    const lead = firstParagraph(body);
    body = body.replace(lead, '').replace(/^\s+/, '');
    landing.push(
      'template: splash',
      'hero:',
      `  title: ${yaml(p.title)}`,
      `  tagline: ${yaml(inlineHtml(lead))}`,
      '  actions:',
      `    - { text: "Get started", link: ${yaml('/getting-started/')}, variant: primary }`,
    );
  }
  // The page's own "Next" section wins over the site's map: it is what its author wrote
  const own = p.slug ? contentNext(p) : null;
  if (own) body = own.body;
  // The cards are four or two (docs/site/src/components/WhatsNext.astro trims them, after leaving out the page the
  // Next link already shows), so the list carries spares: the site's map, then the pages beside this one.
  const next = p.slug ? dedupe([...(own ? own.cards : []), ...whatsNext(p.slug), ...(p.kind === 'types' ? typeNext(p) : []), ...neighbours(p)], p) : whatsNext(p.slug);
  const nextNotes = own?.notes ?? [];

  // A page with its own link-preview card (docs/site/public/images/og/): Slack, and any site that unfurls a link, shows it
  const og = OG_IMAGES[p.slug];
  const fm = [
    '---',
    `title: ${yaml(p.title)}`,
    ...(og
      ? [
          `head: ${yaml([
            { tag: 'meta', attrs: { property: 'og:image', content: `${PROD_URL}${og.path}` } },
            { tag: 'meta', attrs: { property: 'og:image:width', content: '1200' } },
            { tag: 'meta', attrs: { property: 'og:image:height', content: '630' } },
            { tag: 'meta', attrs: { property: 'og:image:alt', content: og.alt } },
            { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
          ])}`,
        ]
      : []),
    // An operation's or helper's name, under its title (src/components/PageTitle.astro)
    ...(p.subtitle ? [`subtitle: ${yaml(p.subtitle)}`] : []),
    // A page's release-channel note beside its title, where it is not an operation's (an operation the betas dropped)
    ...(p.channel ? [`channel: ${yaml(p.channel)}`] : []),
    // The meta description, the snippet a search result shows (scripts/docs-descriptions.mjs): an HTTP API page's leads
    // with its method and path, so it differs from its SDK reference page's
    `description: ${yaml(p.description)}`,
    // An explicit slug keeps the address exactly as written (Starlight would lower-case /errors/NOT_FOUND/)
    ...(p.slug ? [`slug: ${yaml(p.slug)}`] : ['tableOfContents: false', ...landing]),
    ...(next.length ? [`whatsNext: ${yaml(next)}`] : []),
    ...(nextNotes.length ? [`whatsNextNotes: ${yaml(nextNotes)}`] : []),
    // Its links to the product docs, as cards after "What's next" (src/components/WhatsNext.astro)
    ...(productLinks.has(p.slug) ? [`productLinks: ${yaml(productLinks.get(p.slug).links)}`] : []),
    `section: ${yaml(sectionLabel(p))}`,
    `pageType: ${p.metadata.pageType}`,
    `sinceVersion: ${p.metadata.sinceVersion}`,
    `resources: ${yaml(p.metadata.resources ?? [])}`,
    `integrations: ${yaml(p.metadata.integrations ?? [])}`,
    `operations: ${yaml(p.metadata.operations ?? [])}`,
    // An operation page's header strip (src/components/OperationHeader.astro): each SDK's call, the HTTP call and the
    // same operation in the HTTP API's reference
    // the same operation in the other reference: the API reference's page from the SDK reference, and back
    // An operation with no SDK method has no page in the SDK reference to link to (its header shows no SDK call either).
    ...(p.operation ? [`operation: ${yaml({ ...p.operation, other: p.kind === 'api' ? (noSdkMethod.has(p.operation.name) ? { label: '', link: '' } : { label: 'In the SDK reference', link: `/sdk/${kebab(p.operation.name)}/` }) : { label: 'In the API reference', link: `/api/${kebab(p.operation.name)}/` } })}`] : []),
    // The API reference's overview: its Workspace box (src/components/PageTitle.astro), and Scalar's old anchors
    // (#tag/documents/GET/v3/...), each sent on to its operation's page
    ...(p.server ? ['server: true'] : []),
    ...(p.apiAnchors ? [`apiAnchors: ${yaml(p.apiAnchors)}`] : []),
    '---',
    '',
  ].join('\n');
  fs.writeFileSync(file, `${fm}${body.trimEnd()}\n`);
}

// The sidebar, as topics (starlight-sidebar-topics): each topic is a section of the site with its own sidebar, and
// a page's topic is the one whose sidebar lists it. How the API works and Guides take the start pages named in
// TOPIC_START; every other start page (a new one included) is a topic of its own. Guides holds the guides, the SECTIONS and
// the app's guides. SDK reference holds the operations by SDK namespace, then the types and the error codes.
const bySlug = new Map(pages.map((p) => [p.slug, p]));
// Starlight puts the base in front of sidebar links itself
// The sidebar's Beta marker: a reference page whose own subject is beta-only, or any other page with something only a
// beta has (scripts/docs-releases.mjs sidebarBeta)
const hasBeta = sidebarBeta;
const link = (p, label = p.title) => ({ label, link: `/${p.slug ? `${p.slug}/` : ''}`, ...(hasBeta(p) ? { badge: BETA_MARKER } : {}) });
// A reference page's link (an operation, type or error code) stays on one line, cut with an ellipsis
// (src/styles/components.css), and carries its full name for the tooltip shown when it is cut (src/scripts/sidebar-cut.ts).
// The full name is the link's own text either way, so a screen reader reads all of it.
const refLink = (p, label = p.label ?? p.title) => ({ ...link(p, label), attrs: { 'data-ref': '', 'data-full': label } });
/** A sidebar entry whose label is code itself */
const codeLink = (item) => ({ ...item, attrs: { ...item.attrs, 'data-code-label': '' } });
/** An operation's or helper's sidebar entry: its label, and the tooltip scripts/docs-api.mjs entryTips gives it */
const opLink = (p, label) => {
  const base = refLink(p, label);
  return { ...base, attrs: { ...base.attrs, ...entryTips(p) } };
};
const TOPIC_START = {
  'how-the-api-works': ['authentication', 'streaming', 'pagination', 'retries', 'errors', 'telemetry'],
  guides: ['guides-in-the-app'],
};
const placed = new Set(Object.values(TOPIC_START).flat());
const startPagesOf = (slugs) => slugs.filter((s) => bySlug.has(s)).map((s) => bySlug.get(s));
const getStarted = [bySlug.get(''), ...startPagesOf(START.filter((s) => !placed.has(s))), ...pages.filter((p) => p.kind === 'pages' && p.slug !== '' && !START.includes(p.slug))];
// The operations and helpers by the client's groups, nested to any depth, with the building blocks last and collapsed
const sdkPageOf = (e) => pages.find((p) => p.kind === 'reference' && (e.op ? p.operation?.name === e.op.name : p.helper === e.helper.id));
const referenceGroups = [
  ...sidebarGroups(tree, (e) => { const p = sdkPageOf(e); return opLink(p, sidebarLabel(e.op?.name ?? e.helper.id, p.label ?? p.title)); }),
  // The operations the betas dropped, which the stable release still has (scripts/docs-reference.mjs)
  ...(pages.some((p) => p.removed) ? [{ label: 'Not in the betas', collapsed: true, items: pages.filter((p) => p.removed).map((p) => refLink(p)) }] : []),
  // What the SDKs return around the API's results (handles, scopes, streams, lists, requests, error classes)
  { label: 'SDK types', collapsed: true, items: pages.filter((p) => p.group === 'sdk-types').map((p) => refLink(p)) },
  // A type's or an error code's name is code, so its entry is in the code face (data-code-label); every other entry is
  // in the reading face
  { label: 'Types', collapsed: true, items: pages.filter((p) => p.kind === 'types').map((p) => codeLink(refLink(p))) },
  { label: 'Error codes', collapsed: true, items: pages.filter((p) => p.kind === 'errors').map((p) => codeLink(refLink(p))) },
];
const guidePages = pages.filter((p) => p.kind === 'guides');
const howItWorks = startPagesOf(TOPIC_START['how-the-api-works']);
// The start pages are topics of their own, a page each: the overview (the landing page), Getting started and How to
// integrate before the sections, the rest (the FAQ, the Changelog, and any new one) after them
const FIRST_TOPICS = ['', 'getting-started', 'how-to-integrate'];
// A one-page topic shows no list under the divider (scripts/docs-releases.mjs soleTopic)
const pageTopic = (p) => soleTopic(link(p, p.slug === '' ? 'Overview' : p.title));
const sidebar = [
  ...FIRST_TOPICS.map((s) => getStarted.find((p) => p.slug === s)).filter(Boolean).map(pageTopic),
  {
    label: 'Guides',
    link: link(guidePages[0] ?? sectionPages(SECTIONS[0], pages)[0]).link,
    icon: 'open-book',
    items: [
      ...guidePages.map((p) => link(p)),
      ...SECTIONS.map((s) => ({ label: s.label, items: sectionPages(s, pages).map((p) => link(p)) })),
      ...startPagesOf(TOPIC_START.guides).map((p) => link(p)),
    ],
  },
  { label: 'How the API works', link: link(howItWorks[0]).link, icon: 'puzzle', items: howItWorks.map((p) => link(p)) },
  { label: 'SDK reference', link: '/sdk/', icon: 'seti:json', badge: { text: 'Preview', variant: 'default' }, items: [link(bySlug.get('sdk'), 'Overview'), ...referenceGroups] },
];
const laterTopics = getStarted.filter((p) => !FIRST_TOPICS.includes(p.slug)).map(pageTopic);
// The HTTP API's reference: its overview, its operations by the SDK reference's groups, then shortcuts to the types and
// the error codes, which are the SDK reference's pages. The published OpenAPI document is beside the pages.
// The CLI's JSON Schema files (generated, like the OpenAPI document: docs/site/public/cli/ is ignored by git)
fs.rmSync(path.join(project, 'public/cli'), { recursive: true, force: true });
for (const [file, schema] of cliSchemaFiles) {
  fs.mkdirSync(path.dirname(path.join(project, 'public', file)), { recursive: true });
  fs.writeFileSync(path.join(project, 'public', file), JSON.stringify(schema, null, 2) + '\n');
}
fs.mkdirSync(path.join(project, 'public/api'), { recursive: true });
fs.writeFileSync(path.join(project, 'public/api/openapi.json'), JSON.stringify(openapi, null, 2) + '\n');
const apiTopic = {
  label: 'API reference',
  link: '/api/',
  icon: 'seti:json',
  items: [
    link(bySlug.get('api'), 'Overview'),
    // The same groups; the SDK helpers have no HTTP operation, so they are left out
    ...sidebarGroups(
      tree,
      (e) => { const p = e.op && pages.find((q) => q.kind === 'api' && q.operation?.name === e.op.name); return p ? opLink(p, sidebarLabel(e.op.name, p.label ?? p.title)) : null; },
      // An operation with no SDK method is no entry of the client tree: its page goes in its resource's group
      pages.filter((q) => q.kind === 'api' && noSdkMethod.has(q.operation?.name)).reduce((m, q) => m.set(q.group, [...(m.get(q.group) ?? []), opLink(q, sidebarLabel(q.operation.name, q.label ?? q.title))]), new Map()),
    ),
    // The types and error codes are the SDK reference's pages: shortcuts to them
    ...referenceGroups.filter((g) => g.label === 'Types' || g.label === 'Error codes'),
  ],
};
sidebar.push(apiTopic);
// The CLI (21.1): its start page, the hand-written pages by group (scripts/docs-cli.mjs CLI_SECTIONS), the command
// reference nested as the command tree is, with the hidden groups (the low-level building blocks, completion) last and
// collapsed, and the reference tables
{
  const cliHand = pages.filter((p) => p.kind === 'cli' && p.source !== TREE_FILE && p.slug !== 'cli');
  const generatedTables = pages.filter((p) => p.kind === 'cli' && p.source === TREE_FILE && !p.cliPath && p.slug !== 'cli/reference');
  const listed = new Set(CLI_SECTIONS.flatMap((s) => s.pages));
  const groups = CLI_SECTIONS.map((s) => {
    const own = [...cliHand, ...generatedTables].filter((p) => s.pages.includes(p.slug) || (s.prefix && p.slug.startsWith(s.prefix)));
    const ordered = [...own.filter((p) => s.pages.includes(p.slug)).sort((a, b) => s.pages.indexOf(a.slug) - s.pages.indexOf(b.slug)), ...own.filter((p) => !s.pages.includes(p.slug))];
    // A page in no group goes in the first
    if (s === CLI_SECTIONS[0]) ordered.push(...cliHand.filter((p) => !listed.has(p.slug) && !CLI_SECTIONS.some((x) => x.prefix && p.slug.startsWith(x.prefix))));
    return { label: s.label, items: ordered.map((p) => link(p)) };
  }).filter((g) => g.items.length);
  const refPages = pages.filter((p) => p.kind === 'cli' && p.cliPath);
  const children = (prefix) => refPages.filter((p) => p.cliPath.length === prefix.length + 1 && p.cliPath.slice(0, -1).join(' ') === prefix.join(' '));
  const entry = (p, depth) => {
    const kids = children(p.cliPath);
    const label = p.cliPath.join(' ');
    if (!kids.length) return codeLink(refLink(p, label));
    return { label, collapsed: true, items: [codeLink(refLink(p, label)), ...kids.map((k) => entry(k, depth + 1))] };
  };
  const top = children([]);
  const reference = {
    label: 'Command reference',
    items: [link(bySlug.get('cli/reference'), 'All commands'), ...top.filter((p) => !p.hidden).map((p) => entry(p, 0)), ...top.filter((p) => p.hidden).map((p) => entry(p, 0))],
  };
  const tablesAt = groups.findIndex((g) => g.label === 'Reference tables');
  groups.splice(tablesAt < 0 ? groups.length : tablesAt, 0, reference);
  const start = bySlug.get('cli');
  if (!start) fail('docs/cli/index.md', 'the CLI section has no start page');
  else sidebar.push({ label: 'CLI', link: '/cli/', icon: 'seti:shell', badge: { text: 'Preview', variant: 'default' }, items: [link(start, 'Overview'), ...groups] });
}
// The FAQ, the Changelog and any other start page, after the sections
sidebar.push(...laterTopics);
// A Beta marker on every entry of a group says nothing about any one of them: the group carries it once, and its
// entries none. Where every entry of a topic is beta-only (the CLI, before its first stable release), its index (the
// Overview) carries it alone. An entry keeps its own marker only beside entries a stable release has.
for (const topic of sidebar) if (topic.items) liftBeta(topic.items, { topic: true });
// No two entries side by side share a label, in any topic's sidebar (docs/site/test/sidebar.test.mjs checks the
// reference sidebars before the build)
(function distinct(items, where) {
  const labels = items.map((i) => i.label);
  for (const l of new Set(labels.filter((x, i) => labels.indexOf(x) !== i))) fail('the sidebar', `${where} lists "${l}" more than once`);
  for (const i of items) if (i.items) distinct(i.items, `${where} > ${i.label}`);
})(sidebar, 'the topics');
// The site's icons (src/generated/icons.css): Material Symbols Rounded (outlined, weight 400), the Caitlyn app's own set, for the sections
// and the sidebar's groups, and Simple Icons' monochrome logos for the languages on code blocks and the language tabs.
// Each is drawn in CSS as a mask filled with the text colour, 16px, so it is decorative (no text for a screen reader)
// and needs no script or icon font. The icon data comes from the installed Iconify sets; nothing is fetched.
const iconSet = (name) => JSON.parse(fs.readFileSync(path.join(project, `node_modules/@iconify-json/${name}/icons.json`), 'utf8'));
const ICON_SETS = { 'material-symbols': iconSet('material-symbols'), 'simple-icons': iconSet('simple-icons') };
const iconUrl = (id) => {
  const [prefix, name] = id.split(':');
  const set = ICON_SETS[prefix];
  const icon = set.icons[name] ?? set.icons[set.aliases?.[name]?.parent];
  if (!icon) throw new Error(`docs-build: no icon ${id}`);
  const w = icon.width ?? set.width ?? 24;
  const h = icon.height ?? set.height ?? 24;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${icon.body}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}")`;
};
const TOPIC_ICONS = { Overview: 'home-outline-rounded', 'Getting started': 'rocket-launch-outline-rounded', 'How to integrate': 'hub-outline-rounded', FAQ: 'help-outline-rounded', Changelog: 'update-rounded', Guides: 'menu-book-outline-rounded', 'How the API works': 'extension-outline-rounded', 'SDK reference': 'code-outline-rounded', 'API reference': 'api-outline-rounded', CLI: 'terminal-rounded' };
const GROUP_ICONS = {
  Conversations: 'chat-bubble-outline-rounded', Documents: 'description-outline-rounded', Uploads: 'upload-outline-rounded',
  Agents: 'smart-toy-outline-rounded', Versions: 'stacks-outline-rounded', 'Live history': 'history-rounded', Callers: 'badge-outline-rounded',
  Events: 'notifications-outline-rounded', 'Knowledge bases': 'library-books-outline-rounded', History: 'history-rounded', Me: 'badge-outline-rounded',
  Draft: 'edit-note-outline-rounded', Access: 'lock-outline-rounded', Fields: 'label-outline-rounded', Folders: 'folder-outline-rounded',
  Ingestion: 'upload-file-outline-rounded', 'Configuration options': 'tune-rounded', 'Layout-aware search': 'dashboard-outline-rounded',
  'Building blocks': 'construction-rounded',
  Types: 'data-object-outline-rounded', 'Error codes': 'warning-outline-rounded', 'Sign-in and identity': 'key-outline-rounded', Embed: 'web-outline-rounded',
  'Tools and connectors': 'power-outline-rounded',
  'Using the CLI': 'terminal-rounded', Recipes: 'receipt-long-outline-rounded', Automation: 'smart-toy-outline-rounded',
  'Command reference': 'account-tree-outline-rounded', 'Reference tables': 'table-rows-outline-rounded',
};
// Every code block's language and every tab group's label has an icon: Simple Icons' monochrome logo where the language
// or framework has one, a Material Symbols icon where it does not (text, HTTP). The build fails on one with no icon,
// so a new language or tab never shows an empty square.
const CODE_ICONS = {
  ts: 'simple-icons:typescript', typescript: 'simple-icons:typescript', tsx: 'simple-icons:react', js: 'simple-icons:javascript',
  javascript: 'simple-icons:javascript', jsx: 'simple-icons:react', python: 'simple-icons:python', py: 'simple-icons:python',
  go: 'simple-icons:go', rust: 'simple-icons:rust', rs: 'simple-icons:rust', sh: 'simple-icons:gnubash', bash: 'simple-icons:gnubash',
  shell: 'simple-icons:gnubash', html: 'simple-icons:html5', json: 'simple-icons:json', yaml: 'simple-icons:yaml', yml: 'simple-icons:yaml',
  toml: 'simple-icons:toml', markdown: 'simple-icons:markdown', md: 'simple-icons:markdown', apache: 'simple-icons:apache',
  nginx: 'simple-icons:nginx', php: 'simple-icons:php', http: 'material-symbols:http-rounded', text: 'material-symbols:notes-rounded',
  plaintext: 'material-symbols:notes-rounded', txt: 'material-symbols:notes-rounded',
};
const TAB_ICONS = {
  typescript: 'simple-icons:typescript', python: 'simple-icons:python', go: 'simple-icons:go', rust: 'simple-icons:rust',
  html: 'simple-icons:html5', react: 'simple-icons:react', 'next-js': 'simple-icons:nextdotjs', javascript: 'simple-icons:javascript',
  curl: 'simple-icons:gnubash', shell: 'simple-icons:gnubash', cli: 'material-symbols:terminal-rounded',
};
const LANGUAGE_ICONS = { typescript: 'typescript', python: 'python', go: 'go', rust: 'rust' };
const tabKey = (label) => label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
for (const p of pages) {
  let fence = false;
  for (const line of p.body.split('\n')) {
    const open = /^\s*```([A-Za-z0-9_+-]*)(.*)$/.exec(line);
    if (!open) continue;
    fence = !fence;
    if (!fence) continue;
    const lang = open[1] || 'plaintext';
    if (!CODE_ICONS[lang]) fail((p.source === 'the model' || p.source === 'the OpenAPI document') ? `${p.slug} (generated)` : p.source, `a \`${lang}\` code block has no icon: add it to CODE_ICONS in scripts/docs-build.mjs`);
    const tab = /(?:^|\s)tab="([^"]+)"/.exec(open[2])?.[1];
    if (tab && !TAB_ICONS[tabKey(tab)]) fail((p.source === 'the model' || p.source === 'the OpenAPI document') ? `${p.slug} (generated)` : p.source, `the "${tab}" tab has no icon: add it to TAB_ICONS in scripts/docs-build.mjs`);
  }
}
const topicKey = (label) => label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const iconRules = [];
const masked = (selector, id) => `${selector} {\n  display: inline-block;\n  -webkit-mask-image: ${iconUrl(id)};\n  mask-image: ${iconUrl(id)};\n}`;
for (const topic of sidebar) {
  const key = topicKey(topic.label);
  topic.attrs = { ...(topic.attrs ?? {}), 'data-topic': key };
  if (TOPIC_ICONS[topic.label]) iconRules.push(masked(`.starlight-sidebar-topics a[data-topic='${key}'] .starlight-sidebar-topics-icon::before`, `material-symbols:${TOPIC_ICONS[topic.label]}`));
  // A group's icon by its place in its section's sidebar (Starlight's groups take no attributes), nested groups included
  (function groupIcons(items, path) {
    items.forEach((item, i) => {
      if (!item.items) return;
      const at = `${path} > li:nth-child(${i + 1}) > details`;
      if (GROUP_ICONS[item.label]) iconRules.push(masked(`${at} > summary .group-label::before`, `material-symbols:${GROUP_ICONS[item.label]}`));
      groupIcons(item.items, `${at} > ul`);
    });
  })(topic.items, `.sidebar-content:has(a.starlight-sidebar-topics-current[data-topic='${key}']) ul.top-level`);
}
for (const [lang, icon] of Object.entries(CODE_ICONS)) {
  iconRules.push(masked(`.expressive-code:has(pre[data-language='${lang}']) figcaption .title::before`, icon));
}
for (const [key, icon] of Object.entries(TAB_ICONS)) iconRules.push(masked(`.lang-tab[data-lang='${key}']::before`, icon));
// The code panel's language menu shows its chosen language's logo (src/scripts/lang-tabs.ts sets data-value; before it
// runs, the site's language on <html data-lang>, TypeScript until one is chosen)
const PICKER_ICONS = { ...Object.fromEntries(Object.entries(LANGUAGE_ICONS).map(([k, v]) => [k, `simple-icons:${v}`])), curl: 'simple-icons:gnubash', cli: 'material-symbols:terminal-rounded' };
for (const [lang, icon] of Object.entries(PICKER_ICONS)) {
  iconRules.push(masked(`caitlyn-language-select[data-value='${lang}'] .caitlyn-lang-picker-icon, :root[data-lang='${lang}'] caitlyn-language-select:not([data-value]) .caitlyn-lang-picker-icon`, icon));
}
iconRules.push(masked(`:root:not([data-lang]) caitlyn-language-select:not([data-value]) .caitlyn-lang-picker-icon`, 'simple-icons:typescript'));
// Each language in the menu's open list, and the check on the chosen one
for (const [lang, icon] of Object.entries(PICKER_ICONS)) iconRules.push(masked(`.caitlyn-lang-option[data-value='${lang}'] .caitlyn-lang-option-icon`, icon));
iconRules.push(masked('.caitlyn-lang-option-check', 'material-symbols:check-rounded'));
// The SDK reference's member rows (scripts/docs-reference.mjs memberTree): where a group is sent, and a wire name
const UI_ICONS = { path: 'route-outline-rounded', query: 'search-rounded', header: 'subject-rounded', body: 'data-object-outline-rounded', events: 'stream-rounded', wire: 'swap-horiz-rounded', values: 'list-rounded', sdk: 'code-rounded' };
for (const [name, icon] of Object.entries(UI_ICONS)) iconRules.push(masked(`.caitlyn-icon[data-icon='${name}']`, `material-symbols:${icon}`));
// An operation page's example links (scripts/docs-reference.mjs) and the code panel's example buttons
// (src/components/OperationPanel.astro): the code icon, </>
iconRules.push(masked('.sl-markdown-content .caitlyn-example-list h3 > a::before, .caitlyn-op-panel-examples button::before', 'material-symbols:code-rounded'));
fs.writeFileSync(path.join(generated, 'icons.css'), `/* Generated by scripts/docs-build.mjs: the site's icons, as masks (src/styles/components.css draws them). */\n${iconRules.join('\n')}\n`);
fs.writeFileSync(path.join(generated, 'sidebar.json'), JSON.stringify(sidebar, null, 2) + '\n');
// Each page's breadcrumb trail for search results (src/generated/breadcrumbs.json, which src/route-middleware.ts gives
// each page as BreadcrumbList JSON-LD): the site, then the page's topic in the sidebar when the topic has an overview
// page of its own (SDK reference, API reference, CLI), then the page. A sidebar group is no step: it has no page. A page
// listed in two topics (a type, under both references) takes the first. The landing page has none.
const breadcrumbs = {};
{
  const step = (name, href) => ({ name, url: `${PROD_URL}${href}` });
  const home = step(SITE_TITLE, '/');
  for (const topic of sidebar) {
    const overview = topic.items?.[0]?.label === 'Overview' && topic.items[0].link === topic.link ? step(topic.label, topic.link) : null;
    const place = (href) => {
      const slug = href.replace(/^\/|\/$/g, '');
      const p = bySlug.get(slug);
      if (!slug || !p || breadcrumbs[slug]) return;
      breadcrumbs[slug] = [home, ...(overview && overview.url !== `${PROD_URL}${href}` ? [overview] : []), step(p.title, href)];
    };
    if (!topic.items) place(topic.link);
    (function walk(items) {
      for (const i of items ?? []) if (i.items) walk(i.items);
      else if (i.link) place(i.link);
    })(topic.items);
  }
  for (const p of pages) if (p.slug && !breadcrumbs[p.slug] && !p.removed) fail(p.source ?? p.slug, 'the page is in no topic of the sidebar, so it has no breadcrumb trail');
}
fs.writeFileSync(path.join(generated, 'breadcrumbs.json'), JSON.stringify(breadcrumbs, null, 2) + '\n');
// The SDK reference's old addresses, for astro.config.mjs's redirects
fs.writeFileSync(path.join(generated, 'redirects.json'), JSON.stringify(Object.fromEntries(moved), null, 2) + '\n');

// ---------------------------------------------------------------------------------------------- the build

if (invalid) {
  console.error(`docs-build: ${invalid} problems; fix them before publishing.`);
  process.exit(1);
}

fs.rmSync(out, { recursive: true, force: true });
// Astro caches rendered pages between builds and keeps a cached page's old stylesheet names when only the site's
// configuration changed, so every build starts without that cache.
for (const cache of ['node_modules/.astro', '.astro']) fs.rmSync(path.join(project, cache), { recursive: true, force: true });
execFileSync('npx', ['--no-install', 'astro', 'build'], {
  cwd: project,
  stdio: 'inherit',
  env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
});

// ------------------------------------------------------------------- Markdown copies, llms.txt, pages.json

const entries = [];
for (const p of pages) {
  const html = path.join(site, p.slug, 'index.html');
  if (!fs.existsSync(html)) fail(p.slug, `Starlight wrote no ${path.relative(root, html)}`);
  // An operation page's example titles link to their own headings (scripts/docs-reference.mjs headingId)
  else if (p.operation) {
    for (const [, id, href] of fs.readFileSync(html, 'utf8').matchAll(/<h3 id="([^"]*)"><a href="#([^"]*)"/g)) {
      if (id !== href) fail(`${p.slug} (generated)`, `the example link #${href} is not its heading's id, #${id}`);
    }
  }
  // Every header chip is a copy button (docs/site/src/scripts/chip-fit.ts fits it; none scrolls)
  if (p.operation && fs.existsSync(html)) {
    const built = fs.readFileSync(html, 'utf8');
    const codes = (built.match(/class="caitlyn-strip-code/g) ?? []).length;
    const chips = (built.match(/class="caitlyn-chip[" ][^>]*data-chip=|data-chip="[^"]*"[^>]*class="caitlyn-chip/g) ?? []).length;
    if (codes !== chips) fail(`${p.slug} (generated)`, `${codes - chips} of its header chips are not copy buttons`);
  }
  // Every tab strip has each language (or output) once, and a panel per tab (docs/site/src/plugins/remark-lang-tabs.mjs)
  if (fs.existsSync(html)) {
    for (const [group] of fs.readFileSync(html, 'utf8').matchAll(/<div class="lang-tabs"[\s\S]*?(?=<div class="lang-tabs"|$)/g)) {
      // language tabs carry data-lang, output tabs data-output (the same markup otherwise)
      const tabs = [...group.matchAll(/<button[^>]*class="lang-tab"[^>]*>/g)].map((m) => /data-(?:lang|output|install)="([^"]+)"/.exec(m[0])?.[1] ?? '(none)');
      const panels = (group.match(/class="lang-panel"/g) ?? []).length;
      if (new Set(tabs).size !== tabs.length) fail(p.slug || 'index', `a tab strip has a language twice: ${tabs.join(', ')}`);
      if (panels !== tabs.length) fail(p.slug || 'index', `a tab group has ${panels} panels for ${tabs.length} tabs`);
    }
  }
  // Every link in a response pane's return and raise lines names a built page
  if (p.operation && fs.existsSync(html)) {
    const built = fs.readFileSync(html, 'utf8');
    const lines = [...built.matchAll(/<span class="caitlyn-op-returns[^"]*"[\s\S]*?<\/p>/g)].map((m) => m[0]);
    if (!lines.length) fail(`${p.slug} (generated)`, 'its response pane says what no call returns');
    for (const line of lines) {
      for (const [, href, anchor] of line.matchAll(/href="([^"#]*)(?:#([^"]*))?"/g)) {
        const target = path.join(site, href, 'index.html');
        if (!fs.existsSync(target)) fail(`${p.slug} (generated)`, `the response pane links to ${href}, which is no built page`);
        else if (anchor && !fs.readFileSync(target, 'utf8').includes(`id="${anchor}"`)) fail(`${p.slug} (generated)`, `the response pane links to ${href}#${anchor}, which is no heading there`);
      }
    }
  }
  const mdPath = p.slug ? `${p.slug}.md` : 'index.md';
  const md = canonical(p);
  fs.mkdirSync(path.dirname(path.join(site, mdPath)), { recursive: true });
  fs.writeFileSync(path.join(site, mdPath), md);
  entries.push({ path: mdPath, url: `${PROD_URL}/${p.slug ? `${p.slug}/` : ''}`, title: p.title, metadata: p.metadata, page: p, markdown: md });
}
// The SDK reference's old Markdown addresses (/reference/x.md): static hosting cannot redirect a file, so each is a
// short Markdown page that names its new address, the Markdown counterpart of the HTML redirect pages.
for (const [from, to] of moved) {
  const p = pages.find((q) => `/${q.slug}/` === to);
  const file = path.join(site, `${from.replace(/^\/|\/$/g, '')}.md`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `# ${p?.title ?? to}\n\nThis page has moved to ${PROD_URL}${to.replace(/\/$/, '')}.md (the page itself: ${PROD_URL}${to}).\n`);
}
if (invalid) {
  console.error(`docs-build: ${invalid} problems.`);
  process.exit(1);
}

const mdUrl = (e) => `${PROD_URL}/${e.path}`;
// llms.txt (the docs kit's llmsTxt): each entry its page's Markdown copy with a line on what it covers. A hand-written
// page's is its own description, written to say what the page helps someone do; a generated page's is its first
// paragraph, the thing's own summary (its meta description's template would repeat "in the Caitlyn SDKs" down a list
// already headed SDK reference).
const coversLine = (p) => (p.handWritten ? p.description : description(p.body));
const entry = (e) => ({ title: e.title, url: mdUrl(e), description: coversLine(e.page) });
const section = (heading, list) => ({ heading, entries: list.map(entry) });
const kind = (k) => entries.filter((e) => e.page.kind === k);
const startOrder = (e) => (e.page.slug === '' ? -1 : START.includes(e.page.slug) ? START.indexOf(e.page.slug) : START.length);
const startPages = kind('pages').sort((a, b) => startOrder(a) - startOrder(b));
const llmsSections = [
  section('Start here', startPages),
  section('Guides', kind('guides')),
  ...SECTIONS.map((s) => section(s.label, sectionPages(s, entries.map((e) => e.page)).map((pg) => entries.find((e) => e.page === pg)))),
  section('SDK reference', kind('reference')),
  section('HTTP API reference', kind('api')),
  section('Types', kind('types')),
  {
    heading: 'CLI',
    entries: [
      { title: "The CLI's own index", url: `${PROD_URL}/cli/llms.txt`, description: 'every CLI page, the command reference included, each with a line on what it covers' },
      ...kind('cli').filter((e) => e.page.source !== TREE_FILE || e.page.slug === 'cli/reference').map(entry),
    ],
  },
  // The product docs at docs.caitlyn.ai, for the people who use Caitlyn, by their own llms.txt
  { heading: 'Product docs', entries: [{ title: 'Caitlyn docs', url: `${PRODUCT_DOCS}/llms.txt`, description: 'how to use, run and govern Caitlyn, for the people who use it: the index of docs.caitlyn.ai' }] },
  section('Optional', kind('errors')),
];
// The Changelog's entry lists the stable releases (its Markdown copy leaves the betas out): one line under it links
// the beta feed
if (releases.some((r) => r.beta)) {
  const changelog = llmsSections.flatMap((s) => s.entries).find((e) => e.url === `${PROD_URL}/changelog.md`);
  if (changelog) changelog.children = [{ title: "The betas' feed", url: `${PROD_URL}${CHANGELOG_BETA_FEED}`, description: 'every release, betas included (Atom)' }];
}
fs.writeFileSync(
  path.join(site, 'llms.txt'),
  llmsTxt({
    title: 'Caitlyn developer docs',
    summary: [
      'The Caitlyn v3 API and its SDKs: how to sign in, call the API, handle errors, retries, streams and pages,',
      'the reference for every operation, type and error code, and how to embed the chat, set up sign-in and connect MCP tools.',
      'Every page is also Markdown, at its address',
      'with `.md` in place of the trailing slash.',
    ],
    sections: llmsSections,
  }),
);
// The Changelog's Atom feed, at the address the page and every page's head name (docs/site/astro.config.mjs)
fs.writeFileSync(path.join(site, CHANGELOG_FEED), atomFeed(releases, pages, { base: PROD_URL, feed: CHANGELOG_FEED, errorCodes, codeOperations }));
fs.writeFileSync(path.join(site, CHANGELOG_BETA_FEED), atomFeed(releases, pages, { base: PROD_URL, feed: CHANGELOG_BETA_FEED, betas: true, errorCodes, codeOperations }));
// The CLI's own llms.txt (20.2), within its size budget
{
  const cliOrder = (list) => {
    const rank = (e) => (e.page.slug === 'cli' ? -1 : CLI_SECTIONS.findIndex((s) => s.pages.includes(e.page.slug) || (s.prefix && e.page.slug.startsWith(s.prefix))));
    return [...list].sort((a, b) => rank(a) - rank(b));
  };
  const files = llmsFiles(kind('cli'), { base: PROD_URL, describe: coversLine, order: cliOrder, noticeLine: cliBeta && cliLine });
  for (const problem of files.problems) fail('the CLI llms files', problem);
  fs.mkdirSync(path.join(site, 'cli'), { recursive: true });
  fs.writeFileSync(path.join(site, 'cli/llms.txt'), files.index);
}
// Every link in the llms.txt files is a Markdown copy the site publishes (or the other llms.txt, or a Changelog feed):
// what they index is read as Markdown, never as HTML (the docs kit's llmsLinkProblems)
for (const file of ['llms.txt', 'cli/llms.txt']) {
  for (const problem of llmsLinkProblems({ site, base: PROD_URL, file, allow: [CHANGELOG_FEED, CHANGELOG_BETA_FEED] })) fail(`/${file}`, problem);
}
fs.writeFileSync(
  path.join(out, 'pages.json'),
  // `live`: whether this is the live build (DOCS_LIVE); scripts/docs-kb-publish.mjs publishes only a live build's pages
  JSON.stringify({ live: isLive(), pages: entries.map(({ path: p, url, title, metadata }) => ({ path: p, url, title, metadata })) }, null, 2) + '\n',
);

// ----------------------------------------------------------------------------------- sitemap.xml, robots.txt

// The live build lists every page at its canonical address in a sitemap per section, which sitemap.xml indexes and
// robots.txt names. A page is dated when what it says last changed (datePages): its source's newest commit, kept until
// the page itself changes. Any other build (a preview) publishes no sitemap, and its pages carry noindex
// (scripts/docs-sitemap.mjs, docs/site/astro.config.mjs).
const live = isLive();
// What a generated page is made from: its data and the scripts that write it
const GENERATED_SOURCES = {
  'the model': ['model', 'docs/helpers.json', 'scripts/docs-model.mjs', 'scripts/docs-reference.mjs', 'scripts/docs-api.mjs'],
  'the OpenAPI document': ['model/openapi.json', 'scripts/docs-model.mjs', 'scripts/docs-api.mjs'],
  'the SDKs': ['typescript', 'python', 'go', 'rust', 'scripts/docs-api.mjs'],
};
const sourcePaths = (p) => GENERATED_SOURCES[p.source] ?? [p.source];
for (const e of entries) if (!sourcePaths(e.page).every((f) => fs.existsSync(path.join(root, f)))) fail(e.page.slug || 'index', `no source file for its sitemap date: ${sourcePaths(e.page).join(', ')}`);
const buildDate = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
// The live build dates each page by its source's newest commit: a shallow checkout is deepened until every source has
// one (scripts/git-history.mjs), and no further. A preview publishes no sitemap, so it needs no history for this.
if (live) {
  const h = gitHistory({ cwd: root });
  if (h.shallow() && !h.dated([...new Set(entries.map((e) => JSON.stringify(sourcePaths(e.page))))].map((g) => JSON.parse(g)))) console.warn('docs-build: deepening the history until every page source is dated failed; those it could not date get the build\'s date');
}
const { dates, dated } = lastModified(new Map(entries.map((e) => [e.page.source, sourcePaths(e.page)])), { cwd: root, fallback: buildDate });
// Starlight's own sitemap (@astrojs/sitemap: sitemap-index.xml and sitemap-0.xml) lists the same pages undated; the
// live build replaces it with its own, and no other build publishes one
for (const f of fs.readdirSync(site)) if (/^sitemap(-[\w]+)?\.xml$|^sitemap-dates\.json$/.test(f)) fs.rmSync(path.join(site, f));
// IndexNow: the pages that are new or changed against the live site, as the request docs:publish sends once they are
// live (build/docs/indexnow.json, beside the site, so never uploaded). Nothing changed, or nothing to compare with: no
// file, and no request.
const indexNowFile = path.join(site, '..', 'indexnow.json');
fs.rmSync(indexNowFile, { force: true });
if (live) {
  if (dated.size < dates.size) console.warn(`docs-build: git could not date ${dates.size - dated.size} of ${dates.size} page sources, so their sitemap lastmod is the build's date`);
  // What the live site recorded of each page (PAGE_DATES_FILE): a page that says what it said keeps its date
  let previous = null;
  try {
    const res = await fetch(`${PROD_URL}/${PAGE_DATES_FILE}`, { signal: AbortSignal.timeout(20000) });
    if (res.ok) previous = readPageDates(await res.text());
    if (!previous) console.warn(`docs-build: the live /${PAGE_DATES_FILE} ${res.ok ? 'is not one' : `answered ${res.status}`}, so every page is dated by its sources and IndexNow is told nothing`);
  } catch (err) {
    console.warn(`docs-build: the live /${PAGE_DATES_FILE} could not be read (${err.message}), so every page is dated by its sources and IndexNow is told nothing`);
  }
  const pageDates = datePages(entries.map((e) => ({ loc: e.url, hash: pageHash(e.title, e.markdown), sourceDate: dates.get(e.page.source) })), previous, buildDate);
  const sections = sitemapSections(pageDates);
  for (const s of sections) fs.writeFileSync(path.join(site, s.file), sitemapXml(s.urls));
  const index = sitemapIndexXml(sections, PROD_URL);
  fs.writeFileSync(path.join(site, 'sitemap.xml'), index);
  fs.writeFileSync(path.join(site, 'sitemap-index.xml'), index);
  fs.writeFileSync(path.join(site, PAGE_DATES_FILE), pageDatesJson(pageDates));
  const kept = previous ? pageDates.filter((d) => previous[d.loc]?.lastmod === d.lastmod).length : 0;
  console.log(`docs-build: sitemap.xml indexes ${sections.map((s) => `${s.file} (${s.urls.length})`).join(', ')}; ${kept} of ${pageDates.length} pages kept their date`);
  const urls = indexNowUrls(previous, pageDates);
  if (urls.length) fs.writeFileSync(indexNowFile, JSON.stringify(indexNowBody(urls, PROD_URL)) + '\n');
  console.log(`docs-build: ${urls.length} new or changed pages for IndexNow`);
}
fs.writeFileSync(path.join(site, 'robots.txt'), robotsTxt({ live, base: PROD_URL }));
// Every built page says what the build is (indexed when live, noindex otherwise), its structured data names the site
// or runs its breadcrumb trail to the page, and the home page's title is its own (docs/kit/src/seo/built-pages.mjs,
// docs/site/src/route-middleware.ts)
for (const [file, problem] of builtPageProblems({ site, live, liveUrl: PROD_URL, siteTitle: SITE_TITLE, homeTitle: HOME_TITLE })) fail(file, problem);
// The way across to the product docs: the top bar's switch and the mobile menu on the home page and every linked page,
// and each linked page's cross-site cards, one per productLinks address (scripts/docs-product-links.mjs)
for (const [file, problem] of builtProductLinkProblems(site, productLinks)) fail(file, problem);
if (invalid) {
  console.error(`docs-build: ${invalid} problems.`);
  process.exit(1);
}

const counts = ['pages', 'guides', ...SECTIONS.map((s) => s.dir), 'reference', 'api', 'types', 'errors', 'cli'].map((k) => `${entries.filter((e) => e.page.kind === k).length} ${k === 'pages' ? 'start pages' : k}`);
console.log(`docs-build: ${entries.length} pages (${counts.join(', ')}) in build/docs/site, each with its Markdown copy; llms.txt and /cli/llms.txt; ${live ? `the live build: sitemaps (${dated.size === dates.size ? 'every source dated by git' : `${dated.size} of ${dates.size} sources dated by git, the rest by the build`})` : 'a preview build: no sitemap, every page noindex'}; release ${release}`);
