# The Caitlyn docs kit

`@custom-d/caitlyn-docs-kit`: what the Caitlyn docs sites share, so each site has one copy of it. build.caitlyn.ai
(`docs/site` in this repository) is built on it, as is any other Caitlyn docs site. Each site keeps its own pages,
navigation, generators and settings.

| Part | Import | What it is |
| --- | --- | --- |
| Theme | `styles/caitlyn.css`, `styles/components.css` | The Caitlyn Design System for Starlight: tokens, web fonts, the hero, inline code, tables, code blocks, the sidebar and its sections, "What's next" cards, "Was this page useful?", previous and next, the page header, numbered steps, screenshots, page changes and a command to copy. A site's own stylesheet loads after `components.css`. |
| Code blocks | `expressive-code`, `code-theme` | `caitlynExpressiveCode()`, Starlight's `expressiveCode` option, and its monochrome theme. |
| Components | `components/Hero.astro`, `Pagination.astro`, `NextCards.astro`, `Feedback.astro`, `CaitlynWidget.astro`, `SiteSwitch.astro`, `MobileMenuFooter.astro`, `CrossSiteCards.astro` | The landing hero with the animated orb (for a splash page: it runs edge to edge and centres the page's column), previous and next, the cards, the feedback panel, the Ask Caitlyn widget (`agentId`, `aliasId`: the site's own docs agent), the top bar's switch between the docs sites (`current`, this site's name; `other`, the other site's `label` and `href`), the mobile menu's foot with the same way across (`other`; a site's `MobileMenuFooter` override renders it, as the switch drops its link below 23rem on a page with a sidebar), and the cards that lead out to the other site at the end of a page (`links`, each `href`, `title`, `site` and `text`). |
| Scripts | `scripts/orb.ts`, `scripts/copy-command.ts` | The hero's orb, and a button that copies a command. |
| Markdown plugins | `plugins/remark-heading-ids`, `plugins/rehype-tables`, `plugins/rehype-lead` | `{#id}` heading ids, tables that read at any width, and the lead paragraph. |
| Search engines | `seo`, `seo/route-middleware`, `seo/built-pages` | Sitemaps per section with honest dates, robots.txt, IndexNow, meta descriptions (`descriptionProblem` checks one is 110 to 160 characters, `fitDescription` picks the fullest form of a template that fits and that its `accept` takes, `metaDescription` caps text not written to length); the route middleware (titles, the Markdown alternate, JSON-LD, the 404's noindex); and the checks a build runs over its built pages. |
| AI tools | `seo/llms` | llms.txt: the site's pages by section, each linked at its Markdown copy (`llmsTxt`), and the check that every link is a Markdown copy the site publishes (`llmsLinkProblems`). |
| Wording | `wording` | The public-wording check: a site's own prose rules, and the internal hosts and merge request links no site may name. |
| caitlyn.ai's footer | `footer`, `footer/integration`, `footer/virtual`, `components/CaitlynFooter.astro`, `components/CaitlynPageFrame.astro` | caitlyn.ai's footer at the foot of every page, as caitlyn.ai draws it, with the links caitlyn.ai's CMS (Storyblok) holds. Add the integration (`caitlynFooter()` in `integrations`: it reads the footer once when the build starts, from Storyblok with `STORYBLOK_TOKEN`, a public token, and the space's latest cache version, else from the copy saved in `src/footer/caitlyn-ai-footer.json`, and publishes it at `/caitlyn-footer.json`), then use `CaitlynPageFrame.astro` as the site's `PageFrame` override, which puts the footer across the window under Starlight's frame. It behaves as caitlyn.ai's does: with a fine pointer and motion welcome it is fixed behind the page, which slides up off it, its content rising into place as a black layer over it clears (`src/scripts/footer.ts`, the numbers in `src/footer/reveal.mjs`); with a coarse pointer or reduced motion, without scripts, or while it is taller than the window, it follows the page. Its lockup (under xl) and motif (from xl) play caitlyn.ai's own Lottie files (`src/assets/*.lottie`) in the dotLottie web player caitlyn.ai uses (`@lottiefiles/dotlottie-web`, pinned), loaded only as the footer comes near and never with reduced motion; the still images stand in until then, and if it fails. The fixed sidebars and the Ask Caitlyn launcher stop above as much of the footer as shows. Links go only to https:, http:, mailto: and tel: addresses, and a page link Storyblok can't resolve is warned about. `footerRefreshNeeded({ liveUrl })` says whether Storyblok's footer differs from the one a live site published, for a pipeline that rebuilds the site only when it does. Update the saved copy with `node scripts/footer-save.mjs` (with `STORYBLOK_TOKEN`). A site that imports the footer's data in its own components (`import footer from 'virtual:caitlyn-footer'`) gets its types from `footer/virtual` (`/// <reference types="@custom-d/caitlyn-docs-kit/footer/virtual" />` in its `env.d.ts`). |
| Knowledge base | `front-matter`, `kb/publish` | Page front matter, and the publisher that syncs a site's pages into its knowledge base on ask.caitlyn.ai (`createPublisher(schema)`). |

The package ships its sources (`.astro`, `.ts`, `.mjs`, `.css`): Astro compiles them in the site that uses them. It
needs `astro` and `@astrojs/starlight` from the site (peer dependencies). The knowledge-base publisher takes the
TypeScript SDK's `knowledgeBases(id)` scope from the site, so the package does not depend on the SDK.

## In this repository

`docs/site` installs it from `../kit` as a copy, not a link (`docs/site/.npmrc`), so it resolves its imports as any
other site would. The scripts under `scripts/` import its modules by path. `npm test` here runs its own tests;
`scripts/docs-build.sh` runs them before the site's, then builds the site on it.

## Publishing

`docs-kit:publish` publishes it to this project's package registry when main has a version the registry doesn't: bump
`version` in `package.json` with a change that should reach the other sites. A site installs it with this in its
`.npmrc`, and in CI an `_authToken` line with its own job token (this project allows that project's jobs):

```ini
@custom-d:registry=https://git.customd.com/api/v4/projects/<this project's id>/packages/npm/
```

Change it here, not in a site: a fix in a site's copy is lost on its next install.
