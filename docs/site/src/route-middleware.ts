// What pages tell search engines, on top of the head every page gets (astro.config.mjs).
//
// - The 404 page is never indexed, live build or not: it is served with a 404 status for any address the site does
//   not have, so it is not a page of its own to list.
// - The home page's tab and search-result title is HOME_TITLE. Starlight titles a page "<page> | <site>", and the home
//   page's own title is the site's, which would read "Caitlyn developer docs | Caitlyn developer docs".
// - Structured data (JSON-LD), the two kinds search results show for docs: the home page names the site (WebSite), so
//   a result says "Caitlyn developer docs"; every other page has its breadcrumb trail (BreadcrumbList), which a
//   result shows in place of its address. The trails are scripts/docs-build.mjs's (src/generated/breadcrumbs.json).
// - Every title ends "| Caitlyn docs" (TITLE_SUFFIX), short enough that a search result shows the page's own words.
//   A page with a twin of the same name says which it is: an HTTP API page "(HTTP API)", beside its SDK reference
//   page, and a CLI recipe "(CLI)", beside its guide. Its og:title says the same.
// - Every page names its Markdown copy (the same address with .md for the trailing slash; the landing page's is
//   /index.md) as an alternate, for a tool that would rather read Markdown than the page with its sidebar.
//
// scripts/docs-build.mjs checks all of these in the built pages.
import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { HOME_TITLE, LIVE_URL, SITE_TITLE, TITLE_SUFFIX, twinMarker } from '../../../scripts/docs-sitemap.mjs';
import breadcrumbs from './generated/breadcrumbs.json';

type Step = { name: string; url: string };

// JSON in a <script>: "<" escaped, so no text can close the element
const jsonLd = (data: object) => ({ tag: 'script' as const, attrs: { type: 'application/ld+json' }, content: JSON.stringify(data).replace(/</g, '\\u003c') });

export const onRequest = defineRouteMiddleware((context) => {
  const route = context.locals.starlightRoute;
  const slug = context.url.pathname.replace(/^\/|\/$/g, '');
  if (route.id === '404') {
    for (const tag of route.head) if (tag.tag === 'meta' && tag.attrs?.name === 'robots') tag.attrs.content = 'noindex';
    return;
  }
  route.head.push({ tag: 'link', attrs: { rel: 'alternate', type: 'text/markdown', href: `/${slug || 'index'}.md` } });
  const marker = twinMarker(slug);
  for (const tag of route.head) {
    if (tag.tag === 'title' && typeof tag.content === 'string') tag.content = `${route.entry.data.title}${marker} ${TITLE_SUFFIX}`;
    if (marker && tag.tag === 'meta' && (tag.attrs?.property === 'og:title' || tag.attrs?.name === 'twitter:title')) tag.attrs.content = `${route.entry.data.title}${marker}`;
  }
  if (slug === '') {
    for (const tag of route.head) {
      if (tag.tag === 'title') tag.content = HOME_TITLE;
      if (tag.tag === 'meta' && (tag.attrs?.property === 'og:title' || tag.attrs?.name === 'twitter:title')) tag.attrs.content = HOME_TITLE;
    }
    route.head.push(jsonLd({ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_TITLE, url: `${LIVE_URL}/` }));
    return;
  }
  const trail = (breadcrumbs as Record<string, Step[]>)[slug];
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
