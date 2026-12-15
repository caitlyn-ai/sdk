// The hand-written pages' links to the product docs at docs.caitlyn.ai (scripts/docs-product-links.mjs): what a page
// may list, how the live site's sitemap is read, and what the build refuses.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { describe, it } from 'node:test';
import { readPages } from '../../../scripts/docs-guides.mjs';
import { MAX_PRODUCT_LINKS, builtProductLinkProblems, fetchText, parseProductLinks, productDocsPages, productDocsTitles, resolveProductLinks, settleProductLinks, sitemapFailureFails, sitemapLocs, unresolvedProductLinks } from '../../../scripts/docs-product-links.mjs';

const fakeFetch = (files) => async (url) => (url in files ? { ok: true, status: 200, text: async () => files[url] } : { ok: false, status: 404, text: async () => '' });
const urlset = (...locs) => `<?xml version="1.0"?><urlset>${locs.map((l) => `<url><loc>${l}</loc></url>`).join('')}</urlset>`;

describe('a page\'s productLinks', () => {
  it('should read a YAML list, and the one-line form docs.caitlyn.ai\'s developerLinks use', () => {
    const list = parseProductLinks(['https://docs.caitlyn.ai/knowledge/add-documents/ Add documents to a knowledge base']);
    assert.deepEqual(list, { links: [{ url: 'https://docs.caitlyn.ai/knowledge/add-documents/', title: 'Add documents to a knowledge base' }], problems: [] });
    const line = parseProductLinks('https://docs.caitlyn.ai/agents/versions/ Test a new version | https://docs.caitlyn.ai/agents/agent-settings/ Agent settings');
    assert.deepEqual(line.links.map((l) => l.title), ['Test a new version', 'Agent settings']);
    // The title is optional: the card takes the live page's own
    assert.deepEqual(parseProductLinks(['https://docs.caitlyn.ai/agents/versions/']), { links: [{ url: 'https://docs.caitlyn.ai/agents/versions/' }], problems: [] });
    assert.deepEqual(parseProductLinks(undefined), { links: [], problems: [] });
    assert.deepEqual(parseProductLinks([]), { links: [], problems: [] });
  });

  it('should refuse an address outside https://docs.caitlyn.ai, one that is not a page\'s, and one listed twice', () => {
    const { links, problems } = parseProductLinks([
      'https://build.caitlyn.ai/guides/ Guides',
      'http://docs.caitlyn.ai/agents/ Agents',
      'https://docs.caitlyn.ai.example.com/agents/ Agents',
      'https://docs.caitlyn.ai/agents Agents',
      'https://docs.caitlyn.ai/agents/?x=1 Agents',
      'not-an-address Agents',
      'https://docs.caitlyn.ai/agents/versions/ Versions',
      'https://docs.caitlyn.ai/agents/versions/ Versions again',
      'https://docs.caitlyn.ai/agents/versions/#roll-back Roll back',
    ]);
    assert.deepEqual(links, [{ url: 'https://docs.caitlyn.ai/agents/versions/', title: 'Versions' }]);
    assert.deepEqual(problems, [
      'productLinks: https://build.caitlyn.ai/guides/ is not on https://docs.caitlyn.ai',
      'productLinks: http://docs.caitlyn.ai/agents/ is not on https://docs.caitlyn.ai',
      'productLinks: https://docs.caitlyn.ai.example.com/agents/ is not on https://docs.caitlyn.ai',
      "productLinks: https://docs.caitlyn.ai/agents is not a page's address (https://docs.caitlyn.ai/<path>/)",
      "productLinks: https://docs.caitlyn.ai/agents/?x=1 is not a page's address (https://docs.caitlyn.ai/<path>/)",
      'productLinks: not-an-address is not on https://docs.caitlyn.ai',
      'productLinks: https://docs.caitlyn.ai/agents/versions/ is listed twice',
      'productLinks: https://docs.caitlyn.ai/agents/versions/#roll-back links https://docs.caitlyn.ai/agents/versions/ again; link each page once',
    ]);
  });

  it('should list at most four pages, the most the cards lay out', () => {
    const five = [1, 2, 3, 4, 5].map((n) => `https://docs.caitlyn.ai/p${n}/ Page ${n}`);
    assert.equal(MAX_PRODUCT_LINKS, 4);
    assert.deepEqual(parseProductLinks(five.slice(0, 4)).problems, []);
    assert.deepEqual(parseProductLinks(five).problems, ['productLinks: lists 5 pages, more than 4; keep the 4 closest matches']);
  });

  it('should read a list at the key\'s own column, and a quoted item, so no layout skips the checks', async () => {
    const { parseFrontMatter } = await import('../../kit/src/front-matter.mjs');
    const fm = parseFrontMatter(['---', 'pageType: guide', 'operations:', '- GetCaller', 'productLinks:', '- https://docs.caitlyn.ai/a/ A', '- "https://docs.caitlyn.ai/b/ B: the second"', "- 'https://example.com/c/ C'", '---', ''].join('\n'));
    assert.deepEqual(fm.operations, ['GetCaller']);
    assert.deepEqual(parseProductLinks(fm.productLinks), {
      links: [{ url: 'https://docs.caitlyn.ai/a/', title: 'A' }, { url: 'https://docs.caitlyn.ai/b/', title: 'B: the second' }],
      problems: ['productLinks: https://example.com/c/ is not on https://docs.caitlyn.ai'],
    });
    assert.deepEqual(parseProductLinks(['"https://docs.caitlyn.ai/d/ D \\"quoted\\""', "'https://docs.caitlyn.ai/e/ E''s'"]).links, [
      { url: 'https://docs.caitlyn.ai/d/', title: 'D "quoted"' },
      { url: 'https://docs.caitlyn.ai/e/', title: "E's" },
    ]);
  });

  it('should refuse an unquoted item with ": " in it, which YAML reads as a key and a value', () => {
    const colon = 'https://docs.caitlyn.ai/connections/connect-your-own-systems/ Connect your own systems: API, SDKs, CLI and MCP';
    const { links, problems } = parseProductLinks([colon, `"${colon}"`.replace('/connect-your-own-systems/', '/other/'), 'https://docs.caitlyn.ai/a/ A']);
    assert.deepEqual(problems, [`productLinks: ${colon} has ": " in it, which YAML reads as a key and a value; put the item in double quotes`]);
    assert.equal(links.length, 3);
    // The one-line form is one YAML value: quoted as a whole, it may have ": " in its titles
    assert.deepEqual(parseProductLinks(`"https://docs.caitlyn.ai/a/ A: one | https://docs.caitlyn.ai/b/ B"`), {
      links: [{ url: 'https://docs.caitlyn.ai/a/', title: 'A: one' }, { url: 'https://docs.caitlyn.ai/b/', title: 'B' }],
      problems: [],
    });
    assert.equal(parseProductLinks('https://docs.caitlyn.ai/a/ A: one | https://docs.caitlyn.ai/b/ B').problems.length, 1);
  });

  it('should refuse any on the landing page, which has no "What\'s next" to show them in', () => {
    const refusal = ['productLinks: the landing page has no "What\'s next" to show them in; name the product docs in its text instead'];
    assert.deepEqual(parseProductLinks(['https://docs.caitlyn.ai/agents/versions/ Versions'], { landing: true }), { links: [], problems: refusal });
    assert.deepEqual(parseProductLinks([], { landing: true }).problems, refusal);
    assert.deepEqual(parseProductLinks(undefined, { landing: true }), { links: [], problems: [] });
    const landing = readPages().find((p) => p.file === 'docs/index.md');
    assert.deepEqual(landing.productLinks, []);
    assert.ok(!landing.problems.some((p) => p.startsWith('productLinks:')));
  });

  it('should keep each address as the URL parser writes it, so a host\'s case or a default port is no second page', () => {
    const { links, problems } = parseProductLinks(['https://Docs.Caitlyn.AI:443/agents/versions/ Versions', 'https://docs.caitlyn.ai/agents/versions/ Versions']);
    assert.deepEqual(links, [{ url: 'https://docs.caitlyn.ai/agents/versions/', title: 'Versions' }]);
    assert.deepEqual(problems, ['productLinks: https://docs.caitlyn.ai/agents/versions/ is listed twice']);
  });

  it('should be the page\'s own, never a knowledge-base field in its metadata', () => {
    const pages = readPages();
    const linked = pages.filter((p) => p.productLinks.length);
    assert.ok(linked.length >= 20, `only ${linked.length} pages link to the product docs`);
    for (const p of pages) {
      assert.deepEqual(p.problems.filter((x) => x.startsWith('productLinks')), [], p.file);
      if (p.metadata) assert.ok(!('productLinks' in p.metadata), p.file);
    }
  });
});

describe('the live product docs\' pages', () => {
  it('should be every page each topic\'s sitemap lists, through the sitemap index', async () => {
    const files = {
      'https://docs.caitlyn.ai/sitemap.xml': '<sitemapindex><sitemap><loc>https://docs.caitlyn.ai/sitemap-agents.xml</loc></sitemap><sitemap><loc>https://docs.caitlyn.ai/sitemap-knowledge.xml</loc></sitemap><sitemap><loc>https://elsewhere.example.com/sitemap.xml</loc></sitemap></sitemapindex>',
      'https://docs.caitlyn.ai/sitemap-agents.xml': urlset('https://docs.caitlyn.ai/agents/', 'https://docs.caitlyn.ai/agents/versions/'),
      'https://docs.caitlyn.ai/sitemap-knowledge.xml': urlset('https://docs.caitlyn.ai/knowledge/add-documents/'),
    };
    const pages = await productDocsPages({ fetchImpl: fakeFetch(files) });
    assert.deepEqual([...pages].sort(), ['https://docs.caitlyn.ai/agents/', 'https://docs.caitlyn.ai/agents/versions/', 'https://docs.caitlyn.ai/knowledge/add-documents/']);
  });

  it('should read a sitemap that is not an index, and unescape its addresses', async () => {
    assert.deepEqual(sitemapLocs(urlset('https://docs.caitlyn.ai/a/?x=1&amp;y=2')), ['https://docs.caitlyn.ai/a/?x=1&y=2']);
    const pages = await productDocsPages({ fetchImpl: fakeFetch({ 'https://docs.caitlyn.ai/sitemap.xml': urlset('https://docs.caitlyn.ai/') }) });
    assert.deepEqual([...pages], ['https://docs.caitlyn.ai/']);
  });

  it('should throw when a sitemap can\'t be read or lists nothing, so the build can say the links are unchecked', async () => {
    await assert.rejects(productDocsPages({ fetchImpl: fakeFetch({}), delay: 0 }), /sitemap\.xml answered 404/);
    const index = { 'https://docs.caitlyn.ai/sitemap.xml': '<sitemapindex><sitemap><loc>https://docs.caitlyn.ai/sitemap-gone.xml</loc></sitemap></sitemapindex>' };
    await assert.rejects(productDocsPages({ fetchImpl: fakeFetch(index), delay: 0 }), /sitemap-gone\.xml answered 404/);
    await assert.rejects(productDocsPages({ fetchImpl: fakeFetch({ 'https://docs.caitlyn.ai/sitemap.xml': urlset() }), delay: 0 }), /lists no pages/);
  });

  it('should try a fetch again after a 5xx, a 408, a 429 or a network error, and give up on a 404 at once', async () => {
    const answers = (list) => {
      const calls = [];
      const fetchImpl = async (url) => {
        calls.push(url);
        const a = list.shift();
        if (a instanceof Error) throw a;
        return { ok: a === 200, status: a, text: async () => 'body' };
      };
      return { calls, fetchImpl };
    };
    let f = answers([503, new Error('socket hang up'), 200]);
    assert.equal(await fetchText('https://docs.caitlyn.ai/sitemap.xml', { fetchImpl: f.fetchImpl, delay: 0 }), 'body');
    assert.equal(f.calls.length, 3);
    f = answers([408, 200]);
    assert.equal(await fetchText('https://docs.caitlyn.ai/sitemap.xml', { fetchImpl: f.fetchImpl, delay: 0 }), 'body');
    assert.equal(f.calls.length, 2);
    f = answers([429, 503, 502, 200]);
    await assert.rejects(fetchText('https://docs.caitlyn.ai/sitemap.xml', { fetchImpl: f.fetchImpl, delay: 0 }), /answered 502/);
    assert.equal(f.calls.length, 3);
    f = answers([404, 200]);
    await assert.rejects(fetchText('https://docs.caitlyn.ai/sitemap.xml', { fetchImpl: f.fetchImpl, delay: 0 }), /answered 404/);
    assert.equal(f.calls.length, 1);
  });

  it('should fail only the live build when the sitemap can\'t be read: every main pipeline\'s docs:build fails, a release\'s tag, a merge request and the agent evaluation\'s own build warn', () => {
    assert.equal(sitemapFailureFails({ CI_COMMIT_BRANCH: 'main', CI_DEFAULT_BRANCH: 'main', DOCS_LIVE: 'on' }), true);
    assert.equal(sitemapFailureFails({ DOCS_LIVE: 'on' }), true);
    assert.equal(sitemapFailureFails({ CI_COMMIT_TAG: 'v0.14.0', DOCS_LIVE: 'on' }), false);
    // docs:build sets DOCS_LIVE on main whatever started the pipeline, a schedule included
    assert.equal(sitemapFailureFails({ CI_COMMIT_BRANCH: 'main', CI_PIPELINE_SOURCE: 'schedule', DOCS_LIVE: 'on' }), true);
    // cli:agent-eval:nightly builds the docs itself, without DOCS_LIVE, and publishes nothing
    assert.equal(sitemapFailureFails({ CI_COMMIT_BRANCH: 'main', CI_DEFAULT_BRANCH: 'main', CI_PIPELINE_SOURCE: 'schedule' }), false);
    assert.equal(sitemapFailureFails({ CI_COMMIT_BRANCH: 'docs/x', CI_DEFAULT_BRANCH: 'main' }), false);
    assert.equal(sitemapFailureFails({}), false);
  });

  it('should read each page\'s own title from llms.txt, the home page\'s from index.md', async () => {
    const llms = ['# Caitlyn docs', '', '## Agents', '', '- [Caitlyn docs](https://docs.caitlyn.ai/index.md): home', '- [Test a new version and make it live](https://docs.caitlyn.ai/agents/versions.md): how', '  - [Nested](https://docs.caitlyn.ai/agents/versions/nested.md)', '- [Elsewhere](https://example.com/x.md): no'].join('\n');
    const titles = await productDocsTitles({ fetchImpl: fakeFetch({ 'https://docs.caitlyn.ai/llms.txt': llms }) });
    assert.deepEqual([...titles], [
      ['https://docs.caitlyn.ai/', 'Caitlyn docs'],
      ['https://docs.caitlyn.ai/agents/versions/', 'Test a new version and make it live'],
      ['https://docs.caitlyn.ai/agents/versions/nested/', 'Nested'],
    ]);
    await assert.rejects(productDocsTitles({ fetchImpl: fakeFetch({ 'https://docs.caitlyn.ai/llms.txt': '# Empty' }) }), /lists no pages/);
  });

  it('should show each link under its live page\'s own title, warning, not failing, when the one written here differs', () => {
    const known = new Set(['https://docs.caitlyn.ai/knowledge/manage-documents/', 'https://docs.caitlyn.ai/agents/versions/', 'https://docs.caitlyn.ai/new/', 'https://docs.caitlyn.ai/bare/']);
    const titles = new Map([
      ['https://docs.caitlyn.ai/knowledge/manage-documents/', 'Look after your documents: rename, move, describe and delete'],
      ['https://docs.caitlyn.ai/agents/versions/', 'Test a new version and make it live'],
    ]);
    const links = [
      { url: 'https://docs.caitlyn.ai/knowledge/manage-documents/', title: 'Look after your documents' },
      { url: 'https://docs.caitlyn.ai/knowledge/manage-documents/#delete' },
      { url: 'https://docs.caitlyn.ai/agents/versions/', title: 'Test a new version and make it live' },
      { url: 'https://docs.caitlyn.ai/new/', title: 'New' },
      { url: 'https://docs.caitlyn.ai/bare/' },
    ];
    assert.deepEqual(resolveProductLinks(links, known, titles), {
      links: [
        { url: 'https://docs.caitlyn.ai/knowledge/manage-documents/', title: 'Look after your documents: rename, move, describe and delete' },
        { url: 'https://docs.caitlyn.ai/knowledge/manage-documents/#delete', title: 'Look after your documents: rename, move, describe and delete' },
        { url: 'https://docs.caitlyn.ai/agents/versions/', title: 'Test a new version and make it live' },
        // llms.txt has no title for it: the one written here
        { url: 'https://docs.caitlyn.ai/new/', title: 'New' },
      ],
      problems: ["productLinks: https://docs.caitlyn.ai/bare/ has no title here, and the live docs.caitlyn.ai's llms.txt gives it none"],
      warnings: ['productLinks: https://docs.caitlyn.ai/knowledge/manage-documents/ is titled "Look after your documents" here, but its live page is titled "Look after your documents: rename, move, describe and delete"; the card shows the live title (update the title here, or drop it)'],
    });
  });

  it('should fail a link to a page the live site doesn\'t list, a heading of one it does being fine', () => {
    const known = new Set(['https://docs.caitlyn.ai/agents/versions/']);
    const links = [
      { url: 'https://docs.caitlyn.ai/agents/versions/', title: 'Versions' },
      { url: 'https://docs.caitlyn.ai/agents/versions/#roll-back', title: 'Roll back' },
      { url: 'https://docs.caitlyn.ai/agents/gone/', title: 'Gone' },
    ];
    const { links: shown, problems } = resolveProductLinks(links, known);
    assert.deepEqual(shown.map((l) => l.url), ['https://docs.caitlyn.ai/agents/versions/', 'https://docs.caitlyn.ai/agents/versions/#roll-back']);
    assert.deepEqual(problems, ['productLinks: https://docs.caitlyn.ai/agents/gone/ is not a page on the live docs.caitlyn.ai (not in its sitemap)']);
  });

  it('should show the live title, else the one written here, else the address, when the sitemap can\'t be read', () => {
    const live = new Map([['https://docs.caitlyn.ai/c/', 'C, live']]);
    assert.deepEqual(unresolvedProductLinks([{ url: 'https://docs.caitlyn.ai/a/', title: 'A' }, { url: 'https://docs.caitlyn.ai/b/' }, { url: 'https://docs.caitlyn.ai/c/#x', title: 'C' }], live), [
      { url: 'https://docs.caitlyn.ai/a/', title: 'A' },
      { url: 'https://docs.caitlyn.ai/b/', title: 'https://docs.caitlyn.ai/b/' },
      { url: 'https://docs.caitlyn.ai/c/#x', title: 'C, live' },
    ]);
  });
});

describe('reading the live site in one build step', () => {
  const ok = (value) => ({ status: 'fulfilled', value });
  const down = (message) => ({ status: 'rejected', reason: new Error(message) });
  const pages = new Set(['https://docs.caitlyn.ai/a/', 'https://docs.caitlyn.ai/b/']);
  const titles = new Map([['https://docs.caitlyn.ai/a/', 'A, live']]);
  const entries = () => [{ file: 'docs/x.md', links: [{ url: 'https://docs.caitlyn.ai/a/', title: 'A' }, { url: 'https://docs.caitlyn.ai/b/' }] }];
  const live = { DOCS_LIVE: 'on', CI_COMMIT_BRANCH: 'main' };

  it('should give each link its live title and warn where the one written here differs', () => {
    const e = entries();
    const { fails, warnings } = settleProductLinks(e, [ok(pages), ok(new Map([...titles, ['https://docs.caitlyn.ai/b/', 'B, live']]))], live);
    assert.deepEqual(fails, []);
    assert.equal(warnings.length, 1);
    assert.match(warnings[0], /^docs\/x\.md: productLinks: https:\/\/docs\.caitlyn\.ai\/a\/ is titled "A" here/);
    assert.deepEqual(e[0].links.map((l) => l.title), ['A, live', 'B, live']);
  });

  it('should only warn when llms.txt can\'t be read, falling back to the titles written here and failing a link with none', () => {
    const e = entries();
    const { fails, warnings } = settleProductLinks(e, [ok(pages), down('503')], live);
    assert.deepEqual(fails, [['docs/x.md', "productLinks: https://docs.caitlyn.ai/b/ has no title here, and the live docs.caitlyn.ai's llms.txt gives it none"]]);
    assert.deepEqual(warnings, ["https://docs.caitlyn.ai's llms.txt could not be read (503), so the cards show the titles their pages give"]);
    assert.deepEqual(e[0].links, [{ url: 'https://docs.caitlyn.ai/a/', title: 'A' }]);
  });

  it('should fail the live build when the sitemap can\'t be read, and warn in any other, the links unchecked', () => {
    const e = entries();
    const failed = settleProductLinks(e, [down('timeout'), ok(titles)], live);
    assert.deepEqual(failed.fails, [['the product docs', "https://docs.caitlyn.ai's sitemap could not be read (timeout), so the links to the product docs are unchecked"]]);
    assert.deepEqual(e[0].links.map((l) => l.title), ['A, live', 'https://docs.caitlyn.ai/b/']);
    const warned = settleProductLinks(entries(), [down('timeout'), down('timeout')], {});
    assert.deepEqual(warned.fails, []);
    assert.equal(warned.warnings.length, 2);
  });
});

describe('the built pages', () => {
  const sw = (href) => `<div class="caitlyn-site-switch"><span class="caitlyn-site-switch-current">Developer docs</span><nav class="caitlyn-site-switch-nav" aria-label="Caitlyn documentation"><a class="caitlyn-site-switch-other" href="${href}">Product docs<span aria-hidden="true"> ↗</span></a></nav></div>`;
  const mobile = '<a class="caitlyn-site-switch-mobile" href="https://docs.caitlyn.ai/">Product docs</a><div class="mobile-preferences sl-flex"></div>';
  const homeText = '<p>The product docs at <a href="https://docs.caitlyn.ai/">docs.caitlyn.ai</a></p>';
  const card = (href, title) => `<li><a href="${href}"><span class="caitlyn-cross-card-title">${title}<span aria-hidden="true"> ↗</span></span><span class="caitlyn-cross-card-site">Product docs</span></a></li>`;
  const cards = (...links) => `<ul class="caitlyn-cross-cards" data-count="${links.length}" aria-label="In the product docs">${links.map(([h, t]) => card(h, t)).join('')}</ul>`;
  const linked = new Map([['guides/load-documents', { links: [{ url: 'https://docs.caitlyn.ai/a/', title: "Alice's & Bob's" }, { url: 'https://docs.caitlyn.ai/b/', title: 'B' }] }]]);

  it('should pass when the switch, the mobile menu and one card per link are there', () => {
    const files = { 'index.html': sw('https://docs.caitlyn.ai/') + homeText, 'guides/load-documents/index.html': sw('https://docs.caitlyn.ai/') + mobile + cards(['https://docs.caitlyn.ai/a/', 'Alice&#39;s &amp; Bob&#39;s'], ['https://docs.caitlyn.ai/b/', 'B']) };
    assert.deepEqual(builtProductLinkProblems('', linked, { read: (f) => files[f] ?? (() => { throw new Error(f); })() }), []);
  });

  it('should name a page whose switch, mobile link (or, without a menu, link in its text) or cards are wrong or missing', () => {
    const files = { 'index.html': sw('https://build.caitlyn.ai/'), 'guides/load-documents/index.html': sw('https://docs.caitlyn.ai/') + '<div class="mobile-preferences sl-flex"></div>' + cards(['https://docs.caitlyn.ai/a/', 'A']) };
    assert.deepEqual(builtProductLinkProblems('', linked, { read: (f) => files[f] }), [
      ['index.html', "the top bar's switch does not link https://docs.caitlyn.ai/"],
      ['index.html', "has no mobile menu, and its text does not link https://docs.caitlyn.ai/ beside the top bar's switch"],
      ['guides/load-documents/index.html', 'the mobile menu does not link https://docs.caitlyn.ai/'],
      ['guides/load-documents/index.html', 'shows 1 cards to the product docs (https://docs.caitlyn.ai/a/), not its 2 productLinks (https://docs.caitlyn.ai/a/, https://docs.caitlyn.ai/b/)'],
    ]);
    // The right cards under the wrong title
    const retitled = { ...files, 'index.html': sw('https://docs.caitlyn.ai/') + homeText, 'guides/load-documents/index.html': sw('https://docs.caitlyn.ai/') + mobile + cards(['https://docs.caitlyn.ai/a/', 'Alice'], ['https://docs.caitlyn.ai/b/', 'B']) };
    assert.deepEqual(builtProductLinkProblems('', linked, { read: (f) => retitled[f] }), [['guides/load-documents/index.html', 'its card to https://docs.caitlyn.ai/a/ is titled "Alice", not "Alice\'s & Bob\'s"']]);
    assert.deepEqual(builtProductLinkProblems('', linked, { read: () => { throw new Error('ENOENT'); } }).map(([f, p]) => `${f}: ${p}`), ['index.html: the build did not write it', 'guides/load-documents/index.html: the build did not write it']);
  });
});

describe('reading the built pages', () => {
  it('should find the switch, the mobile link and the cards whatever the attributes\' order and the other classes', () => {
    const linked = new Map([['g', { links: [{ url: 'https://docs.caitlyn.ai/a/', title: 'A' }] }]]);
    const page = [
      '<div class="astro-x1 caitlyn-site-switch"><span class="caitlyn-site-switch-current">Developer docs</span>',
      '<nav aria-label="Caitlyn documentation" class="astro-x1 caitlyn-site-switch-nav"><a href="https://docs.caitlyn.ai/" class="caitlyn-site-switch-other astro-x1">Product docs</a></nav></div>',
      '<a href="https://docs.caitlyn.ai/" class="astro-y2 caitlyn-site-switch-mobile">Product docs</a><div class="mobile-preferences sl-flex astro-p4"></div>',
      '<ul aria-label="In the product docs" data-columns="1" class="caitlyn-cross-cards astro-z3"><li><a class="astro-z3" href="https://docs.caitlyn.ai/a/"><span data-x class="astro-z3 caitlyn-cross-card-title">A<span aria-hidden="true"> ↗</span></span></a></li></ul>',
    ].join('');
    const home = '<nav class="caitlyn-site-switch-nav"><a class="caitlyn-site-switch-other" href="https://docs.caitlyn.ai/">x</a></nav><p><a href="https://docs.caitlyn.ai/">docs.caitlyn.ai</a></p>';
    assert.deepEqual(builtProductLinkProblems('', linked, { read: (f) => (f === 'index.html' ? home : page) }), []);
    // A class that only starts with the token is not the token
    const near = page.replace('class="caitlyn-site-switch-other astro-x1"', 'class="caitlyn-site-switch-other-old"');
    assert.deepEqual(builtProductLinkProblems('', linked, { read: (f) => (f === 'index.html' ? home : near) }), [['g/index.html', "the top bar's switch does not link https://docs.caitlyn.ai/"]]);
  });
});

describe('the cards', () => {
  it('should follow "What\'s next" on the site, named as the product docs', () => {
    const next = fs.readFileSync(new URL('../src/components/WhatsNext.astro', import.meta.url), 'utf8');
    assert.match(next, /<CrossSiteCards links=\{product\} label="In the product docs" \/>/);
    assert.match(next, /site: 'Product docs', text: 'At docs\.caitlyn\.ai\.'/);
  });
});
