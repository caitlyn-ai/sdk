// The search-engine helpers with a site's own settings (src/seo/sitemap.mjs, src/seo/built-pages.mjs).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { builtPageProblems } from '../src/seo/built-pages.mjs';
import { indexNowBody, robotsTxt, sitemapIndexXml, sitemapSection, sitemapSections } from '../src/seo/sitemap.mjs';

const BASE = 'https://docs.example.test';
const SECTIONS = ['start', 'use', 'admin'];

test('a page belongs to its first segment\'s section, and every other page to the fallback', () => {
  assert.equal(sitemapSection(`${BASE}/use/chat/`, SECTIONS), 'use');
  assert.equal(sitemapSection(`${BASE}/`, SECTIONS), 'start');
  assert.equal(sitemapSection(`${BASE}/videos/`, SECTIONS), 'start');
  assert.equal(sitemapSection(`${BASE}/videos/`, SECTIONS, 'admin'), 'admin');
});

test('section sitemaps keep the sections\' order, leave out an empty one and date each by its newest page', () => {
  const sections = sitemapSections(
    [
      { loc: `${BASE}/admin/people/`, lastmod: '2026-12-01T00:00:00Z' },
      { loc: `${BASE}/`, lastmod: '2026-11-01T00:00:00Z' },
      { loc: `${BASE}/admin/sso/`, lastmod: '2026-12-03T00:00:00Z' },
    ],
    SECTIONS,
  );
  assert.deepEqual(sections.map((s) => [s.name, s.file, s.urls.length, s.lastmod]), [
    ['start', 'sitemap-start.xml', 1, '2026-11-01T00:00:00Z'],
    ['admin', 'sitemap-admin.xml', 2, '2026-12-03T00:00:00Z'],
  ]);
  assert.match(sitemapIndexXml(sections, BASE), /<loc>https:\/\/docs\.example\.test\/sitemap-admin\.xml<\/loc><lastmod>2026-12-03T00:00:00Z<\/lastmod>/);
});

test('robots.txt names the sitemap on the live build only', () => {
  assert.equal(robotsTxt({ live: true, base: BASE }), `User-agent: *\nAllow: /\n\nSitemap: ${BASE}/sitemap.xml\n`);
  assert.equal(robotsTxt({ live: false, base: BASE }), 'User-agent: *\nAllow: /\n');
});

test('the IndexNow request names the site\'s host and its own key', () => {
  assert.deepEqual(indexNowBody([`${BASE}/a/`], BASE, 'k123'), { host: 'docs.example.test', key: 'k123', keyLocation: `${BASE}/k123.txt`, urlList: [`${BASE}/a/`] });
});

const page = ({ robots, ld = [], title = 'x', canonical }) =>
  `<!doctype html><html><head><title>${title}</title><meta name="robots" content="${robots}">${canonical ? `<link rel="canonical" href="${canonical}">` : ''}${ld.map((d) => `<script type="application/ld+json">${JSON.stringify(d)}</script>`).join('')}</head></html>`;

function site(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'built-pages-'));
  for (const [file, html] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.writeFileSync(path.join(dir, file), html);
  }
  return dir;
}

const NAMES = { liveUrl: BASE, siteTitle: 'Example docs', homeTitle: 'Example docs: help' };
const crumbs = (to) => ({ '@type': 'BreadcrumbList', itemListElement: [{ item: `${BASE}/` }, { item: to }] });

test('a built site that says what it is has no problems', () => {
  const dir = site({
    'index.html': page({ robots: 'noindex, nofollow', title: NAMES.homeTitle, ld: [{ '@type': 'WebSite', name: 'Example docs', url: `${BASE}/` }] }),
    'use/chat/index.html': page({ robots: 'noindex, nofollow', canonical: `${BASE}/use/chat/`, ld: [crumbs(`${BASE}/use/chat/`)] }),
    '404.html': page({ robots: 'noindex' }),
  });
  assert.deepEqual(builtPageProblems({ site: dir, live: false, ...NAMES }), []);
});

test('an indexed preview, a missing trail, a wrong home title and an indexed 404 are each named', () => {
  const dir = site({
    'index.html': page({ robots: 'index, follow', title: 'Wrong', ld: [] }),
    'use/chat/index.html': page({ robots: 'noindex', canonical: `${BASE}/use/chat/` }),
    '404.html': page({ robots: 'index, follow' }),
  });
  const problems = builtPageProblems({ site: dir, live: false, ...NAMES }).map(([file, p]) => `${file}: ${p.split(' (')[0].split(',')[0]}`);
  assert.deepEqual(problems.sort(), [
    '404.html: its robots meta is "index',
    'index.html: it has no WebSite JSON-LD naming the site',
    'index.html: its robots meta is "index',
    'index.html: its title is "Wrong"',
    "use/chat/index.html: its BreadcrumbList JSON-LD does not run from the site to the page's own address",
  ]);
});
