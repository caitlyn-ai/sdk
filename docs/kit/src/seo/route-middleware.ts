// What a docs site's pages tell search engines, on top of the head every page gets (the site's astro.config.mjs). A site
// calls docsRouteMiddleware with its own names and exports the result as onRequest from the file Starlight's
// routeMiddleware option names.
//
// - The 404 page is never indexed, live build or not: it is served with a 404 status for any address the site does
//   not have, so it is not a page of its own to list.
// - The home page's tab and search-result title is homeTitle. Starlight titles a page "<page> | <site>", and the home
//   page's own title is the site's, which would read "<site> | <site>".
// - Structured data (JSON-LD), the two kinds search results show for docs: the home page names the site (WebSite), so
//   a result says siteTitle; every other page has its breadcrumb trail (BreadcrumbList), which a result shows in
//   place of its address. The trails are the site build's.
// - Every title ends with titleSuffix, short enough that a search result shows the page's own words. A page with a
//   twin of the same name says which it is (twinMarker), and its og:title says the same.
// - Every page names its Markdown copy (the same address with .md for the trailing slash; the landing page's is
//   /index.md) as an alternate, for a tool that would rather read Markdown than the page with its sidebar.
//
// builtPageProblems (./built-pages.mjs) checks the built pages for all of these.
import { defineRouteMiddleware } from '@astrojs/starlight/route-data';

export type Step = { name: string; url: string };

export interface DocsRouteMiddlewareOptions {
  /** The live site's address, without a trailing slash: https://docs.caitlyn.ai */
  liveUrl: string;
  /** The site's name, as the WebSite JSON-LD gives it */
  siteTitle: string;
  /** The home page's title in a browser tab and a search result */
  homeTitle: string;
  /** The end of every other page's title, such as "| Caitlyn docs" */
  titleSuffix: string;
  /** Each page's breadcrumb trail, by its address without its slashes */
  breadcrumbs: Record<string, Step[]>;
  /** What sets a page's title apart from a twin of the same name, by its address without its slashes; '' for none */
  twinMarker?: (slug: string) => string;
}

// JSON in a <script>: "<" escaped, so no text can close the element
const jsonLd = (data: object) => ({ tag: 'script' as const, attrs: { type: 'application/ld+json' }, content: JSON.stringify(data).replace(/</g, '\\u003c') });

export function docsRouteMiddleware({ liveUrl, siteTitle, homeTitle, titleSuffix, breadcrumbs, twinMarker = () => '' }: DocsRouteMiddlewareOptions) {
  return defineRouteMiddleware((context) => {
    const route = context.locals.starlightRoute;
    const slug = context.url.pathname.replace(/^\/|\/$/g, '');
    if (route.id === '404') {
      for (const tag of route.head) if (tag.tag === 'meta' && tag.attrs?.name === 'robots') tag.attrs.content = 'noindex';
      return;
    }
    route.head.push({ tag: 'link', attrs: { rel: 'alternate', type: 'text/markdown', href: `/${slug || 'index'}.md` } });
    const marker = twinMarker(slug);
    for (const tag of route.head) {
      if (tag.tag === 'title' && typeof tag.content === 'string') tag.content = `${route.entry.data.title}${marker} ${titleSuffix}`;
      if (marker && tag.tag === 'meta' && (tag.attrs?.property === 'og:title' || tag.attrs?.name === 'twitter:title')) tag.attrs.content = `${route.entry.data.title}${marker}`;
    }
    if (slug === '') {
      for (const tag of route.head) {
        if (tag.tag === 'title') tag.content = homeTitle;
        if (tag.tag === 'meta' && (tag.attrs?.property === 'og:title' || tag.attrs?.name === 'twitter:title')) tag.attrs.content = homeTitle;
      }
      route.head.push(jsonLd({ '@context': 'https://schema.org', '@type': 'WebSite', name: siteTitle, url: `${liveUrl}/` }));
      return;
    }
    const trail = breadcrumbs[slug];
    if (trail) {
      route.head.push(
        jsonLd({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: trail.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.name, item: s.url })),
        }),
      );
    }
  });
}
