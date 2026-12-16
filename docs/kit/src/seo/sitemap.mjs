// What a Caitlyn docs site tells search engines; a site's build writes it. The live build (the site at its own host)
// publishes a sitemap per section, every page at its canonical address with the date it last changed, sitemap.xml to
// index them, and a robots.txt that names it. Every other build, a merge request's preview above all, is a copy of the
// site on another host: it publishes no sitemap, its robots.txt names none, and every page carries noindex (robotsMeta, in the site's Astro head), so a
// preview never competes with the live pages in search results.
//
// A build is the live one only when DOCS_LIVE is "on", which the site's CI sets for the build that publishes, and
// nowhere else. A build that does not say is treated as a preview: forgetting the
// variable hides a build from search engines rather than advertising a preview.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

/** The shortest and longest a page's meta description may be, in characters. A search result shows about 160, and
 * Bing asks for 150 to 160; 110 is the floor a page's one complete line can meet without padding. */
export const DESCRIPTION_MIN = 110;
export const DESCRIPTION_MAX = 160;

const chars = (text) => [...text].length;

/** What is wrong with `text` as a page's meta description, or null when nothing is: none at all, outside `min` to `max`
 * characters (DESCRIPTION_MIN and DESCRIPTION_MAX unless given), or with spaces at its ends or doubled. */
export function descriptionProblem(text, { min = DESCRIPTION_MIN, max = DESCRIPTION_MAX } = {}) {
  if (typeof text !== 'string' || !text.trim()) return 'it has no meta description';
  const n = chars(text);
  if (n < min) return `its meta description is ${n} characters, under ${min}: "${text}"`;
  if (n > max) return `its meta description is ${n} characters, over ${max}: "${text}"`;
  if (text !== text.trim() || /\s\s/.test(text)) return `its meta description has stray spaces: "${text}"`;
  return null;
}

/**
 * A template's description: `candidates` are its forms, fullest first, each shorter or plainer than the one before. The
 * first that is `min` to `max` characters; else the first that is at most `max` (too short, which descriptionProblem
 * then names); else the shortest. A form is never cut: a template shortens by choosing a shorter form. `accept` passes
 * over a form the site would refuse for anything but its length (two colons, a dash), so a later form that is fine is
 * taken; when it accepts none, every form is considered, for the site's check to name the problem.
 */
export function fitDescription(candidates, { min = DESCRIPTION_MIN, max = DESCRIPTION_MAX, accept = () => true } = {}) {
  const all = candidates.filter(Boolean).map((c) => c.replace(/\s+/g, ' ').trim());
  const accepted = all.filter((c) => accept(c));
  const forms = accepted.length ? accepted : all;
  return forms.find((c) => chars(c) >= min && chars(c) <= max) ?? forms.find((c) => chars(c) <= max) ?? forms.reduce((a, c) => (chars(c) < chars(a) ? c : a), forms[0] ?? '');
}

/** `text`'s sentences, in order and together the whole text: each ends at a full stop, question or exclamation mark
 * and a space, so "caitlyn.list()" stays inside one, and so does "e.g.", "i.e.", "etc." or "approx.". The next one may
 * start with a letter of any language, a digit, a quote, a bracket, code, a link or emphasis. */
export const sentences = (text) =>
  text
    .trim()
    .split(/(?<=[.!?])(?<!\b(?:e\.g|i\.e|vs|etc|approx)\.)\s+(?=[\p{L}0-9"'(`[*])/u)
    .filter(Boolean);

/** The whole sentences at the start of `text` that come to at most `max` characters; '' when the first is longer. */
export function sentencesWithin(text, max) {
  let out = '';
  for (const s of sentences(text)) {
    const next = out ? `${out} ${s}` : s;
    if (chars(next) > max) break;
    out = next;
  }
  return out;
}

/** A meta description, at most 160 characters, the longest a search result shows: whole sentences when they come to
 * at least 100 characters, else the text cut at a word with an ellipsis. For text not written to length; a page's own
 * description is checked with descriptionProblem instead. */
export function metaDescription(text) {
  if (text.length <= 160) return text;
  const out = sentencesWithin(text, 160);
  return out.length >= 100 ? out : `${text.slice(0, 157).replace(/\s+\S*$/, '').replace(/[,;:]$/, '')}…`;
}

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

/** The section a page belongs to in the live sitemap: the first segment of its address when that is one of
 * `sections`, else `fallback` (the first section unless given), so Search Console counts what it indexed of each. */
export const sitemapSection = (loc, sections, fallback = sections[0]) => {
  const first = new URL(loc).pathname.split('/')[1];
  return sections.includes(first) && first !== fallback ? first : fallback;
};
export const sectionFile = (name) => `sitemap-${name}.xml`;

/** The section sitemaps for `urls` (each { loc, lastmod }): [{ name, file, urls, lastmod }], in `sections`' order, a
 * section with no pages left out. A section's lastmod is its newest page's. */
export function sitemapSections(urls, sections, fallback = sections[0]) {
  return sections.map((name) => {
    const list = urls.filter((u) => sitemapSection(u.loc, sections, fallback) === name);
    const lastmod = list.reduce((a, u) => (!a || Date.parse(u.lastmod) > Date.parse(a) ? u.lastmod : a), '');
    return { name, file: sectionFile(name), urls: list, lastmod };
  }).filter((s) => s.urls.length);
}

/** sitemap.xml: the index of the section sitemaps, each with its newest page's date. */
export function sitemapIndexXml(sections, base) {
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
export function robotsTxt({ live, base }) {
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

/** The pages to tell IndexNow about: those in `dated` (datePages' result) that `previous` (the live PAGE_DATES_FILE's
 * `pages`) lacks, or dates otherwise. With nothing to compare with, none: that publish leaves the crawlers to the
 * sitemap. IndexNow takes at most 10,000 in one request. */
export function indexNowUrls(previous, dated) {
  if (!previous) return [];
  return dated.filter((d) => previous[d.loc]?.lastmod !== d.lastmod).map((d) => d.loc).slice(0, 10000);
}

/** The IndexNow request body for `urls` (indexnow.org; Bing, Yandex, Seznam, Naver and others share what any one is
 * told). `key` is the site's key, public by design, served at the site's root as <key>.txt, which proves the site sent
 * the list. */
export const indexNowBody = (urls, base, key) => ({ host: new URL(base).host, key, keyLocation: `${base}/${key}.txt`, urlList: urls });
