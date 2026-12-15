// A hand-written page's links to the product docs at docs.caitlyn.ai, the pages that explain to the people who use
// Caitlyn what the page covers for developers (docs/README.md, "Links to the product docs"). They mirror the product
// docs' `developerLinks`, in the same form: front matter `productLinks`, each item "<address> <title>", as a YAML list
// or on one line separated by " | ". The title is optional: each card shows the live page's own title, from
// docs.caitlyn.ai's llms.txt, and the one here is only what it falls back to. An item with ": " in its title is quoted,
// as YAML needs. They are the page's, not the knowledge base's: scripts/docs-guides.mjs takes them out of its metadata,
// and the page shows them as cards under "What's next" (docs/site/src/components/WhatsNext.astro).
//
// Every address must be an https page on docs.caitlyn.ai, each page linked once, and a page lists at most
// MAX_PRODUCT_LINKS (checked as the page is read). Each must also be a page the live site has: the docs build reads
// docs.caitlyn.ai's sitemap and llms.txt, fails on an address the sitemap doesn't list, and gives each card its page's
// title from llms.txt. A title here that differs only warns, so a page renamed there never stops an unrelated pipeline.
// Each fetch is tried three times. When the sitemap still can't be read, the live build (DOCS_LIVE=on without a tag, as
// every main pipeline's docs:build is) fails, and any other (a release's tag, a merge request, cli:agent-eval:nightly's
// own build, `make docs`) warns and leaves the check out. When llms.txt can't be read, every build only warns and shows
// the titles written here (settleProductLinks).

import fs from 'node:fs';
import path from 'node:path';

export const PRODUCT_DOCS = 'https://docs.caitlyn.ai';
const HOST = new URL(PRODUCT_DOCS).host;
/** The most product docs links a page may list: the cards lay out four as two rows of two, and more would bury the page's own "What's next" */
export const MAX_PRODUCT_LINKS = 4;

/** The items as written: each list item, or the one-line form as a whole. */
const written = (value) => (value === undefined || value === '' ? [] : Array.isArray(value) ? value : [value]).map((v) => String(v).trim());
const items = (value) =>
  value === undefined || value === '' ? [] : Array.isArray(value) ? value : unquote(String(value).trim()).split('|').map((s) => s.trim()).filter(Boolean);
/** Whether `s` is a YAML quoted scalar. */
const quoted = (s) => /^"(.*)"$/s.test(s) || /^'(.*)'$/s.test(s);

/** `s` without its quotes, when it is a YAML double- or single-quoted scalar ("…\"…" or '…''…'). */
const unquote = (s) => (/^"(.*)"$/s.test(s) ? s.slice(1, -1).replace(/\\(["\\])/g, '$1') : /^'(.*)'$/s.test(s) ? s.slice(1, -1).replaceAll("''", "'") : s);

/**
 * A page's productLinks: { links: [{ url, title }], problems }. The landing page (`landing`) may have none: it opens
 * with its hero and has no "What's next" to show them in, so it names the product docs in its own text.
 */
export function parseProductLinks(value, { landing = false } = {}) {
  const links = [];
  const problems = [];
  if (landing && value !== undefined) return { links, problems: [`productLinks: the landing page has no "What's next" to show them in; name the product docs in its text instead`] };
  // Unquoted, an item with ": " in it is a key and value to YAML, not the text this reads: every other reader of the
  // page (an editor, a linter, the Markdown copy's consumers) would see a mapping
  for (const w of written(value)) if (!quoted(w) && /:\s/.test(w)) problems.push(`productLinks: ${w} has ": " in it, which YAML reads as a key and a value; put the item in double quotes`);
  for (const item of items(value)) {
    // A YAML list item may be quoted (it must be when its title has ": ")
    const text = unquote(String(item).trim());
    const url = text.split(/\s+/)[0];
    const title = text.slice(url.length).trim();
    let u = null;
    try {
      u = new URL(url);
    } catch {
      u = null;
    }
    if (!u || u.protocol !== 'https:' || u.host !== HOST) problems.push(`productLinks: ${url} is not on ${PRODUCT_DOCS}`);
    else if (u.search || !u.pathname.endsWith('/')) problems.push(`productLinks: ${url} is not a page's address (${PRODUCT_DOCS}/<path>/)`);
    // The address as the URL parser writes it (a host's case and a default port dropped), so the sitemap check and the
    // cards compare like with like
    else if (links.some((l) => l.url === u.href)) problems.push(`productLinks: ${url} is listed twice`);
    // One card per page: a second link to another of its headings would show the same title twice
    else if (links.some((l) => l.url.split('#')[0] === u.href.split('#')[0])) problems.push(`productLinks: ${url} links ${u.href.split('#')[0]} again; link each page once`);
    else links.push(title ? { url: u.href, title } : { url: u.href });
  }
  if (links.length > MAX_PRODUCT_LINKS) problems.push(`productLinks: lists ${links.length} pages, more than ${MAX_PRODUCT_LINKS}; keep the ${MAX_PRODUCT_LINKS} closest matches`);
  return { links, problems };
}

/** The <loc> addresses in a sitemap or a sitemap index. */
export const sitemapLocs = (xml) => [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1].replaceAll('&amp;', '&'));

/**
 * `fetchImpl(url)`'s text, trying again on a network error, a timeout or a 5xx, 408 or 429 answer: `attempts` tries in all,
 * waiting `delay` ms, then twice that, between them. Any other answer (a 404) fails at once. Throws the last error.
 */
export async function fetchText(url, { fetchImpl = fetch, attempts = 3, delay = 1000, timeout = 20000 } = {}) {
  let last;
  for (let i = 0; i < attempts; i++) {
    if (i) await new Promise((r) => setTimeout(r, delay * 2 ** (i - 1)));
    try {
      const res = await fetchImpl(url, { signal: AbortSignal.timeout(timeout) });
      if (res.ok) return await res.text();
      last = new Error(`${url} answered ${res.status}`);
      if (res.status < 500 && res.status !== 408 && res.status !== 429) break;
    } catch (err) {
      last = new Error(`${url}: ${err.message}`);
    }
  }
  throw last;
}

/**
 * Every page the live docs.caitlyn.ai lists in its sitemap, as a Set of addresses: sitemap.xml indexes a sitemap per
 * topic, read together (only those on docs.caitlyn.ai), each fetch tried again on a passing failure (fetchText).
 * Throws when any of them still can't be read.
 */
export async function productDocsPages({ base = PRODUCT_DOCS, ...options } = {}) {
  const index = await fetchText(`${base}/sitemap.xml`, options);
  const host = new URL(base).host;
  const pages = new Set();
  if (/<sitemapindex[\s>]/.test(index)) {
    const topics = sitemapLocs(index).filter((loc) => new URL(loc).host === host);
    for (const xml of await Promise.all(topics.map((loc) => fetchText(loc, options)))) for (const page of sitemapLocs(xml)) pages.add(page);
  } else for (const page of sitemapLocs(index)) pages.add(page);
  if (!pages.size) throw new Error(`${base}/sitemap.xml lists no pages`);
  return pages;
}

/**
 * Every live product docs page's own title, from docs.caitlyn.ai's llms.txt: a Map of each page's address
 * (https://docs.caitlyn.ai/<path>/) to its title. Its entries link each page's Markdown copy (<path>.md, the home page's
 * index.md). Throws when it can't be read or lists nothing.
 */
export async function productDocsTitles({ base = PRODUCT_DOCS, ...options } = {}) {
  const text = await fetchText(`${base}/llms.txt`, options);
  const titles = new Map();
  for (const [, title, md] of text.matchAll(/^\s*- \[(.+?)\]\((https:\/\/[^)\s]+?)\.md\)/gm)) {
    if (!md.startsWith(`${base}/`)) continue;
    titles.set(md === `${base}/index` ? `${base}/` : `${md}/`, title);
  }
  if (!titles.size) throw new Error(`${base}/llms.txt lists no pages`);
  return titles;
}

/**
 * Whether a build that can't read the product docs' sitemap fails (an llms.txt that can't be read never fails one):
 * only the live build (DOCS_LIVE=on without a tag). docs:build sets DOCS_LIVE on every main pipeline, whatever started it (a push, a schedule, the app's
 * trigger), so each of those fails. A release's tag build warns instead, so another site's outage never holds up a
 * release's docs; so does every build without DOCS_LIVE (a merge request's, cli:agent-eval:nightly's own build,
 * `make docs`).
 */
export const sitemapFailureFails = (env = process.env) => env.DOCS_LIVE === 'on' && !env.CI_COMMIT_TAG;

/**
 * A page's links checked against the live site, its pages (`known`, from productDocsPages) and their titles (`titles`,
 * from productDocsTitles): { links: [{ url, title }], problems, warnings }. Each link takes its page's live title (a
 * heading's link too: the page's title, not the heading's), else the one written here. A page the sitemap doesn't list,
 * or one with no title either way, is a problem; a title here that differs from the live one only warns.
 */
export function resolveProductLinks(links, known, titles = new Map()) {
  const resolved = [];
  const problems = [];
  const warnings = [];
  for (const l of links) {
    const page = l.url.split('#')[0];
    const live = titles.get(page);
    if (!known.has(page)) problems.push(`productLinks: ${l.url} is not a page on the live ${HOST} (not in its sitemap)`);
    else if (!live && !l.title) problems.push(`productLinks: ${l.url} has no title here, and the live ${HOST}'s llms.txt gives it none`);
    else {
      if (live && l.title && l.title !== live) warnings.push(`productLinks: ${l.url} is titled "${l.title}" here, but its live page is titled "${live}"; the card shows the live title (update the title here, or drop it)`);
      resolved.push({ url: l.url, title: live ?? l.title });
    }
  }
  return { links: resolved, problems, warnings };
}

/** A page's links when the sitemap can't be read: each with its live title, else the one written here, else its address. */
export const unresolvedProductLinks = (links, titles = new Map()) => links.map((l) => ({ url: l.url, title: titles.get(l.url.split('#')[0]) ?? l.title ?? l.url }));

/**
 * Every page's links (`entries`, each { links, file }, its links replaced by the ones to show) checked against what was
 * read from the live site: `pages` and `titles`, Promise.allSettled's results for productDocsPages and
 * productDocsTitles. Returns { fails: [[where, problem]], warnings }. A sitemap that can't be read fails as
 * sitemapFailureFails says (else it warns and the links go unchecked); an llms.txt that can't be read only warns, and
 * the cards show the titles written here, a link with no title anywhere failing.
 */
export function settleProductLinks(entries, [pages, titles], env = process.env) {
  const fails = [];
  const warnings = [];
  const live = titles.status === 'fulfilled' ? titles.value : new Map();
  if (titles.status === 'rejected') warnings.push(`${PRODUCT_DOCS}'s llms.txt could not be read (${titles.reason?.message}), so the cards show the titles their pages give`);
  if (pages.status === 'rejected') {
    const problem = `${PRODUCT_DOCS}'s sitemap could not be read (${pages.reason?.message}), so the links to the product docs are unchecked`;
    if (sitemapFailureFails(env)) fails.push(['the product docs', problem]);
    else warnings.push(problem);
    for (const entry of entries) entry.links = unresolvedProductLinks(entry.links, live);
    return { fails, warnings };
  }
  for (const entry of entries) {
    const { links, problems, warnings: own } = resolveProductLinks(entry.links, pages.value, live);
    fails.push(...problems.map((problem) => [entry.file, problem]));
    warnings.push(...own.map((warning) => `${entry.file}: ${warning}`));
    entry.links = links;
  }
  return { fails, warnings };
}

// Reading built HTML by class token, whatever the attributes' order and whatever other classes (a scoped astro-…
// class) an element carries
const attr = (tag, name) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];
const hasClass = (tag, cls) => (attr(tag, 'class') ?? '').split(/\s+/).includes(cls);
/** The opening tags of `name` elements in `html` with the class `cls`. */
const tagsWith = (html, name, cls) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'g'))].map((m) => m[0]).filter((t) => hasClass(t, cls));
/** The first `name` element with the class `cls`, from its opening tag to its first closing tag ('' when none). */
function elementWith(html, name, cls) {
  const tag = tagsWith(html, name, cls)[0];
  if (!tag) return '';
  const at = html.indexOf(tag);
  const close = html.indexOf(`</${name}>`, at);
  return html.slice(at, close < 0 ? undefined : close);
}
const href = (tag) => (attr(tag, 'href') ?? '').replaceAll('&amp;', '&');
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", '#x27': "'" };
/** `html`'s text: its tags dropped, the usual entities decoded and its spaces collapsed. */
const text = (html) => html.replace(/<[^>]*>/g, '').replace(/&(amp|lt|gt|quot|#39|#x27);/g, (_, e) => ENTITIES[e]).replace(/\s+/g, ' ').trim();
/** Each cross-site card's title in `ul`: the text of its title span, up to the ↗ marker's own span. */
const cardTitles = (ul) =>
  [...ul.matchAll(/<span\b[^>]*>/g)]
    .filter((m) => hasClass(m[0], 'caitlyn-cross-card-title'))
    .map((m) => {
      const at = m.index + m[0].length;
      const end = ul.indexOf('<span', at);
      return text(ul.slice(at, end < 0 ? undefined : end));
    });
/** The addresses of every link in `html`, unescaped. */
const hrefsOf = (html) => [...html.matchAll(/<a\b[^>]*>/g)].map((m) => href(m[0]));
/** The addresses of the links in `html` with the class `cls`. */
const hrefsWith = (html, cls) => tagsWith(html, 'a', cls).map(href);

/**
 * What the built site gets wrong about the way across to the product docs, as [file, problem] pairs: on the home page
 * and every page with productLinks (`linked`, a Map of slug to { links }), the top bar's switch must link
 * PRODUCT_DOCS, and so must the mobile menu, or on a page without one (the home page) the page's own text, and each linked page must show one cross-site card per link, each to its address. `site` is
 * the built site's directory; `read` reads a file under it (for the tests).
 */
export function builtProductLinkProblems(site, linked, { read = (f) => fs.readFileSync(path.join(site, f), 'utf8') } = {}) {
  const problems = [];
  const home = `${PRODUCT_DOCS}/`;
  const pages = [['', { links: [] }], ...linked];
  for (const [slug, { links }] of pages) {
    const file = slug ? `${slug}/index.html` : 'index.html';
    let html;
    try {
      html = read(file);
    } catch {
      problems.push([file, 'the build did not write it']);
      continue;
    }
    const sw = elementWith(html, 'nav', 'caitlyn-site-switch-nav');
    if (!hrefsWith(sw, 'caitlyn-site-switch-other').includes(home)) problems.push([file, `the top bar's switch does not link ${home}`]);
    // A page with a mobile menu (Starlight's footer in it) carries the link there; the home page has no menu, so its
    // own text must link the product docs instead
    const inMenu = hrefsWith(html, 'caitlyn-site-switch-mobile').includes(home);
    if (tagsWith(html, 'div', 'mobile-preferences').length) {
      if (!inMenu) problems.push([file, `the mobile menu does not link ${home}`]);
    } else if (hrefsOf(html).filter((h) => h === home).length < 2) problems.push([file, `has no mobile menu, and its text does not link ${home} beside the top bar's switch`]);
    if (!slug) continue;
    const ul = elementWith(html, 'ul', 'caitlyn-cross-cards');
    const hrefs = hrefsOf(ul);
    const want = links.map((l) => l.url);
    if (hrefs.join('\n') !== want.join('\n')) problems.push([file, `shows ${hrefs.length} cards to the product docs (${hrefs.join(', ') || 'none'}), not its ${want.length} productLinks (${want.join(', ')})`]);
    else {
      const shown = cardTitles(ul);
      links.forEach((l, i) => {
        if (shown[i] !== l.title) problems.push([file, `its card to ${l.url} is titled "${shown[i] ?? ''}", not "${l.title}"`]);
      });
    }
  }
  return problems;
}
