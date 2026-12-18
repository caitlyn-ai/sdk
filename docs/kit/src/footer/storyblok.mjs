// caitlyn.ai's footer, as its CMS (Storyblok) holds it, for a docs site to show the same footer as caitlyn.ai.
//
// caitlyn.ai keeps its footer in the `settings` entry of its Storyblok space: `footer_menu_primary`, the columns
// (each a link group with a label and its links; a link shown as a button has the component `button`), and
// `footer_menu_secondary`, the links on the bottom row (the Privacy Policy). A site reads them when it builds, with a
// public token (STORYBLOK_TOKEN: it reads published entries only), so a change published there reaches the
// docs sites with their next build. Without a token, or when Storyblok can't be read, the build uses the copy saved
// here (caitlyn-ai-footer.json) and says so: a failed read never fails a build.
import fs from 'node:fs';

/**
 * The settings entry, published version only, with the pages its links point to (`links`). Storyblok answers a first
 * request with a redirect to a cached one; `cv` (storyblokCacheVersion) asks for the space's latest.
 */
export const STORYBLOK_SETTINGS_URL = 'https://api.storyblok.com/v2/cdn/stories/settings?version=published&resolve_links=link';
/** The space itself: its `version` is the cache version that names everything published so far. */
export const STORYBLOK_SPACE_URL = 'https://api.storyblok.com/v2/cdn/spaces/me';
/** Where caitlyn.ai's own pages are, for the footer's links to them (Storyblok stores those as page slugs). */
export const CAITLYN_AI = 'https://www.caitlyn.ai';
/** Where a built site publishes the footer it shows, for a later run to compare with (footerRefreshNeeded). */
export const FOOTER_JSON = 'caitlyn-footer.json';
/** The only kinds of address a footer link may have: anything else (javascript:, data:, …) is left out. */
export const SAFE_PROTOCOLS = new Set(['https:', 'http:', 'mailto:', 'tel:']);
/** How long a request to Storyblok or the live site may take, its body included, before it counts as failed. */
export const FETCH_TIMEOUT_MS = 15_000;

const SAVED = new URL('./caitlyn-ai-footer.json', import.meta.url);

/** The copy of caitlyn.ai's footer saved with the kit: what a build shows when it can't read Storyblok. */
export function savedFooter() {
  return JSON.parse(fs.readFileSync(SAVED, 'utf8'));
}

const text = (value) => (typeof value === 'string' ? value.trim() : '');

/** Resolves an address as a link on caitlyn.ai would: mailto:, tel: and absolute URLs as they are, `www.…` and `//…`
 * over https, anything else against caitlyn.ai. */
function absolute(address) {
  if (/^[a-z][a-z0-9+.-]*:/i.test(address)) return address;
  if (address.startsWith('//')) return `https:${address}`;
  if (/^www\./i.test(address)) return `https://${address}`;
  return new URL(address, `${CAITLYN_AI}/`).href;
}

/** Whether an address is one a footer may link to: https:, http:, mailto: or tel:. */
export function safeHref(href) {
  try {
    return SAFE_PROTOCOLS.has(new URL(href).protocol);
  } catch {
    return false;
  }
}

/**
 * A Storyblok link field as an address, as caitlyn.ai resolves it: a page of its own (`story`) at its full slug on
 * caitlyn.ai (the home page at its root), with its `#anchor` when it has one; a URL or asset resolved against
 * caitlyn.ai (absolute); an email address as mailto:. The page's full slug comes from `pages` (the response's `links`,
 * by uuid) or the link's own `story`, else the slug Storyblok cached on the link, as caitlyn.ai falls back to it. Null
 * when it has nowhere to go, including a page link with no slug at all: a footer link to nothing is better left out
 * than sent to the home page. Not checked for safety here: footerLink does that.
 */
export function linkHref(link, pages = new Map()) {
  if (!link || typeof link !== 'object') return null;
  switch (link.linktype) {
    case 'story': {
      const slug = text(pages.get(link.id)?.full_slug) || text(link.story?.full_slug) || text(link.cached_url);
      if (!slug) return null;
      const path = slug === 'home' ? '' : slug.replace(/^\/+/, '');
      const anchor = text(link.anchor).replace(/^#/, '');
      return `${CAITLYN_AI}/${path}${anchor ? `#${anchor}` : ''}`;
    }
    case 'email': {
      const address = text(link.email) || text(link.cached_url);
      return address ? `mailto:${address}` : null;
    }
    case 'url':
    case 'asset':
    default: {
      const address = text(link.url) || text(link.cached_url);
      return address ? absolute(address) : null;
    }
  }
}

/**
 * One link, or null when it has no label or nowhere to go. A link set to open in a new tab is `external`. Left out
 * with a warning: a page link with no slug, and an address that isn't https:, http:, mailto: or tel:. A page link
 * Storyblok didn't resolve (`pages` has no page with its uuid: the page was unpublished, deleted or replaced) is
 * warned about, and kept at the slug Storyblok cached on it, which is where caitlyn.ai's footer sends it too.
 */
function footerLink(item, { warn, pages }) {
  const label = text(item?.label);
  if (!label) return null;
  const link = item?.link;
  const href = linkHref(link, pages);
  if (!href) {
    if (link?.linktype === 'story') warn(`caitlyn.ai footer: "${label}" links to a page with no slug in Storyblok, so it is left out.`);
    return null;
  }
  if (!safeHref(href)) {
    warn(`caitlyn.ai footer: "${label}" links to ${JSON.stringify(href.slice(0, 40))}, which isn't an https:, http:, mailto: or tel: address, so it is left out.`);
    return null;
  }
  if (link.linktype === 'story' && pages.size && link.id && !pages.has(link.id) && !link.story) {
    warn(`caitlyn.ai footer: "${label}" links to a page Storyblok didn't resolve (unpublished, deleted or replaced), so it goes to ${href}, as on caitlyn.ai.`);
  }
  return { label, href, external: link.target === '_blank' };
}

/**
 * The settings entry's content as the footer a site renders, with `links`, the pages its links point to (the
 * response's `links`, from resolve_links=link):
 * `{ columns: [{ label, items: [{ label, href, kind: 'link' | 'button', external }] }], secondary: [{ label, href, external }] }`.
 * A column or link with nothing to show is left out, as caitlyn.ai leaves it out.
 */
export function normaliseFooter(content, { warn = console.warn, links = [] } = {}) {
  const pages = new Map((Array.isArray(links) ? links : []).filter((page) => page?.uuid).map((page) => [page.uuid, page]));
  const options = { warn, pages };
  const groups = Array.isArray(content?.footer_menu_primary) ? content.footer_menu_primary : [];
  const columns = groups
    .map((group) => ({
      label: text(group?.label),
      items: (Array.isArray(group?.items) ? group.items : [])
        .map((item) => {
          const link = footerLink(item, options);
          return link && { label: link.label, href: link.href, kind: item.component === 'button' ? 'button' : 'link', external: link.external };
        })
        .filter(Boolean),
    }))
    .filter((column) => column.label || column.items.length);
  const secondary = (Array.isArray(content?.footer_menu_secondary) ? content.footer_menu_secondary : []).map((item) => footerLink(item, options)).filter(Boolean);
  return { columns, secondary };
}

/**
 * The space's cache version (its `version`), so a read gets what was published last rather than what Storyblok's CDN
 * cached before: the time now when the space can't be read, which Storyblok also takes as fresh.
 */
export async function storyblokCacheVersion({ token, fetch = globalThis.fetch, now = Date.now, timeoutMs = FETCH_TIMEOUT_MS } = {}) {
  try {
    const response = await fetch(`${STORYBLOK_SPACE_URL}?token=${encodeURIComponent(token)}`, {
      redirect: 'follow',
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (response.ok) {
      const version = (await response.json())?.space?.version;
      if (Number.isSafeInteger(version) && version > 0) return version;
    }
  } catch {
    // The time below is as fresh
  }
  return Math.floor(now() / 1000);
}

/** Reads the footer from Storyblok. Throws when it can't be read or has no columns, so a caller can fall back. */
export async function fetchCaitlynFooter({ token, fetch = globalThis.fetch, warn = console.warn, now, timeoutMs = FETCH_TIMEOUT_MS } = {}) {
  if (!token) throw new Error('no Storyblok token (STORYBLOK_TOKEN)');
  const cv = await storyblokCacheVersion({ token, fetch, now, timeoutMs });
  const response = await fetch(`${STORYBLOK_SETTINGS_URL}&cv=${cv}&token=${encodeURIComponent(token)}`, {
    redirect: 'follow',
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new Error(`Storyblok answered ${response.status}`);
  const body = await response.json();
  const footer = normaliseFooter(body?.story?.content, { warn, links: body?.links });
  if (!footer.columns.length) throw new Error('the settings entry has no footer columns');
  return footer;
}

/**
 * The footer a build shows: Storyblok's when STORYBLOK_TOKEN is set and it can be read, otherwise the saved copy.
 * Never throws. `source` says which, for the build's log.
 */
export async function loadCaitlynFooter({ token = process.env.STORYBLOK_TOKEN, fetch, warn = console.warn, now, timeoutMs } = {}) {
  if (!token) return { footer: savedFooter(), source: 'saved' };
  try {
    return { footer: await fetchCaitlynFooter({ token, fetch, warn, now, timeoutMs }), source: 'storyblok' };
  } catch (error) {
    warn(`caitlyn.ai footer: could not read it from Storyblok (${error.message}), so the saved copy is shown.`);
    return { footer: savedFooter(), source: 'saved' };
  }
}

/** JSON with its keys in order, so two copies of the same footer compare equal. */
export function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

/**
 * Whether a site needs rebuilding for caitlyn.ai's footer: true when Storyblok's footer differs from the one the live
 * site published at `liveUrl` (its caitlyn-footer.json), or the live site has none (a 404: the site answers a missing
 * file with one). False, with the reason, when they match. Also false, with `unreadable` set for a caller to warn,
 * when either can't be read: Storyblok at all, or the live site with any other status, a body that isn't JSON, a
 * network error or a timeout,
 * since a rebuild could then put back a footer that is already live, or replace a newer one. `footer` is Storyblok's
 * footer whenever it was read, for a caller to check a build against.
 */
export async function footerRefreshNeeded({
  token = process.env.STORYBLOK_TOKEN,
  liveUrl,
  fetch = globalThis.fetch,
  warn = console.warn,
  now,
  timeoutMs = FETCH_TIMEOUT_MS,
} = {}) {
  let footer;
  try {
    footer = await fetchCaitlynFooter({ token, fetch, warn, now, timeoutMs });
  } catch (error) {
    return { needed: false, unreadable: true, reason: `could not read the footer from Storyblok (${error.message})` };
  }
  let response;
  try {
    response = await fetch(liveUrl, { cache: 'no-store', signal: AbortSignal.timeout(timeoutMs) });
  } catch (error) {
    return { needed: false, unreadable: true, footer, reason: `could not read ${liveUrl} (${error.message})` };
  }
  if (response.status === 404) return { needed: true, footer, reason: `${liveUrl} has no footer to compare with` };
  if (!response.ok) return { needed: false, unreadable: true, footer, reason: `could not read ${liveUrl} (it answered ${response.status})` };
  let live;
  try {
    live = await response.json();
  } catch (error) {
    return { needed: false, unreadable: true, footer, reason: `could not read ${liveUrl} (${error.message})` };
  }
  if (canonicalJson(live) === canonicalJson(footer)) return { needed: false, footer, reason: `${liveUrl} already shows caitlyn.ai's footer` };
  return { needed: true, footer, reason: `caitlyn.ai's footer differs from ${liveUrl}` };
}
