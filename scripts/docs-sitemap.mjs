// What the developer site tells search engines (scripts/docs-build.mjs writes it). The live build (build.caitlyn.ai)
// publishes a sitemap per section, every page at its canonical address with the date it last changed, sitemap.xml to
// index them, and a robots.txt that names it. Every other build, a merge request's preview above all, is a copy of the
// site on another host: it publishes no sitemap, its robots.txt names none, and every page carries noindex (docs/site/astro.config.mjs), so a
// preview never competes with the live pages in search results.
//
// A build is the live one only when DOCS_LIVE is "on", which .gitlab-ci.yml sets for docs:build on the default branch
// and on a release's v* tag, and nowhere else. A build that does not say is treated as a preview: forgetting the
// variable hides a build from search engines rather than advertising a preview.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const LIVE_URL = 'https://build.caitlyn.ai';

/** The site's name: Starlight's title, the first step of every breadcrumb trail and the WebSite JSON-LD's name. */
export const SITE_TITLE = 'Caitlyn developer docs';

/** The end of every page's title but the home page's (docs/site/src/route-middleware.ts). */
export const TITLE_SUFFIX = '| Caitlyn docs';

/** What sets a page's title apart from its twin of the same name: an HTTP API page from its SDK reference page, a CLI
 * recipe from its guide. `slug` is the page's address without its slashes. */
export const twinMarker = (slug) => (/^api\/./.test(slug) ? ' (HTTP API)' : /^cli\/recipes\/./.test(slug) ? ' (CLI)' : '');

/** A meta description, at most 160 characters, the longest a search result shows: whole sentences when they come to
 * at least 100 characters, else the text cut at a word with an ellipsis. */
export function metaDescription(text) {
  if (text.length <= 160) return text;
  const sentences = text.match(/[^.!?]+[.!?]+(?=\s|$)/g) ?? [];
  let out = '';
  for (const s of sentences) {
    if ((out + s).trim().length > 160) break;
    out += s;
  }
  out = out.trim();
  return out.length >= 100 ? out : `${text.slice(0, 157).replace(/\s+\S*$/, '').replace(/[,;:]$/, '')}…`;
}

/** The home page's title in a browser tab and a search result (docs/site/src/route-middleware.ts). */
export const HOME_TITLE = `${SITE_TITLE}: the v3 API, SDKs and CLI`;

/** Is this the live build (DOCS_LIVE=on)? */
export const isLive = (env = process.env) => env.DOCS_LIVE === 'on';

/** The robots meta tag's content for every page of the build. */
export const robotsMeta = (live) => (live ? 'index, follow' : 'noindex, nofollow');

const xml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** A sitemap of `urls`, each { loc, lastmod } (lastmod an ISO 8601 date or date-time). */
export function sitemapXml(urls) {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((u) => `  <url><loc>${xml(u.loc)}</loc><lastmod>${xml(u.lastmod)}</lastmod></url>`),
    '</urlset>',
    '',
  ].join('\n');
}

/** The sections the live sitemap is split into, one sitemap each, so Search Console counts what it indexed of each.
 * A page belongs to the section its address starts with; every other page (the start pages, guides, embed, sign-in,
 * tools) to `guides`. */
export const SITEMAP_SECTIONS = ['guides', 'sdk', 'api', 'cli', 'errors'];
export const sitemapSection = (loc) => {
  const first = new URL(loc).pathname.split('/')[1];
  return SITEMAP_SECTIONS.includes(first) && first !== 'guides' ? first : 'guides';
};
export const sectionFile = (name) => `sitemap-${name}.xml`;

/** The section sitemaps for `urls` (each { loc, lastmod }): [{ name, file, urls, lastmod }], in SITEMAP_SECTIONS'
 * order, a section with no pages left out. A section's lastmod is its newest page's. */
export function sitemapSections(urls) {
  return SITEMAP_SECTIONS.map((name) => {
    const list = urls.filter((u) => sitemapSection(u.loc) === name);
    const lastmod = list.reduce((a, u) => (!a || Date.parse(u.lastmod) > Date.parse(a) ? u.lastmod : a), '');
    return { name, file: sectionFile(name), urls: list, lastmod };
  }).filter((s) => s.urls.length);
}

/** sitemap.xml: the index of the section sitemaps, each with its newest page's date. */
export function sitemapIndexXml(sections, base = LIVE_URL) {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...sections.map((s) => `  <sitemap><loc>${xml(`${base}/${s.file}`)}</loc><lastmod>${xml(s.lastmod)}</lastmod></sitemap>`),
    '</sitemapindex>',
    '',
  ].join('\n');
}

/** What the live build records of each page, published at the site's root, so the next live build can tell which pages
 * changed: { pages: { <loc>: { hash, lastmod } } }. */
export const PAGE_DATES_FILE = 'sitemap-dates.json';

/** A page's content hash: its title and its Markdown copy without the front matter, which carries metadata such as
 * the version a page appeared in, not what a reader sees. */
export const pageHash = (title, markdown) =>
  createHash('sha256').update(`${title}\n${markdown.replace(/^---\n[\s\S]*?\n---\n/, '')}`).digest('hex');

/**
 * Each page's sitemap date, by what it says rather than by when its sources last changed: a generated page shares its
 * sources (the model, the generators) with hundreds of others, and a commit to them dates them all, though most say
 * the same as before. Search engines trust lastmod only while it is right.
 *
 * `built`: [{ loc, hash, sourceDate }], sourceDate the newest commit to the page's sources. `previous`: the live
 * PAGE_DATES_FILE's `pages`, or null. A page that hashes as it did keeps its date. A changed or new page takes its
 * sourceDate, unless that is no later than the date it had: then what changed it is outside its sources (a shared
 * component, say), and it takes `now`, the build's date. With no `previous`, every page takes its sourceDate.
 * Returns [{ loc, hash, lastmod }].
 */
export function datePages(built, previous, now) {
  return built.map(({ loc, hash, sourceDate }) => {
    const prev = previous?.[loc];
    if (prev && prev.hash === hash) return { loc, hash, lastmod: prev.lastmod };
    const lastmod = prev && !(Date.parse(sourceDate) > Date.parse(prev.lastmod)) ? now : sourceDate;
    return { loc, hash, lastmod };
  });
}

/** The PAGE_DATES_FILE body for `dated` (datePages' result). */
export const pageDatesJson = (dated) => JSON.stringify({ pages: Object.fromEntries(dated.map((d) => [d.loc, { hash: d.hash, lastmod: d.lastmod }])) }) + '\n';

/** The `pages` of a PAGE_DATES_FILE body, or null if it is not one. */
export function readPageDates(text) {
  try {
    const pages = JSON.parse(text)?.pages;
    return pages && typeof pages === 'object' && !Array.isArray(pages) ? pages : null;
  } catch {
    return null;
  }
}

/** robots.txt: the live build names its sitemap; any other build names none. Crawlers stay allowed on a preview, so
 * they can read the noindex each of its pages carries (a disallowed page can still be listed, from links to it).
 * sitemap.xml is the index of the section sitemaps; sitemap-index.xml, the address each page's <link rel="sitemap">
 * names (Starlight's), is a copy of it. */
export function robotsTxt({ live, base = LIVE_URL }) {
  return ['User-agent: *', 'Allow: /', ...(live ? ['', `Sitemap: ${base}/sitemap.xml`] : []), ''].join('\n');
}

/**
 * The date each source last changed, from its newest commit (`git log -1 --format=%cI -- <paths>`). `sources` maps a
 * key to the repository paths behind it. A key git cannot date (no repository, as in a container that sees a worktree
 * without its .git directory, paths no commit touches, or only the shallow edge of a checkout's history) gets
 * `fallback`, the build's own date-time; `dated` says
 * which keys came from git.
 */
export function lastModified(sources, { cwd, fallback, git = gitDate }) {
  const dates = new Map();
  const dated = new Set();
  for (const [key, paths] of sources) {
    const d = git(paths, cwd);
    dates.set(key, d ?? fallback);
    if (d) dated.add(key);
  }
  return { dates, dated };
}

function gitDate(paths, cwd) {
  try {
    const out = execFileSync('git', ['log', '-1', '--format=%H %cI', '--', ...paths], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    if (!out) return null;
    const [hash, date] = out.split(' ');
    // A shallow checkout's oldest commit stands in for all the history behind it: it dates nothing
    const shallowFile = execFileSync('git', ['rev-parse', '--git-path', 'shallow'], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    const edge = path.resolve(cwd, shallowFile);
    if (fs.existsSync(edge) && fs.readFileSync(edge, 'utf8').split('\n').includes(hash)) return null;
    return date;
  } catch {
    return null;
  }
}

/** IndexNow (indexnow.org; Bing, Yandex, Seznam, Naver and others share what any one is told): the site's key, public by
 * design, served at the site's root as <key>.txt (docs/site/public), which proves the site sent the list. */
export const INDEXNOW_KEY = '1e98444465a125d1c7b71a3f23413464';

/** The pages to tell IndexNow about: those in `dated` (datePages' result) that `previous` (the live PAGE_DATES_FILE's
 * `pages`) lacks, or dates otherwise. With nothing to compare with, none: that publish leaves the crawlers to the
 * sitemap. IndexNow takes at most 10,000 in one request. */
export function indexNowUrls(previous, dated) {
  if (!previous) return [];
  return dated.filter((d) => previous[d.loc]?.lastmod !== d.lastmod).map((d) => d.loc).slice(0, 10000);
}

/** The IndexNow request body for `urls`. */
export const indexNowBody = (urls, base = LIVE_URL) => ({ host: new URL(base).host, key: INDEXNOW_KEY, keyLocation: `${base}/${INDEXNOW_KEY}.txt`, urlList: urls });
