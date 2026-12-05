// What the developer site tells search engines (scripts/docs-build.mjs writes it): build.caitlyn.ai's own settings over
// the docs kit's helpers (docs/kit/src/seo/sitemap.mjs, which says how each works). The live build (build.caitlyn.ai)
// publishes a sitemap per section, every page at its canonical address with the date it last changed, sitemap.xml to
// index them, and a robots.txt that names it. Every other build, a merge request's preview above all, publishes no
// sitemap, its robots.txt names none, and every page carries noindex (docs/site/astro.config.mjs).
//
// A build is the live one only when DOCS_LIVE is "on", which .gitlab-ci.yml sets for docs:build on the default branch
// and on a release's v* tag, and nowhere else.
import * as kit from '../docs/kit/src/seo/sitemap.mjs';

export {
  PAGE_DATES_FILE,
  datePages,
  indexNowUrls,
  isLive,
  lastModified,
  metaDescription,
  pageDatesJson,
  pageHash,
  readPageDates,
  robotsMeta,
  sectionFile,
  sitemapXml,
} from '../docs/kit/src/seo/sitemap.mjs';

export const LIVE_URL = 'https://build.caitlyn.ai';

/** The site's name: Starlight's title, the first step of every breadcrumb trail and the WebSite JSON-LD's name. */
export const SITE_TITLE = 'Caitlyn developer docs';

/** The end of every page's title but the home page's (docs/site/src/route-middleware.ts). */
export const TITLE_SUFFIX = '| Caitlyn docs';

/** What sets a page's title apart from its twin of the same name: an HTTP API page from its SDK reference page, a CLI
 * recipe from its guide. `slug` is the page's address without its slashes. */
export const twinMarker = (slug) => (/^api\/./.test(slug) ? ' (HTTP API)' : /^cli\/recipes\/./.test(slug) ? ' (CLI)' : '');

/** The home page's title in a browser tab and a search result (docs/site/src/route-middleware.ts). */
export const HOME_TITLE = `${SITE_TITLE}: the v3 API, SDKs and CLI`;

/** The sections the live sitemap is split into, one sitemap each. A page belongs to the section its address starts
 * with; every other page (the start pages, guides, embed, sign-in, tools) to `guides`. */
export const SITEMAP_SECTIONS = ['guides', 'sdk', 'api', 'cli', 'errors'];
export const sitemapSection = (loc) => kit.sitemapSection(loc, SITEMAP_SECTIONS);
export const sitemapSections = (urls) => kit.sitemapSections(urls, SITEMAP_SECTIONS);

/** sitemap.xml: the index of the section sitemaps, each with its newest page's date. */
export const sitemapIndexXml = (sections, base = LIVE_URL) => kit.sitemapIndexXml(sections, base);

/** robots.txt: the live build names its sitemap; any other build names none. */
export const robotsTxt = ({ live, base = LIVE_URL }) => kit.robotsTxt({ live, base });

/** IndexNow's key for build.caitlyn.ai, public by design, served at the site's root as <key>.txt (docs/site/public). */
export const INDEXNOW_KEY = '1e98444465a125d1c7b71a3f23413464';

/** The IndexNow request body for `urls`. */
export const indexNowBody = (urls, base = LIVE_URL) => kit.indexNowBody(urls, base, INDEXNOW_KEY);
