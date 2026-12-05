// The checks a docs site's build runs over its built pages, so what search engines are told is what the site meant
// (./route-middleware.ts and the robots meta in the site's head set it):
//   - every page's robots meta says what the build is: indexed when live, noindex otherwise; the 404 page is never
//     indexed, and Astro's redirect pages carry noindex;
//   - the landing page's structured data names the site (WebSite), and every other page's breadcrumb trail
//     (BreadcrumbList) runs from the site to the page's own canonical address;
//   - the home page's title is its own (homeTitle).
import fs from 'node:fs';
import path from 'node:path';

/** Every .html file under `dir`. */
export const htmlFiles = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? htmlFiles(path.join(dir, d.name)) : d.name.endsWith('.html') ? [path.join(dir, d.name)] : []));

/**
 * The problems in the built site at `site`, as [file, problem] pairs, `file` relative to `site`. `live` is whether this
 * is the live build (DOCS_LIVE=on); `liveUrl`, `siteTitle` and `homeTitle` are the names the site's route middleware
 * was given.
 */
export function builtPageProblems({ site, live, liveUrl, siteTitle, homeTitle }) {
  const problems = [];
  const fail = (file, problem) => problems.push([file, problem]);
  const robotsWant = live ? 'index, follow' : 'noindex';
  for (const file of htmlFiles(site)) {
    const html = fs.readFileSync(file, 'utf8');
    const robots = /<meta name="robots" content="([^"]*)"/.exec(html)?.[1] ?? '';
    const redirect = /^<!doctype html><title>Redirecting to:/.test(html);
    const rel = path.relative(site, file);
    // The 404 page is never indexed
    const want = rel === '404.html' ? 'noindex' : robotsWant;
    if (!robots.startsWith(want) && !(redirect && robots === 'noindex')) fail(rel, `its robots meta is "${robots}", not "${want}" (DOCS_LIVE ${live ? 'is' : 'is not'} on)`);
    if (redirect || rel === '404.html') continue;
    const ld = [...html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)].map((m) => {
      try {
        return JSON.parse(m[1]);
      } catch {
        fail(rel, 'its JSON-LD does not parse');
        return {};
      }
    });
    const canonical = /<link rel="canonical" href="([^"]*)"/.exec(html)?.[1];
    if (rel === 'index.html') {
      if (!ld.some((d) => d['@type'] === 'WebSite' && d.name === siteTitle && d.url === `${liveUrl}/`)) fail(rel, 'it has no WebSite JSON-LD naming the site');
    } else {
      const crumbs = ld.find((d) => d['@type'] === 'BreadcrumbList')?.itemListElement ?? [];
      if (crumbs.length < 2 || crumbs[0].item !== `${liveUrl}/` || crumbs.at(-1).item !== canonical) fail(rel, `its BreadcrumbList JSON-LD does not run from the site to the page's own address (${canonical})`);
    }
  }
  const index = path.join(site, 'index.html');
  const title = fs.existsSync(index) ? /<title>([^<]*)<\/title>/.exec(fs.readFileSync(index, 'utf8'))?.[1] : undefined;
  if (title !== homeTitle) fail('index.html', `its title is "${title}", not "${homeTitle}"`);
  return problems;
}
