// What pages tell search engines: the docs kit's route middleware (docs/kit/src/seo/route-middleware.ts, which says
// what it does) with build.caitlyn.ai's names. A page with a twin of the same name says which it is: an HTTP API page
// "(HTTP API)", beside its SDK reference page, and a CLI recipe "(CLI)", beside its guide. The breadcrumb trails are
// scripts/docs-build.mjs's (src/generated/breadcrumbs.json), and it checks all of this in the built pages.
import { docsRouteMiddleware, type Step } from '@custom-d/caitlyn-docs-kit/seo/route-middleware';
import { HOME_TITLE, LIVE_URL, SITE_TITLE, TITLE_SUFFIX, twinMarker } from '../../../scripts/docs-sitemap.mjs';
import breadcrumbs from './generated/breadcrumbs.json';

export const onRequest = docsRouteMiddleware({
  liveUrl: LIVE_URL,
  siteTitle: SITE_TITLE,
  homeTitle: HOME_TITLE,
  titleSuffix: TITLE_SUFFIX,
  breadcrumbs: breadcrumbs as Record<string, Step[]>,
  twinMarker,
});
