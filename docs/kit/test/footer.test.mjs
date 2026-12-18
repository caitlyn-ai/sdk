// caitlyn.ai's footer from Storyblok (src/footer/storyblok.mjs): the settings entry read as the footer a site
// renders, the links resolved as caitlyn.ai resolves them, and the saved copy whenever Storyblok can't be read.
// Everything is checked against the fixture (test/fixtures/storyblok-settings.json) and EXPECTED, never against the
// saved copy, which scripts/footer-save.mjs rewrites whenever caitlyn.ai's footer changes.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  canonicalJson,
  fetchCaitlynFooter,
  footerRefreshNeeded,
  linkHref,
  loadCaitlynFooter,
  normaliseFooter,
  safeHref,
  savedFooter,
  storyblokCacheVersion,
} from '../src/footer/storyblok.mjs';

const settings = JSON.parse(fs.readFileSync(new URL('./fixtures/storyblok-settings.json', import.meta.url), 'utf8'));

/** The fixture, as a site renders it */
const EXPECTED = Object.freeze({
  columns: [
    {
      label: 'Solutions',
      items: [
        { label: 'Agriculture', href: 'https://www.caitlyn.ai/agriculture', kind: 'link', external: false },
        { label: 'Construction & Engineering', href: 'https://www.caitlyn.ai/construction-engineering', kind: 'link', external: false },
        { label: 'Financial Services', href: 'https://www.caitlyn.ai/financial-services', kind: 'link', external: false },
        { label: 'Media & Culture', href: 'https://www.caitlyn.ai/media-and-culture', kind: 'link', external: false },
      ],
    },
    {
      label: 'About',
      items: [
        { label: 'Product', href: 'https://www.caitlyn.ai/product', kind: 'link', external: false },
        { label: 'Resources', href: 'https://www.caitlyn.ai/resources', kind: 'link', external: false },
        { label: 'Company', href: 'https://www.caitlyn.ai/company', kind: 'link', external: false },
        { label: 'Contact', href: 'https://www.caitlyn.ai/contact', kind: 'button', external: false },
      ],
    },
    {
      label: 'Follow',
      items: [
        { label: 'Linkedin', href: 'https://www.linkedin.com/company/caitlyn/', kind: 'link', external: true },
        { label: 'Youtube', href: 'https://www.youtube.com/@Caitlyn-ai/videos', kind: 'link', external: true },
      ],
    },
  ],
  secondary: [{ label: 'Privacy Policy', href: 'https://www.caitlyn.ai/privacy-policy', external: false }],
});

const quiet = () => {};
const fromFixture = (options = {}) => normaliseFooter(settings.story.content, { links: settings.links, warn: quiet, ...options });

/**
 * A fetch that answers each URL it is given from `routes`, the first prefix that matches (a status, an Error to throw,
 * HANG to answer nothing until the request's signal aborts it, a string sent with 200 as a body that isn't JSON, or
 * anything else sent with 200 as JSON), and records them, with whether each had a signal.
 */
const HANG = Symbol('hang');
function fakeFetch(routes) {
  const calls = [];
  const signals = [];
  const fetch = async (url, { signal } = {}) => {
    calls.push(String(url));
    signals.push(signal instanceof AbortSignal);
    const key = Object.keys(routes).find((prefix) => String(url).startsWith(prefix));
    const answer = key === undefined ? 404 : routes[key];
    if (answer === HANG) {
      return new Promise((resolve, reject) => {
        if (!signal) return; // never settles: a fetch with no timeout would hang the test
        signal.addEventListener('abort', () => reject(signal.reason), { once: true });
      });
    }
    if (answer instanceof Error) throw answer;
    const status = typeof answer === 'number' ? answer : 200;
    const json = async () => {
      if (typeof answer === 'string') throw new SyntaxError(`Unexpected token '<', "${answer.slice(0, 10)}" is not valid JSON`);
      return answer;
    };
    return { ok: status < 400, status, json };
  };
  return Object.assign(fetch, { calls, signals });
}

const SPACE = 'https://api.storyblok.com/v2/cdn/spaces/me';
const STORYBLOK = 'https://api.storyblok.com/v2/cdn/stories/';
const LIVE = 'https://build.caitlyn.ai/caitlyn-footer.json';
const space = { space: { version: 1797546342 } };

test('the settings entry becomes the three columns and the bottom row caitlyn.ai shows', () => {
  assert.deepEqual(fromFixture(), EXPECTED);
});

test('a page link takes its slug from the resolved pages; one Storyblok did not resolve keeps its cached slug, with a warning', () => {
  // Resources points at a page that has since been replaced (as in caitlyn.ai's own data): caitlyn.ai still links it at
  // its cached slug, and so does the footer
  const warnings = [];
  assert.deepEqual(fromFixture({ warn: (message) => warnings.push(message) }), EXPECTED);
  assert.deepEqual(warnings, [
    `caitlyn.ai footer: "Resources" links to a page Storyblok didn't resolve (unpublished, deleted or replaced), so it goes to https://www.caitlyn.ai/resources, as on caitlyn.ai.`,
  ]);
  // A resolved page's full slug wins over the slug cached on the link
  const pages = new Map([['u1', { uuid: 'u1', full_slug: 'case-studies/far' }]]);
  assert.equal(linkHref({ linktype: 'story', id: 'u1', cached_url: 'old' }, pages), 'https://www.caitlyn.ai/case-studies/far');
  assert.equal(linkHref({ linktype: 'story', id: 'x', cached_url: 'old', story: { full_slug: 'new' } }), 'https://www.caitlyn.ai/new');
  // Without the resolved pages (an older response), nothing is warned about
  const none = [];
  normaliseFooter(settings.story.content, { warn: (message) => none.push(message) });
  assert.deepEqual(none, []);
});

test('a page of caitlyn.ai is its slug on caitlyn.ai: no doubled slash, a trailing slash kept, the home page at the root', () => {
  assert.equal(linkHref({ linktype: 'story', id: 'x', cached_url: 'resources' }), 'https://www.caitlyn.ai/resources');
  assert.equal(linkHref({ linktype: 'story', id: 'x', cached_url: '/resources' }), 'https://www.caitlyn.ai/resources');
  assert.equal(linkHref({ linktype: 'story', id: 'x', cached_url: 'webinars/' }), 'https://www.caitlyn.ai/webinars/');
  assert.equal(linkHref({ linktype: 'story', id: 'x', cached_url: 'home' }), 'https://www.caitlyn.ai/');
  assert.equal(linkHref({ linktype: 'url', url: 'https://docs.caitlyn.ai/', cached_url: 'https://docs.caitlyn.ai/' }), 'https://docs.caitlyn.ai/');
  assert.equal(linkHref({ linktype: 'email', email: 'hello@example.com' }), 'mailto:hello@example.com');
});

test('a page link keeps its anchor; one whose page has no slug is left out with a warning, not sent to the home page', () => {
  assert.equal(linkHref({ linktype: 'story', id: 'x', cached_url: 'about', anchor: 'team' }), 'https://www.caitlyn.ai/about#team');
  assert.equal(linkHref({ linktype: 'story', id: 'x', cached_url: 'home', anchor: '#contact' }), 'https://www.caitlyn.ai/#contact');
  assert.equal(linkHref({ linktype: 'story', id: 'x', cached_url: 'about', anchor: '' }), 'https://www.caitlyn.ai/about');
  assert.equal(linkHref({ linktype: 'story', id: 'x', cached_url: '' }), null);
  assert.equal(linkHref({ linktype: 'story', id: 'x', cached_url: ' ', story: { full_slug: '' } }), null);

  const warnings = [];
  const footer = normaliseFooter(
    {
      footer_menu_primary: [{ label: 'About', items: [{ label: 'Team', component: 'link', link: { linktype: 'story', id: 'gone', cached_url: '' } }] }],
      footer_menu_secondary: [{ label: 'Privacy Policy', link: { linktype: 'story', id: 'gone', cached_url: '' } }],
    },
    { warn: (message) => warnings.push(message), links: settings.links },
  );
  assert.deepEqual(footer, { columns: [{ label: 'About', items: [] }], secondary: [] });
  assert.deepEqual(warnings, [
    'caitlyn.ai footer: "Team" links to a page with no slug in Storyblok, so it is left out.',
    'caitlyn.ai footer: "Privacy Policy" links to a page with no slug in Storyblok, so it is left out.',
  ]);
});

test('a URL or asset resolves against caitlyn.ai; mailto:, tel: and absolute URLs stay as they are; www. goes over https', () => {
  const url = (address) => linkHref({ linktype: 'url', url: address, cached_url: address });
  assert.equal(url('/pricing'), 'https://www.caitlyn.ai/pricing');
  assert.equal(url('pricing?plan=team#faq'), 'https://www.caitlyn.ai/pricing?plan=team#faq');
  assert.equal(url('mailto:hello@example.com'), 'mailto:hello@example.com');
  assert.equal(url('tel:+6491234567'), 'tel:+6491234567');
  assert.equal(url('https://www.linkedin.com/company/example/'), 'https://www.linkedin.com/company/example/');
  assert.equal(url('http://example.com/a'), 'http://example.com/a');
  assert.equal(url('www.youtube.com/@example'), 'https://www.youtube.com/@example');
  assert.equal(url('//cdn.example.com/x.pdf'), 'https://cdn.example.com/x.pdf');
  assert.equal(linkHref({ linktype: 'asset', url: '/files/brochure.pdf' }), 'https://www.caitlyn.ai/files/brochure.pdf');
  assert.equal(linkHref({ linktype: 'asset', url: 'https://a.storyblok.com/f/1/brochure.pdf' }), 'https://a.storyblok.com/f/1/brochure.pdf');
  assert.equal(url(''), null);
});

test('only https:, http:, mailto: and tel: addresses are linked; anything else is left out with a warning', () => {
  for (const href of ['https://a.example/', 'http://a.example/', 'mailto:a@example.com', 'tel:+6491234567']) assert.equal(safeHref(href), true, href);
  for (const href of ['javascript:alert(1)', 'JavaScript:alert(1)', 'data:text/html,<p>', 'vbscript:x', 'file:///etc/passwd', 'ftp://a.example/', 'not a url']) {
    assert.equal(safeHref(href), false, href);
  }
  const warnings = [];
  const item = (label, url) => ({ label, component: 'link', link: { linktype: 'url', url } });
  const footer = normaliseFooter(
    {
      footer_menu_primary: [{ label: 'Links', items: [item('Script', 'javascript:alert(1)'), item('Data', ' data:text/html,<script>x</script>'), item('Docs', 'https://docs.caitlyn.ai/')] }],
      footer_menu_secondary: [item('Email', 'mailto:hello@example.com'), { label: 'Mail script', link: { linktype: 'email', email: 'x"><script>' } }],
    },
    { warn: (message) => warnings.push(message) },
  );
  assert.deepEqual(footer.columns[0].items.map((i) => i.label), ['Docs']);
  assert.deepEqual(footer.secondary.map((i) => i.label), ['Email', 'Mail script']);
  assert.equal(warnings.length, 2);
  assert.match(warnings[0], /^caitlyn\.ai footer: "Script" links to "javascript:alert\(1\)", which isn't an https:, http:, mailto: or tel: address, so it is left out\.$/);
  assert.match(warnings[1], /"Data" links to "data:text\/html/);
});

test('missing or empty fields leave out what has nothing to show, and never throw', () => {
  assert.deepEqual(normaliseFooter(undefined), { columns: [], secondary: [] });
  assert.deepEqual(normaliseFooter({ footer_menu_primary: 'nope', footer_menu_secondary: null }, { links: 'nope' }), { columns: [], secondary: [] });
  const footer = normaliseFooter(
    {
      footer_menu_primary: [
        { label: ' ', items: [] },
        {
          label: 'Resources',
          items: [
            { label: 'User Guides', component: 'link', link: { linktype: 'url', url: 'https://docs.caitlyn.ai/' } },
            { label: '', component: 'link', link: { linktype: 'url', url: 'https://example.com/' } },
            { label: 'No link', component: 'link', link: { linktype: 'url', url: '', cached_url: '' } },
            { label: 'No field', component: 'link' },
          ],
        },
      ],
      footer_menu_secondary: [{ label: 'Privacy Policy', link: { linktype: 'story', id: '', cached_url: '' } }],
    },
    { warn: quiet },
  );
  assert.deepEqual(footer, {
    columns: [{ label: 'Resources', items: [{ label: 'User Guides', href: 'https://docs.caitlyn.ai/', kind: 'link', external: false }] }],
    secondary: [],
  });
});

test('the cache version is the space version, or the time now when the space cannot be read', async () => {
  const now = () => 1_800_000_000_123;
  assert.equal(await storyblokCacheVersion({ token: 't', fetch: fakeFetch({ [SPACE]: space }), now }), 1797546342);
  for (const answer of [500, new Error('getaddrinfo ENOTFOUND'), '<html>', { space: {} }, { space: { version: 'x' } }]) {
    assert.equal(await storyblokCacheVersion({ token: 't', fetch: fakeFetch({ [SPACE]: answer }), now }), 1_800_000_000);
  }
});

test('fetchCaitlynFooter reads the published settings entry with the token and a fresh cache version, and throws when it cannot', async () => {
  const fetch = fakeFetch({ [SPACE]: space, [STORYBLOK]: settings });
  assert.deepEqual(await fetchCaitlynFooter({ token: 'public token', fetch, warn: quiet }), EXPECTED);
  assert.deepEqual(fetch.calls, [
    'https://api.storyblok.com/v2/cdn/spaces/me?token=public%20token',
    'https://api.storyblok.com/v2/cdn/stories/settings?version=published&resolve_links=link&cv=1797546342&token=public%20token',
  ]);
  // No space to read: the time now is the cache version
  const fallback = fakeFetch({ [SPACE]: 503, [STORYBLOK]: settings });
  await fetchCaitlynFooter({ token: 't', fetch: fallback, warn: quiet, now: () => 1_800_000_000_000 });
  assert.match(fallback.calls[1], /&cv=1800000000&token=t$/);

  await assert.rejects(fetchCaitlynFooter({ token: '', fetch }), /no Storyblok token/);
  await assert.rejects(fetchCaitlynFooter({ token: 't', fetch: fakeFetch({ [SPACE]: space, [STORYBLOK]: 401 }) }), /answered 401/);
  await assert.rejects(fetchCaitlynFooter({ token: 't', fetch: fakeFetch({ [SPACE]: space, [STORYBLOK]: { story: { content: {} } } }) }), /no footer columns/);
});

test('loadCaitlynFooter falls back to the saved copy, with a warning, whenever Storyblok cannot be read', async () => {
  const warnings = [];
  const warn = (message) => warnings.push(message);
  assert.deepEqual(await loadCaitlynFooter({ token: '', warn }), { footer: savedFooter(), source: 'saved' });
  assert.equal(warnings.length, 0, 'no token is not a failure: a local build simply shows the saved copy');

  for (const answer of [500, new Error('getaddrinfo ENOTFOUND api.storyblok.com'), { story: {} }]) {
    const loaded = await loadCaitlynFooter({ token: 't', fetch: fakeFetch({ [SPACE]: space, [STORYBLOK]: answer }), warn });
    assert.deepEqual(loaded, { footer: savedFooter(), source: 'saved' });
  }
  assert.equal(warnings.length, 3);
  assert.match(warnings[1], /could not read it from Storyblok \(getaddrinfo ENOTFOUND/);

  const fresh = { ...settings, story: { content: { ...settings.story.content, footer_menu_secondary: [] } } };
  const loaded = await loadCaitlynFooter({ token: 't', fetch: fakeFetch({ [SPACE]: space, [STORYBLOK]: fresh }), warn: quiet });
  assert.equal(loaded.source, 'storyblok');
  assert.deepEqual(loaded.footer, { ...EXPECTED, secondary: [] });
});

test('footerRefreshNeeded: only when Storyblok has a footer the live site does not show', async () => {
  const check = (live, storyblok = settings) =>
    footerRefreshNeeded({ token: 't', liveUrl: LIVE, warn: quiet, fetch: fakeFetch({ [SPACE]: space, [STORYBLOK]: storyblok, [LIVE]: live }) });
  // The result, less the footer read from Storyblok, which every result that read it carries
  const verdict = async (live) => {
    const { footer, ...rest } = await check(live);
    assert.deepEqual(footer, EXPECTED, 'the footer read from Storyblok, for a build to be checked against');
    return rest;
  };

  assert.deepEqual(await verdict(structuredClone(EXPECTED)), { needed: false, reason: `${LIVE} already shows caitlyn.ai's footer` });

  // The same footer with its keys in another order is still the same footer
  const reverseKeys = (value) =>
    Array.isArray(value)
      ? value.map(reverseKeys)
      : value && typeof value === 'object'
        ? Object.fromEntries(Object.entries(value).reverse().map(([key, v]) => [key, reverseKeys(v)]))
        : value;
  const reordered = reverseKeys(EXPECTED);
  assert.notEqual(JSON.stringify(reordered), JSON.stringify(EXPECTED));
  assert.equal(canonicalJson(reordered), canonicalJson(EXPECTED));
  assert.deepEqual(await verdict(reordered), { needed: false, reason: `${LIVE} already shows caitlyn.ai's footer` });

  const changed = structuredClone(EXPECTED);
  changed.columns[0].items.pop();
  assert.deepEqual(await verdict(changed), { needed: true, reason: `caitlyn.ai's footer differs from ${LIVE}` });

  // Only a 404 is no footer: the live site answers a missing file with one
  assert.deepEqual(await verdict(404), { needed: true, reason: `${LIVE} has no footer to compare with` });

  // Any other answer that isn't the footer is unreadable, not missing: a rebuild could put back a footer already live
  for (const [answer, reason] of [
    [500, /could not read https:\/\/build\.caitlyn\.ai\/caitlyn-footer\.json \(it answered 500\)/],
    [403, /\(it answered 403\)/],
    [new Error('getaddrinfo ENOTFOUND build.caitlyn.ai'), /\(getaddrinfo ENOTFOUND build\.caitlyn\.ai\)/],
    ['<!DOCTYPE html><p>Error</p>', /is not valid JSON/],
  ]) {
    const result = await verdict(answer);
    assert.equal(result.needed, false, String(answer));
    assert.equal(result.unreadable, true, String(answer));
    assert.match(result.reason, reason);
  }

  const unreadable = await check(EXPECTED, 503);
  assert.equal(unreadable.needed, false);
  assert.equal(unreadable.unreadable, true);
  assert.equal(unreadable.footer, undefined, 'no footer from Storyblok when it could not be read');
  assert.match(unreadable.reason, /could not read the footer from Storyblok/);
});

test('every request has a timeout: Storyblok or a live site that answers nothing is unreadable', async () => {
  const timeoutMs = 20;
  // The space: the cache version falls back to the time now, and the footer is still read
  const slowSpace = fakeFetch({ [SPACE]: HANG, [STORYBLOK]: settings });
  const footer = await fetchCaitlynFooter({ token: 't', fetch: slowSpace, warn: quiet, now: () => 1_800_000_000_000, timeoutMs });
  assert.deepEqual(footer, EXPECTED);
  assert.match(slowSpace.calls[1], /&cv=1800000000&/);

  // The settings entry: unreadable, so nothing to rebuild and the saved copy shown
  const slowSettings = fakeFetch({ [SPACE]: space, [STORYBLOK]: HANG, [LIVE]: EXPECTED });
  const refresh = await footerRefreshNeeded({ token: 't', liveUrl: LIVE, fetch: slowSettings, warn: quiet, timeoutMs });
  assert.equal(refresh.needed, false);
  assert.equal(refresh.unreadable, true);
  assert.match(refresh.reason, /could not read the footer from Storyblok \(.*(timeout|aborted)/i);
  const loaded = await loadCaitlynFooter({ token: 't', fetch: fakeFetch({ [SPACE]: space, [STORYBLOK]: HANG }), warn: quiet, timeoutMs });
  assert.equal(loaded.source, 'saved');

  // The live copy: unreadable too, so nothing is rebuilt
  const slowLive = fakeFetch({ [SPACE]: space, [STORYBLOK]: settings, [LIVE]: HANG });
  const live = await footerRefreshNeeded({ token: 't', liveUrl: LIVE, fetch: slowLive, warn: quiet, timeoutMs });
  assert.equal(live.needed, false);
  assert.equal(live.unreadable, true);
  assert.match(live.reason, /could not read https:\/\/build\.caitlyn\.ai\/caitlyn-footer\.json \(.*(timeout|aborted)/i);
  assert.deepEqual(slowLive.signals, [true, true, true], 'the space, the settings entry and the live copy each have a timeout');
});
