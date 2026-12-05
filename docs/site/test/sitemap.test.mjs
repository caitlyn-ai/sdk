// What the site tells search engines (scripts/docs-sitemap.mjs): the live build publishes a sitemap per section,
// sitemap.xml to index them, and names it in robots.txt; a preview publishes neither and every page carries noindex. scripts/docs-build.mjs checks every built
// page's robots meta against the build it is. Run: npm test (in docs/site).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { INDEXNOW_KEY, datePages, indexNowBody, indexNowUrls, isLive, lastModified, metaDescription, pageDatesJson, pageHash, readPageDates, robotsMeta, robotsTxt, sitemapIndexXml, sitemapSection, sitemapSections, sitemapXml, twinMarker } from '../../../scripts/docs-sitemap.mjs';

test('only DOCS_LIVE=on is the live build; a build that does not say is a preview', () => {
  assert.equal(isLive({ DOCS_LIVE: 'on' }), true);
  for (const env of [{}, { DOCS_LIVE: '' }, { DOCS_LIVE: 'true' }, { DOCS_LIVE: 'off' }, { CI_PIPELINE_SOURCE: 'merge_request_event' }]) assert.equal(isLive(env), false, JSON.stringify(env));
});

test('the live robots.txt names the one sitemap index at the canonical host', () => {
  const robots = robotsTxt({ live: true, base: 'https://build.caitlyn.ai' });
  assert.match(robots, /^User-agent: \*$/m);
  assert.deepEqual(robots.match(/^Sitemap: .*$/gm), ['Sitemap: https://build.caitlyn.ai/sitemap.xml']);
  assert.doesNotMatch(robots, /Disallow: \/\s*$/m);
});

test('a preview robots.txt names no sitemap, and still lets crawlers read each page\'s noindex', () => {
  const robots = robotsTxt({ live: false });
  assert.doesNotMatch(robots, /sitemap/i);
  assert.match(robots, /^Allow: \/$/m);
});

test('pages are indexed only on the live build', () => {
  assert.equal(robotsMeta(true), 'index, follow');
  assert.match(robotsMeta(false), /^noindex/);
  const config = fs.readFileSync(new URL('../astro.config.mjs', import.meta.url), 'utf8');
  assert.match(config, /name: 'robots', content: robotsMeta\(isLive\(\)\)/, 'every page\'s robots meta comes from robotsMeta(isLive())');
});

test('the 404 page is never indexed, and the home page has its own title', () => {
  const config = fs.readFileSync(new URL('../astro.config.mjs', import.meta.url), 'utf8');
  assert.match(config, /routeMiddleware: '\.\/src\/route-middleware\.ts'/);
  const middleware = fs.readFileSync(new URL('../src/route-middleware.ts', import.meta.url), 'utf8');
  assert.match(middleware, /docsRouteMiddleware\(/);
  assert.match(middleware, /homeTitle: HOME_TITLE/);
  const kit = fs.readFileSync(new URL('../../kit/src/seo/route-middleware.ts', import.meta.url), 'utf8');
  assert.match(kit, /route\.id === '404'[\s\S]*content = 'noindex'/);
});

test('sitemap.xml lists each page once with its address and date, escaped', () => {
  const out = sitemapXml([
    { loc: 'https://build.caitlyn.ai/', lastmod: '2026-11-16T09:00:00+13:00' },
    { loc: 'https://build.caitlyn.ai/a&b/', lastmod: '2026-11-17T00:00:00Z' },
  ]);
  assert.match(out, /^<\?xml version="1.0" encoding="UTF-8"\?>\n<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  assert.equal((out.match(/<url>/g) ?? []).length, 2);
  assert.match(out, /<loc>https:\/\/build\.caitlyn\.ai\/<\/loc><lastmod>2026-11-16T09:00:00\+13:00<\/lastmod>/);
  assert.match(out, /<loc>https:\/\/build\.caitlyn\.ai\/a&amp;b\/<\/loc>/);
});

test('a source git cannot date takes the build\'s date, and says so', () => {
  const git = (paths) => (paths[0] === 'docs/faq.md' ? '2026-11-10T12:00:00+13:00' : null);
  const { dates, dated } = lastModified(new Map([['docs/faq.md', ['docs/faq.md']], ['the model', ['model']]]), { cwd: '.', fallback: '2026-11-17T03:00:00Z', git });
  assert.equal(dates.get('docs/faq.md'), '2026-11-10T12:00:00+13:00');
  assert.equal(dates.get('the model'), '2026-11-17T03:00:00Z');
  assert.deepEqual([...dated], ['docs/faq.md']);
});

test('each page belongs to the section its address starts with, and every other page to guides', () => {
  for (const [loc, want] of [
    ['https://build.caitlyn.ai/', 'guides'],
    ['https://build.caitlyn.ai/authentication/', 'guides'],
    ['https://build.caitlyn.ai/guides/ask-an-agent/', 'guides'],
    ['https://build.caitlyn.ai/embed/react/', 'guides'],
    ['https://build.caitlyn.ai/sdk/list-documents/', 'sdk'],
    ['https://build.caitlyn.ai/sdk/', 'sdk'],
    ['https://build.caitlyn.ai/api/knowledge-bases/create-knowledge-base/', 'api'],
    ['https://build.caitlyn.ai/cli/recipes/ask-an-agent/', 'cli'],
    ['https://build.caitlyn.ai/errors/NOT_FOUND/', 'errors'],
    ['https://build.caitlyn.ai/sdks/', 'guides'],
  ]) assert.equal(sitemapSection(loc), want, loc);
});

test('sitemap.xml indexes a sitemap per section, each dated by its newest page; an empty section is left out', () => {
  const sections = sitemapSections([
    { loc: 'https://build.caitlyn.ai/', lastmod: '2026-12-01T00:00:00Z' },
    { loc: 'https://build.caitlyn.ai/sdk/a/', lastmod: '2026-12-02T09:00:00+13:00' },
    { loc: 'https://build.caitlyn.ai/sdk/b/', lastmod: '2026-12-01T21:00:00Z' },
    { loc: 'https://build.caitlyn.ai/errors/X/', lastmod: '2026-11-30T00:00:00Z' },
  ]);
  assert.deepEqual(sections.map((s) => [s.file, s.urls.length, s.lastmod]), [
    ['sitemap-guides.xml', 1, '2026-12-01T00:00:00Z'],
    ['sitemap-sdk.xml', 2, '2026-12-01T21:00:00Z'],
    ['sitemap-errors.xml', 1, '2026-11-30T00:00:00Z'],
  ]);
  const index = sitemapIndexXml(sections, 'https://build.caitlyn.ai');
  assert.match(index, /^<\?xml version="1.0" encoding="UTF-8"\?>\n<sitemapindex xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  assert.match(index, /<sitemap><loc>https:\/\/build\.caitlyn\.ai\/sitemap-sdk\.xml<\/loc><lastmod>2026-12-01T21:00:00Z<\/lastmod><\/sitemap>/);
  assert.equal((index.match(/<sitemap>/g) ?? []).length, 3);
});

test('a page\'s hash is its title and Markdown, not its front matter', () => {
  const body = '# Ask an agent\n\nRead the agent.\n';
  const a = pageHash('Ask an agent', `---\nsinceVersion: 1\n---\n${body}`);
  assert.equal(a, pageHash('Ask an agent', `---\nsinceVersion: 2\n---\n${body}`));
  assert.notEqual(a, pageHash('Ask an agent', `---\nsinceVersion: 1\n---\n${body}More.\n`));
  assert.notEqual(a, pageHash('Ask agents', `---\nsinceVersion: 1\n---\n${body}`));
});

test('a page that says what it said keeps its date, however recently its sources changed', () => {
  const previous = {
    'https://build.caitlyn.ai/same/': { hash: 'h1', lastmod: '2026-11-01T00:00:00Z' },
    'https://build.caitlyn.ai/edited/': { hash: 'h2', lastmod: '2026-11-01T00:00:00Z' },
    'https://build.caitlyn.ai/shared/': { hash: 'h3', lastmod: '2026-12-03T00:00:00Z' },
  };
  const now = '2026-12-05T00:00:00Z';
  const dated = datePages(
    [
      { loc: 'https://build.caitlyn.ai/same/', hash: 'h1', sourceDate: '2026-12-04T00:00:00Z' },
      { loc: 'https://build.caitlyn.ai/edited/', hash: 'h2b', sourceDate: '2026-12-04T00:00:00+13:00' },
      // Changed, though its sources did not since its last date: something outside them changed it
      { loc: 'https://build.caitlyn.ai/shared/', hash: 'h3b', sourceDate: '2026-12-02T00:00:00Z' },
      { loc: 'https://build.caitlyn.ai/new/', hash: 'h4', sourceDate: '2026-12-04T00:00:00Z' },
    ],
    previous,
    now,
  );
  assert.deepEqual(dated.map((d) => d.lastmod), ['2026-11-01T00:00:00Z', '2026-12-04T00:00:00+13:00', now, '2026-12-04T00:00:00Z']);
  assert.deepEqual(readPageDates(pageDatesJson(dated))['https://build.caitlyn.ai/edited/'], { hash: 'h2b', lastmod: '2026-12-04T00:00:00+13:00' });
  // Nothing to compare with: every page by its sources
  assert.deepEqual(datePages([{ loc: 'https://build.caitlyn.ai/same/', hash: 'h1', sourceDate: '2026-12-04T00:00:00Z' }], null, now)[0].lastmod, '2026-12-04T00:00:00Z');
});

test('a body that is not a page-dates file reads as nothing', () => {
  for (const text of ['', '<html>Not found</html>', '[]', '{"pages":[]}', '{}', 'null']) assert.equal(readPageDates(text), null, text);
});

test('IndexNow is told the pages that are new or dated otherwise than live, and none with nothing to compare with', () => {
  const previous = {
    'https://build.caitlyn.ai/': { hash: 'x', lastmod: '2026-12-01T00:00:00Z' },
    'https://build.caitlyn.ai/a/': { hash: 'x', lastmod: '2026-12-01T00:00:00Z' },
    'https://build.caitlyn.ai/gone/': { hash: 'x', lastmod: '2026-12-01T00:00:00Z' },
  };
  const dated = [
    { loc: 'https://build.caitlyn.ai/', lastmod: '2026-12-01T00:00:00Z' },
    { loc: 'https://build.caitlyn.ai/a/', lastmod: '2026-12-04T00:00:00Z' },
    { loc: 'https://build.caitlyn.ai/new/', lastmod: '2026-12-01T00:00:00Z' },
  ];
  assert.deepEqual(indexNowUrls(previous, dated), ['https://build.caitlyn.ai/a/', 'https://build.caitlyn.ai/new/']);
  assert.deepEqual(indexNowUrls(previous, dated.slice(0, 1)), []);
  assert.deepEqual(indexNowUrls(null, dated), []);
});

test('the IndexNow request names the host and the key file the site serves', () => {
  const body = indexNowBody(['https://build.caitlyn.ai/a/'], 'https://build.caitlyn.ai');
  assert.deepEqual(body, { host: 'build.caitlyn.ai', key: INDEXNOW_KEY, keyLocation: `https://build.caitlyn.ai/${INDEXNOW_KEY}.txt`, urlList: ['https://build.caitlyn.ai/a/'] });
  assert.equal(fs.readFileSync(new URL(`../public/${INDEXNOW_KEY}.txt`, import.meta.url), 'utf8').trim(), INDEXNOW_KEY);
});

test('an HTTP API page and a CLI recipe say which twin they are; other pages say nothing', () => {
  assert.equal(twinMarker('api/knowledge-bases/create-knowledge-base'), ' (HTTP API)');
  assert.equal(twinMarker('cli/recipes/keep-a-folder-in-step'), ' (CLI)');
  for (const slug of ['', 'api', 'cli/recipes', 'reference/knowledge-bases/create-knowledge-base', 'guides/keep-a-folder-in-step']) assert.equal(twinMarker(slug), '', slug);
});

test('a meta description is at most 160 characters, cut at a sentence when that leaves enough, else at a word', () => {
  const short = 'Creates a knowledge base.';
  assert.equal(metaDescription(short), short);
  const sentences = `${'A first sentence that runs long enough to carry the page on its own, more or less, for a search result.'} ${'A second one that would take it past the limit if it were kept in full.'}`;
  assert.equal(metaDescription(sentences), 'A first sentence that runs long enough to carry the page on its own, more or less, for a search result.');
  const words = `Short one. ${'word '.repeat(60).trim()}.`;
  const cut = metaDescription(words);
  assert.ok(cut.length <= 158, `${cut.length}`);
  assert.ok(cut.endsWith('…'));
  assert.doesNotMatch(cut, /\s…$/);
});
