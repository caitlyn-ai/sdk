// The search-engine helpers with a site's own settings (src/seo/sitemap.mjs, src/seo/built-pages.mjs).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { builtPageProblems } from '../src/seo/built-pages.mjs';
import { DESCRIPTION_MAX, DESCRIPTION_MIN, descriptionProblem, fitDescription, indexNowBody, metaDescription, robotsTxt, sentences, sentencesWithin, sitemapIndexXml, sitemapSection, sitemapSections } from '../src/seo/sitemap.mjs';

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

const ofLength = (n, word = 'word') => `${`${word} `.repeat(Math.ceil(n / (word.length + 1))).slice(0, n - 1).trimEnd()}.`.padEnd(n, 'x');

test('a meta description is 110 to 160 characters, counted as characters a reader sees', () => {
  assert.equal(DESCRIPTION_MIN, 110);
  assert.equal(DESCRIPTION_MAX, 160);
  for (const n of [110, 135, 160]) assert.equal(descriptionProblem(ofLength(n)), null, `${n}`);
  assert.match(descriptionProblem(ofLength(109)), /109 characters, under 110/);
  assert.match(descriptionProblem(ofLength(161)), /161 characters, over 160/);
  // A curly quote or an accented letter is one character, as a search result counts it
  assert.equal(descriptionProblem(`Māori ${ofLength(104)}`), null);
  for (const none of [undefined, '', '   ']) assert.equal(descriptionProblem(none), 'it has no meta description');
  assert.match(descriptionProblem(` ${ofLength(120)}`), /stray spaces/);
  assert.match(descriptionProblem(ofLength(120).replace(' ', '  ')), /stray spaces/);
  // A page allowed a shorter one says so with its own minimum
  assert.equal(descriptionProblem('Deletes a trigger.', { min: 1 }), null);
});

test('a template takes its fullest form that fits, never a cut one', () => {
  const full = ofLength(170);
  const shorter = ofLength(150);
  const shortest = ofLength(120);
  assert.equal(fitDescription([full, shorter, shortest]), shorter);
  // Too short in every form: the first that is not too long, for the check to name
  assert.equal(fitDescription(['Short.', 'Shorter.']), 'Short.');
  // Too long in every form: the shortest, for the check to name; nothing is cut
  assert.equal(fitDescription([ofLength(200), ofLength(180)]), ofLength(180));
  // Forms a template leaves out are skipped, and spacing is tidied
  assert.equal(fitDescription(['', null, `  ${shortest.replace(' ', '   ')} `]), shortest);
  // A form the site would refuse for anything but its length is passed over for a later one that is fine
  const twoColons = `Job: ${ofLength(60)}: ${ofLength(60)}`;
  const accept = (t) => t.split(': ').length <= 2;
  assert.equal(fitDescription([twoColons, shorter], { accept }), shorter);
  // When it accepts none, every form is considered, so the site's check names the problem
  assert.equal(fitDescription([twoColons], { accept }), twoColons);
});

test('sentences run together to the whole text, and a cut keeps whole ones', () => {
  const text = 'Gets one version of an agent, with its ETag. `version` is draft or live. See e.g. caitlyn.list() for more.';
  assert.deepEqual(sentences(text), ['Gets one version of an agent, with its ETag.', '`version` is draft or live.', 'See e.g. caitlyn.list() for more.']);
  assert.equal(sentencesWithin(text, 80), 'Gets one version of an agent, with its ETag. `version` is draft or live.');
  assert.equal(sentencesWithin(text, 20), '');
  // metaDescription, for text not written to length, still caps at whole sentences
  const long = `${'A first sentence that runs long enough to carry the page on its own, more or less, for a search result.'} ${'A second one that would take it past the limit.'.repeat(2)}`;
  assert.equal(metaDescription(long), 'A first sentence that runs long enough to carry the page on its own, more or less, for a search result.');
});

test('a sentence does not end at "etc." or "approx.", and the next may open with a link, emphasis or any capital', () => {
  assert.deepEqual(sentences('Files, folders etc. are listed. It takes approx. 5 minutes.'), ['Files, folders etc. are listed.', 'It takes approx. 5 minutes.']);
  assert.deepEqual(sentences('It ends here. [Pagination](/pagination/) says more.'), ['It ends here.', '[Pagination](/pagination/) says more.']);
  assert.deepEqual(sentences('It ends here. *Preview* operations may change.'), ['It ends here.', '*Preview* operations may change.']);
  assert.deepEqual(sentences('It ends here. Ōtautahi is a city. Éire is too.'), ['It ends here.', 'Ōtautahi is a city.', 'Éire is too.']);
});
