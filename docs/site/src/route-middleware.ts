// What two pages tell search engines, on top of the head every page gets (astro.config.mjs).
//
// - The 404 page is never indexed, live build or not: it is served with a 404 status for any address the site does
//   not have, so it is not a page of its own to list.
// - The home page's tab and search-result title is HOME_TITLE. Starlight titles a page "<page> | <site>", and the home
//   page's own title is the site's, which would read "Caitlyn developer docs | Caitlyn developer docs".
//
// scripts/docs-build.mjs checks both in the built pages.
import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { HOME_TITLE } from '../../../scripts/docs-sitemap.mjs';

export const onRequest = defineRouteMiddleware((context) => {
  const route = context.locals.starlightRoute;
  if (route.id === '404') {
    for (const tag of route.head) if (tag.tag === 'meta' && tag.attrs?.name === 'robots') tag.attrs.content = 'noindex';
  }
  if (route.id === '' || route.id === 'index') {
    for (const tag of route.head) {
      if (tag.tag === 'title') tag.content = HOME_TITLE;
      if (tag.tag === 'meta' && (tag.attrs?.property === 'og:title' || tag.attrs?.name === 'twitter:title')) tag.attrs.content = HOME_TITLE;
    }
  }
});
