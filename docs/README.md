# Developer docs

The public developer site, `build.caitlyn.ai`, is built from this repository with Astro Starlight: the API
reference generated from the model, hand-written pages and guides whose code comes from tested examples, a
Markdown copy of every page, and `llms.txt`. `make docs` builds it (in the toolchain image); nothing after the
package install needs the network.

| Output | What it is |
| --- | --- |
| `build/docs/site/` | The static site. CI uploads it with `scripts/docs-upload.sh`. Each page is `<path>/index.html` with its Markdown copy at `<path>.md`, plus `llms.txt`, `robots.txt` and the Pagefind search index, and on the live build the sitemaps (`sitemap.xml`, which indexes `sitemap-<section>.xml`) and `sitemap-dates.json`. |
| `build/docs/pages.json` | One entry per page: its Markdown copy's path, public URL, title and metadata (the same values as its front matter), and `live`, whether the build was the live one (`DOCS_LIVE=on`). |

To work on it locally:

```bash
make docs                                   # or, with Node 24 on your machine:
(cd docs/site && npm ci) && node scripts/prepare-model.mjs && node scripts/docs-build.mjs
(cd docs/site && npx astro preview)         # serves build/docs/site at http://localhost:4321
```

## How it is built

| Where | What |
| --- | --- |
| `docs/*.md`, `docs/guides/*.md` | The hand-written pages: the landing page (`index.md`), Getting started, Authentication, Errors, Retries, Streaming, Pagination, Telemetry, the FAQ, Guides still in the app, and the guides. The file's path is the page's address. |
| `docs/embed/`, `docs/sign-in/`, `docs/tools/` | Pages that are not about the SDKs: embedding the chat, setting up sign-in, and MCP tools and connectors. Each folder is a group in the Guides section's sidebar, in the order `SECTIONS` in `scripts/docs-build.mjs` gives. |
| `docs/error-codes.mjs` | What each error code means and what to do about it; the rest of each `/errors/<CODE>/` page comes from the model. |
| `scripts/docs-reference.mjs` | The SDK reference from the model: a page per public operation, per type and per error code. An operation's Stability row shows its release (see "Since, and Not available yet" below). A released operation's stability label comes from its `@stability`. A sentence of the model's documentation that talks about the model itself (a trait, `PROTOCOL.md`, code owners) is left out (`publicDoc` in `scripts/docs-model.mjs`). |
| `scripts/docs-snippets.mjs` | The reference's runnable programs, one per `@examples` entry and language. |
| `scripts/docs-build.mjs` | Checks every page, writes the Starlight content (`docs/site/src/content/docs/`, generated) and the sidebar's sections (`docs/site/src/generated/sidebar.json`, for starlight-sidebar-topics: Get started, Guides, How the API works, SDK reference and API reference, each with its own sidebar; a new start page lands in Get started unless `TOPIC_START` places it), runs `astro build`, then writes the Markdown copies, `llms.txt` and `pages.json`. |
| Icons | Material Symbols Rounded (outlined, weight 400; the Caitlyn app's set) for the sections and the sidebar's groups, and Simple Icons' monochrome logos for the languages on code blocks and tabs, from the installed Iconify sets (`@iconify-json/*`). `scripts/docs-build.mjs` writes them into `src/generated/icons.css` as CSS masks in the text colour; the mapping is `TOPIC_ICONS`, `GROUP_ICONS` and `LANGUAGE_ICONS` there. Page links have none. |
| `scripts/docs-api.mjs` | The HTTP API's reference at `/api/`, built from the site's copy of `model/openapi.json`: an overview (the server, authentication, every operation by resource with its method, and a link to download the document) and a page per operation at `/api/<operation>/`. The pages use the SDK reference's layout and row builder (`paramRow` in `scripts/docs-reference.mjs`): wire names first, the SDK's name as a chip, the same limit wording; responses as a success row with its fields and a row per error status listing its codes. The code panel has curl (the reader's workspace, `$CAITLYN_TOKEN`) and the four SDKs, beside the HTTP response or, for a stream, a sample sequence of events. What the document does not carry (a `$ref` member's description, SDK names, error codes, a stream's events) comes from the model. The site's copy is published at `/api/openapi.json` (`docs/site/public/api/`, generated): grouped and titled as in the SDK reference, each operation opening with a link to it there and carrying its SDK examples as `x-codeSamples`. Scalar's old addresses (`/api/#tag/...`) go on to the operation's page. |
| `scripts/docs-wording.mjs` | The public-wording check, over every page and the published OpenAPI document. |
| `scripts/docs-changelog.mjs` | The Changelog (`/changelog/`, a start page) and its Atom feed (`/changelog/feed.xml`, named in every page's head): every stable SDK release, from `CHANGELOG.md`, which semantic-release writes with each release, and every API release kept in `model/changes/`. One entry per release with its date, version and changes, breaking changes marked, each change linked to the pages it touches (its scope's page, the topic its words are about, and any operation, type or error code it names). While a beta is newer than the latest stable release, the page opens with one **In beta** row: each beta's own changes (`scripts/release-notes.mjs` `eachBeta`, the same notes as its GitLab release and its GitHub pre-release, `betaNotes`) and the commands that install it. The feed has no entry for a beta, nor for a merge request's Unreleased entry. A release heading or change it cannot read fails the build, and so does release-note text the public-wording check refuses. |
| `scripts/docs-mr-title.mjs` | The public-wording check over a merge request's title (the `docs:mr-title` job, every merge request). A releasing title (feat, fix, perf, revert, or any type with `!`) becomes a Changelog line, so its subject and scope must pass the same rules as a page; a draft marker is ignored. GitLab starts no pipeline for a title edit, so rerun the job after one. |
| `scripts/docs-sitemap.mjs` | What the site tells search engines. Only the live build (`DOCS_LIVE=on`, which `docs:build` sets on `main` and on a release's `v*` tag alone) writes a sitemap per section (`sitemap-guides.xml`, `-sdk`, `-api`, `-cli`, `-errors`, so Search Console counts what it indexed of each), every page at its `build.caitlyn.ai` address, and `sitemap.xml` to index them, which `robots.txt` names; it replaces Starlight's `sitemap-index.xml` with a copy of that index. A page's `lastmod` is when what it says last changed: the build hashes each page's title and Markdown copy (`pageHash`, without the front matter) and compares with `sitemap-dates.json` on the live site, so a page that says what it said keeps its date. A changed or new page takes its source's newest commit (the build's date where git cannot say, as in `make docs` from a worktree, or when that commit is no later than the page's old date: something outside its sources changed it). Without the live `sitemap-dates.json`, every page takes its source's date. The live build writes the pages whose date changed to `build/docs/indexnow.json`, which `docs:publish` sends to IndexNow (`scripts/docs-indexnow.sh`; the key is `INDEXNOW_KEY`, served at the site's root as `<key>.txt`). Every build titles each page `<page> \| Caitlyn docs` (with `(HTTP API)` or `(CLI)` on a page that has a twin of the same name), gives it its meta description (see Meta descriptions, below) and names its Markdown copy as an alternate (`docs/site/src/route-middleware.ts`, on the kit's `seo/route-middleware.ts`). Any other build, a merge request's preview above all, writes no sitemap and gives every page `noindex, nofollow`; the build checks each page's robots meta. |
| `docs/site/src/components/ServerBlock.astro`, `docs/site/src/scripts/workspace.ts` | The Workspace box (`https://{workspace}/api` with the workspace as a field, labelled Workspace) on every operation page and the API reference's overview. What the reader types is one setting for the whole site, kept in the browser: every code block and copy button shows it in place of `your-company.caitlyn.ai`. |
| `docs/site/` | The Astro Starlight project, with Astro and Starlight pinned to exact versions in `package-lock.json`. |

The build fails on front matter ingestion would skip, a page whose code differs from its example, a
site-relative link to a page or heading that does not exist, a link to a User Guides page the live docs.caitlyn.ai
does not have (see "Links to the User Guides"), a raw HTML heading, and a page Starlight did not write.

**Since, and Not available yet.** Whether workspaces serve an operation, and since which release, comes from the
latest model the app has published, not from the snapshot the SDKs are generated from. `scripts/docs-build.sh`
fetches `caitlyn-v3-model/latest/model.json` to `build/published-model.json` (`scripts/model-latest.sh`, with the job
token in CI, or `GITLAB_TOKEN` or glab locally) before the build. An operation that model gives a release shows
"Since Caitlyn X.Y.Z", that release, with no callout, however old or new the snapshot is. Any other operation says
"Not available yet": the operations a `model:main` pre-release snapshot adds ahead of the latest release. The callout
and the Stability row name the release it arrives in from `model/model.lock.json`'s `stampNext` ("Not available yet:
arrives in Caitlyn 5.158.0. The SDKs have this operation, but workspaces serve it only from that release."), the
number `scripts/prepare-model.mjs` stamps on it and the SDKs' doc comments show, so the site and the SDKs agree; with
no `stampNext` the callout says only "Not available yet", and the operation shows as Preview. If the published model
can't be read, the build warns and falls back to the snapshot: an operation still `"next"` in the raw
`model/model.json` is the unreleased one.
A hand-written page gets the same callout from a `<!-- not-available -->` line (its front matter's `operations`, or
`<!-- not-available: SendMessage, WatchConversation -->`), shown while any of them is unreleased and dropped once they
all are (`fillNotAvailable`). `publishedModel()`, `unreleasedOperations()` and `nextRelease()` in
`scripts/docs-model.mjs` decide it; `docs/site/test/published-model.test.mjs` checks the published model's part, and
`docs/site/test/not-available.test.mjs` the callout, the released case with a fixture lock and model
(`docs/site/test/fixtures/released.*.json`).

**Stability and the release channel.** Two separate things, which never share a word or a style
(`scripts/docs-releases.mjs` says how each is decided):

- **Stability** is the model's `@stability`: experimental, then preview, then GA (and internal, which the site leaves
  out). The model's older `beta` is preview. A preview operation has a quiet outline **Preview** badge, under its
  title and in its Stability row; an experimental one its own **Experimental** badge; a generally available one none.
- **The release channel** is the **Beta label**: "New in 0.12.0-beta.1" in the accent fill, linking to
  [Install a beta](/getting-started/#install-a-beta). It is only for what no stable release has yet, so an operation
  can show both: "Preview · New in 0.12.0-beta.1". It is written as a Markdown link titled `Beta: …` (`betaLabel`),
  which `src/plugins/rehype-channels.mjs` styles on the site, so the Markdown copies keep an ordinary link.

The site is built from `main` but describes the latest stable release, the one a package manager installs. What only a
beta has stays where it belongs, with the Beta label, and its page has a small Beta marker in the sidebar:

- **The reference** compares the model at the latest stable tag with main's (`apiChannels`, through
  `scripts/model-diff.mjs`): an operation, member or enum value main adds gets the label, from the first beta tag
  that has it ("New since 0.11.0" when only main has it). A member main changes shows its stable form, with a
  switch, "Stable 0.11.0 | Beta 0.12.0-beta.1", to the beta's, read from the stable model (its type may not be in
  main's); the Markdown copy gives both. A member or enum value main drops stays as the stable release has it, with
  "Removed in 0.12.0-beta.1" on the beta side of the switch, and an operation main drops keeps a page built from the
  stable model, saying the betas no longer have it, under "Not in the betas" in the sidebar. An experimental
  operation always has the label, since only the betas have it. Preview (or `beta`) and experimental operations are
  all public to the diff (`scripts/model-diff.mjs`), so renaming `beta` changes nothing.
- **A hand-written section that is new** has `<!-- sdk-release: <change file> -->` under its heading: the label for the
  release that change file arrived in (the tags that contain the commit that added it, or the one its `commit:`
  names), and nothing once a stable release has it. **A section a beta changes** is written both ways:

  ```markdown
  <!-- channel-toggle: <change file> -->
  <!-- stable -->
  … as the stable release has it …
  <!-- beta -->
  … as the beta has it …
  <!-- /channel-toggle -->
  ```

  which shows the stable side with the switch, and only the beta side once a stable release has the change. The
  switch sets the whole page and is remembered (`src/scripts/channel-switch.ts`); the Markdown copy gives both sides,
  each under its name. A marker or block naming no change file fails the build.
- **Installing.** Getting started's `<!-- install -->` line is its one Install step's commands, under
  `#install-a-beta` (where every "New in" label and the Changelog link). While a beta is newer than the latest stable
  release they follow the Stable | Beta switch: each language's stable commands, or the beta's exact commands
  (`npm install @caitlyn-ai/sdk@beta`, `pip install --pre caitlyn`, `go get …@v<beta>`, `cargo add caitlyn-sdk@<beta>`)
  with a line naming that beta on each registry. Without the site's script, the stable commands and a link to
  `#install-a-beta` that shows the beta's. With no newer beta, the stable commands alone. On the Changelog's Beta
  side, each beta since the last stable release is its own **In beta** entry.
- **The CLI.** `scripts/docs-build.sh` reads its channel pointers (`scripts/cli-channels.sh`, from
  `https://build.caitlyn.ai/releases/cli/channels/`). Until the CLI has a stable release, every CLI page carries the
  Beta label after its lead (the CLI beta's version, else the SDK beta the CLI arrived in), linking to
  [Installing the CLI](/cli/install/); until it has any release, a callout says there is none to install yet, as
  Getting started's `<!-- cli-release -->` line does. `{{cliVersion}}` and `{{cliMinor}}` are its stable release's
  version and minor line (the container tag), or `X.Y.Z` and `X.Y` before it.

In CI the build fetches what it reads first, and no more (`scripts/git-history.mjs docs`): docs:build's checkouts are
20 commits deep on purpose, so it fetches every release tag's own commit (without its history) and the history down
to the last stable release (and, in a merge request, the merge base's); the live build also deepens until every page
source has a commit to date its sitemap entry. A build that publishes (`DOCS_LIVE=on`, or any build on main or a tag)
fails when it can't read those, a stable tag or the CLI's channel pointers (a 404 is "no release yet"; anything else is
a failure); any other build warns. A local checkout without tags has no stable release to compare with, so nothing
is labelled.

**Markdown is the canonical output.** Each page is first written as Markdown with its knowledge-base front matter,
and that is its `.md` copy; the HTML is built from the same text. The title is written `# Title {#_top}`, the id
Starlight gives the page title, so a citation anchor under the title matches the page.

**Language tabs.** Consecutive code blocks whose info string has `tab="<label>"` become one tab group
(`docs/site/src/plugins/remark-lang-tabs.mjs`); the `.md` copy keeps them one after another, each labelled. On the
site, `docs/site/src/scripts/lang-tabs.ts` shows one language at a time, remembers the reader's choice, and opens
the tab that `?lang=<typescript|python|go|rust|curl>` names. curl is the API reference's: chosen there, it is the site's
language, and wherever curl is not offered TypeScript shows in its place.

**Heading ids and fragment links.** A heading's id is github-slugger over its text, one slugger per page, or the
`{#id}` at the end of the heading (`docs/kit/src/plugins/remark-heading-ids.mjs`). These are the anchors
caitlyn-data-ingestion gives citations; `docs/site/test/heading-ids.test.mjs` runs the fixture both repositories
share (`heading-ids.json`, a copy of the ingestion repository's `pdf/topic/tests/fixtures/heading_ids.json`). A
`:~:text=` link into a code block in a hidden tab opens that tab and highlights the text; Safari hides the
fragment from scripts, so there the link only works for text that is already visible. The site does not change
quotes or dashes in text (no SmartyPants), so a quote taken from the Markdown matches the page.

## Theme and components

The site is styled in the Caitlyn Design System through the docs kit (`docs/kit`, which every Caitlyn docs site shares):
the kit's `styles/caitlyn.css` maps the system's tokens onto Starlight and its `styles/components.css` styles the shared
components; the site's own `docs/site/src/styles/components.css` styles the rest and loads after the kit's. Every colour, type size and weight is a token (the type sizes are the system's, times one scale, `--caitlyn-type-scale`, 0.9, with reading text at 15px),
named beside it; a choice the system does not cover is marked `GAP`. Shapes follow caitlyn.ai rather than the
system's sharp corners: rounded buttons, panels, cards and code blocks (the radius values are at the top of
the kit's `caitlyn.css`). The site's one accent colour is amber (`amber-primary`), never as text: it
marks links' underlines, the current page, tab and contents entry, the note rule, and fills the selected tab and the
card icons' tiles with ink on them (with the Get started button). Its tone `amber-accent-01` is the hover on an amber
fill, and clay (`clay-primary`) takes amber's place where amber would read as a warning: the "Needs work" answer and the errors' warning tile. Code is
coloured from the palette (the kit's `code-theme.mjs`). The two Euclid files are preloaded, and a local fallback face
metric-matched to Euclid keeps text still when they arrive.

| Component | What it does |
| --- | --- |
| `SiteTitle.astro`, `SiteSwitch.astro` (the switch: kit) | The top bar: the Caitlyn lockup, then the switch between the docs sites, "Developer docs", this site, a hairline, and "User Guides ↗", the way across to docs.caitlyn.ai, whose own top bar leads back here (`src/site-switch.mjs` names both). Only the way across is a navigation landmark, and "Developer docs" is hidden from screen readers (the lockup's own name says it). The lockup never shrinks; when the bar runs short the name truncates. Breakpoints: below 30rem the name hides and the way across stays; below 23rem (368px), where it no longer fits beside the search and menu buttons (Starlight's title area clips it), a page with a sidebar (`html[data-has-sidebar]`) drops it too, while the home page, which has no menu, keeps it at every width. Below Starlight's 50rem the mobile menu also carries the way across: "User Guides ↗" above Starlight's own menu footer (`MobileMenuFooter.astro`, on the kit's). |
| `Hero.astro` (kit) | The landing page's hero: the system's Edge cover archetype on the dark cover ground, with the approved amber orb (the kit's `assets/orb-amber.png`, as supplied) entering from the right, the title, the tagline and a Get started button. Under it, the four places most readers start, as cards. |
| `PageTitle.astro` | The page header: a kicker naming where the page sits, then the title. The page's first paragraph is styled as its lead, and a strong rule closes the opening on every page. Only a guide (`pageType: guide`) numbers its sections 01, 02 and on, because only a guide's sections are steps. |
| `WhatsNext.astro`, `NextCards.astro` (the cards: kit) | "What's next" at the end of a page: four cards or two, two across, each with an icon, the section's label, the title and a description. The candidates are the page's own closing `## Next` (or `## Next steps`, `## What's next`) list, which the build takes out of the page body (the Markdown copies keep it), then the page's entry in `src/whats-next.json`, then the pages beside it in the sidebar; the page the Next link already shows is left out. An item in the page's list that is not a page on this site stays as a note under the cards. Then the page's links to the User Guides, as cross-site cards (`CrossSiteCards.astro`, kit; see "Links to the User Guides" below). Each card's link reads its title first; the "User Guides" label above it comes after it in the markup. |
| `Feedback.astro` (kit) | "Was this page useful?", a rounded panel with Helpful and Needs work buttons. Shown only when the build sets `PUBLIC_DOCS_FEEDBACK=on` (the live build and merge request builds do), and sent only when it also sets `PUBLIC_DOCS_FEEDBACK_ENDPOINT` (only the live build does); it sends the page's path and yes or no, nothing else. Without an endpoint it says the answer was not sent. |
| `Pagination.astro` (kit) | Previous and next, in sidebar order, as two rounded cards. |
| `rehype-tables.mjs` (kit) | Every table cell carries its column's label. The reference's member, event and error tables become compact rows: the name (or status) with a muted line of its type and where it is sent (or its error class), and a Required label; the codes and description beside it. Another table of four or more columns reads as an index. A cell of comma-separated codes becomes a list. |
| `remark-lang-tabs.mjs`, `code-theme.mjs` (the theme: kit) | Language tabs, which are a code block's header bar; a code block outside tabs gets a header bar naming its language. Code sits on `cover-ground` in a rounded frame with a copy button, coloured from the palette: one token for each of keywords, strings, types, numbers, function names, property names, comments and punctuation. |
| `rehype-landing.mjs` | On the landing page only: a list of "title: description" items becomes a numbered index, and the SDK table becomes cards. |

**The Caitlyn widget** (the kit's `CaitlynWidget.astro`, given this site's agent and alias in `Footer.astro`) is "Ask Caitlyn", the chat launcher in the
bottom right corner: the developer-docs agent on ask.caitlyn.ai, answering from these docs as a guest. It loads only
when the build sets `PUBLIC_DOCS_WIDGET=on` (the live build and merge request builds do).

**caitlyn.ai's footer** (the kit's `CaitlynPageFrame.astro`, this site's `PageFrame`, and its `caitlynFooter()`
integration in `astro.config.mjs`) ends every page as caitlyn.ai ends its own: the same footer, across the window under
the page, with the links caitlyn.ai's CMS (Storyblok) holds. It behaves as caitlyn.ai's does: with a mouse or trackpad
the page slides up off it at the end, and its lockup or motif plays caitlyn.ai's animation, loaded only as the footer
comes near; on a touch screen, with reduced motion or without scripts it simply follows the page, still. The build reads them with the CI variable
`STORYBLOK_TOKEN`, caitlyn.ai's public token (it reads published entries only); without it, as in a local build, it
shows the copy the kit saves. It reads Storyblok with the space's latest cache version (`cv`), so it never gets a copy
Storyblok's CDN cached before the last publish. It publishes the footer it showed at `/caitlyn-footer.json`.

A footer refresh is a pipeline on `main` with `FOOTER_REFRESH=true` from a pipeline schedule or trigger, while
`DOCS_ENABLED` is `true`. Any other pipeline with `FOOTER_REFRESH` set (from the web, a push's `ci.variable`, a
merge request, the API, on another ref, or with the docs off) is not created at all; run it without the variable.
`docs:footer-check` compares Storyblok's footer with the live `/caitlyn-footer.json`
(`scripts/docs-footer-changed.mjs`, in a small Node image) and writes the child pipeline `docs:footer-refresh`
starts. When the footer changed, the child runs `toolchain`, `model:version-check`, `docs:build`, `docs:publish` and
`docs:knowledge-base`, as an ordinary pipeline on `main` defines them. There `docs:build` first checks that its commit
is still `main`'s head (`scripts/docs-footer-current.mjs`) and that the footer still differs from the live one
(another refresh may have published it meanwhile), then, once built, that the site shows the footer that check read
(not the saved copy the build falls back to when Storyblok fails it) and that the commit is still the head. When any
of these stops it, the refresh publishes nothing and `docs:build` and the two jobs after it show amber: once `main` has moved
on, `main`'s own pipeline publishes the newer commit, with the new footer too. `docs:publish` doesn't check the head
again, as its AWS CLI image has neither git nor node. The child runs `docs:knowledge-base` because, once its publish
is the latest, `main`'s own `docs:publish` fails as outdated and skips it there. Ordinary pipelines' jobs don't
change; the child's configuration adds these steps to its own copies. When the footer didn't change, the child is one
job that does nothing: nothing heavy starts, and no deployment is recorded. When Storyblok or the live
`/caitlyn-footer.json` can't be read (anything but the footer or a 404, or no answer within 15 seconds), the child
does nothing and `docs:footer-check` shows amber. One child runs at a time (`docs:footer-refresh`'s resource group): a
refresh that starts while another's child is building waits for it. Today Storyblok's webhook calls this project's
trigger directly on every publish, so each publish is a refresh, and one that doesn't change the footer ends in a
child that does nothing. Refreshes will instead be triggered by docs-footer-relay
([custom-d/caitlyn/infrastructure/docs-footer-relay!1](https://git.customd.com/custom-d/caitlyn/infrastructure/docs-footer-relay/-/merge_requests/1),
not yet deployed), a small service that receives Storyblok's publish webhook, checks its signature and, when the entry
published is the settings entry (which holds the footer), triggers this project on `main` with `FOOTER_REFRESH=true`,
normally at most once a minute. Once it is live, the trigger token Storyblok's webhook uses now will be revoked, and
the relay will hold this project's only footer trigger token: a pipeline trigger token is not limited to a ref or to
these variables, so whoever holds one can start any pipeline this project's trigger rules allow. (A schedule would
also start refreshes, but would check on a timer rather than when the footer is published.)

The footer is left out of print. While it shows, the widget's launcher rides above it. Links go only
to https:, http:, mailto: and tel: addresses; any other is left out, with a warning in the build's log.

## Links to the User Guides

The User Guides at [docs.caitlyn.ai](https://docs.caitlyn.ai/) are for the people who use and run Caitlyn. Its pages
list the pages here that cover the same ground (`developerLinks`), and a hand-written page here lists its matches
there in `productLinks`, in the same form: each item the page's address and, optionally, its title, as a YAML list, or
on one line separated by ` | ` (so a title written in the one-line form can't contain `|`; the list form has no such
limit). An item whose title has ": " in it goes in double quotes, or YAML reads it as a key and a value; the build
refuses it unquoted. Each card shows the live page's own title, in full, as docs.caitlyn.ai's `llms.txt` gives it when the site is
built, so a page renamed there follows by itself. A title written here is the fallback, shown only when `llms.txt`
can't be read (or doesn't list that page); when it differs from the live title the build warns, and the card still
shows the live one. A link to a heading on a page (`…/<path>/#<heading>`) takes the page's title, not the heading's. A
page lists at most four: the cards show four as two rows of two, and more would bury its own "What's next".

```yaml
productLinks:
  - https://docs.caitlyn.ai/knowledge/add-documents/ Add documents to a knowledge base
  - https://docs.caitlyn.ai/knowledge/document-access/ Decide who can see each document
```

They show at the end of the page, after "What's next", as cards that lead out ("User Guides", the title with ↗, "At
docs.caitlyn.ai."), as docs.caitlyn.ai shows its links here. They are the page's, not the knowledge base's: the
Markdown copy, `pages.json` and Ask Caitlyn leave them out (`scripts/docs-product-links.mjs`, taken out of the front
matter in `scripts/docs-guides.mjs`). Link a page there only when it explains to the people who use Caitlyn what this
page covers for developers: the agent, knowledge base, sign-in, connection or feature itself.

The build fails on an address that is not an https page on docs.caitlyn.ai (`https://docs.caitlyn.ai/<path>/`), one
listed twice, a page listing more than four, any on the landing page (it has no "What's next"; its text names the
User Guides), a link to a page the live docs.caitlyn.ai doesn't have (every link must be a page listed in that site's
sitemap, `sitemap.xml` and the topics' sitemaps it indexes), and a link with no title either here or in that site's
`llms.txt`, read in the same step. Each fetch is tried three times, a second and then
two seconds apart, when it times out, fails on the network or gets a 5xx, 408 or 429 answer; a 404 fails at once.
When the sitemap or `llms.txt` still can't be read:

| Build | What happens |
| --- | --- |
| The live build (`DOCS_LIVE=on`, no tag): `docs:build` in every `main` pipeline, whatever started it (a push, a schedule, the app's trigger) | It fails, so a broken link never reaches the live site unchecked |
| A release's `v*` tag (`DOCS_LIVE=on` with `CI_COMMIT_TAG`) | It warns, leaves the check out and shows the titles written here, so another site's outage never holds up a release's docs; `main` checked the same links |
| Any build without `DOCS_LIVE=on`: a merge request's, `cli:agent-eval:nightly`'s own build of the docs, a local `make docs` | It warns, leaves the check out and shows the titles written here (a link with none shows its address): it publishes nothing |

That policy covers only a site that can't be read. A page that docs.caitlyn.ai renames only changes its cards' titles
(and warns where a title here differs). A page it removes or moves makes the link wrong, and that fails every build
that reads the site, a merge request's and a release tag's included, until its `productLinks` here is updated.

That is stricter than the other thing the build reads from a live site, this site's own `sitemap-dates.json`, which
only ever warns (every page is then dated by its sources). `scripts/docs-product-links.mjs` `sitemapFailureFails`
decides it.

After `astro build`, the build reads what it wrote (`builtProductLinkProblems`): the home page and every page with
`productLinks` must link https://docs.caitlyn.ai/ from the top bar's switch and from the mobile menu (the home page,
which has no mobile menu, from its own "The User Guides" section instead), and each of those
pages must show one cross-site card per link, to its address. It finds each by its class, whatever the attributes'
order and whatever other classes (a scoped Astro class) it has. `llms.txt` names the User Guides' own `llms.txt`, and
the landing page says where they are.

## Publishing

The hosting is in `production-demo-infrastructure`, root `developer-docs/`: an S3 bucket and
CloudFront distribution for the live site, and a preview bucket with one prefix per merge request. CI signs
in to AWS with GitLab `id_tokens` (OIDC, audience `https://git.customd.com`); the roles trust only
`project_path:custom-d/caitlyn/sdk`, so these jobs work only in that GitLab project.

| Job | When | Role (CI variable) | What it does |
| --- | --- | --- | --- |
| `docs:build` | Merge requests, `main` and a release's `v*` tag | none | `make docs`; on `main` and the tag with `DOCS_LIVE=on` (the sitemap, indexed pages), deepened until each page source is dated (the sitemap's dates) |
| `docs:preview` | Merge requests | `DOCS_PREVIEW_ROLE_ARN` | Uploads to `mr-<iid>/` in the preview bucket: `https://mr-<iid>.preview.build.caitlyn.ai/` |
| `docs:preview:stop` | Manual, or when the merge request closes | `DOCS_PREVIEW_ROLE_ARN` | Deletes the preview |
| `docs:publish` | `main`, and a release's `v*` tag (its Changelog and install instructions name the new release) | `DOCS_PUBLISH_ROLE_ARN` | Uploads the live site, invalidates `DOCS_DISTRIBUTION_ID`, and tells IndexNow which pages are new or changed (never fails the job) |
| `docs:knowledge-base` | `main`, and every `v*` tag (the rule is `^v\d`, so a beta's tag too), after `docs:publish`; also in a footer refresh's child | `DOCS_KB_WORKSPACE`, `DOCS_KB_ID`, `ASK_CAITLYN_CLIENT_ID`, `ASK_CAITLYN_CLIENT_SECRET` | Publishes the pages into Ask Caitlyn (see below) |
| `docs:knowledge-base:check` | Merge requests | none | The publisher's tests, and a dry run over every page; signs in to nothing |

A footer refresh (`FOOTER_REFRESH=true` on `main`, "caitlyn.ai's footer" above) runs only `docs:footer-check` and
`docs:footer-refresh`, and builds and publishes, in its child pipeline, only when caitlyn.ai's footer has changed.
A refresh publishes only `main`'s head (its checks, "caitlyn.ai's footer" above), so it never puts an older commit
live. The project has "Prevent outdated deployment jobs" on (`docs:knowledge-base` relies on it), so when a refresh
publishes `main`'s head before `main`'s own pipeline does, that pipeline's `docs:publish` fails as outdated: expected,
as the site already shows that commit, and the refresh's child runs `docs:knowledge-base` in its place. The same goes
for a release: its release commit runs no branch pipeline, so if a refresh publishes it first, the `v*` tag pipeline's
`docs:publish` fails as outdated and shows red, though the site and Ask Caitlyn already have it.

None of them runs until the CI variable `DOCS_ENABLED` is `true`. The roles' ARNs and the distribution ID are
the CI variables `DOCS_PREVIEW_ROLE_ARN`, `DOCS_PUBLISH_ROLE_ARN` and `DOCS_DISTRIBUTION_ID`.

## Code on the pages

A page's code comes from the examples in `examples/`, which CI compiles against each SDK. Mark a region in the
example with `// #region <name>` and `// #endregion` (`# #region` and `# #endregion` in Python), and put a marker
line before the page's code block:

````markdown
<!-- example: examples/typescript/browser-sign-in-page.ts#sign-in -->
```ts tab="TypeScript"
```
````

`node scripts/docs-guides.mjs --write` copies each region, less its shared indentation, into its code block, and
`node scripts/docs-guides.mjs` (run by `scripts/test-typescript.sh` in CI, and by the docs build) fails when a
block differs from its region, a region is missing or the front matter is one ingestion would skip.

| Language | Examples | Compiled by |
| --- | --- | --- |
| TypeScript | `examples/typescript/` | `tsc --strict` in `scripts/test-typescript.sh` |
| Python | `examples/python/` | `pyright --strict` in `scripts/test-python.sh` |
| Go | `examples/go/` (its own module, using `go/`) | `go build`, `go vet` and `staticcheck` in `scripts/test-go.sh` |
| Rust | `examples/rust/` (its own crate, using `rust/caitlyn-sdk`) | `cargo clippy -D warnings` in `scripts/test-rust.sh` |

The reference's programs are generated into `examples/<language>/reference/` (`examples/rust/examples/` for
Rust) by `node scripts/docs-snippets.mjs <language>`, which each of those scripts runs first; the directories are
ignored by git. So a model or SDK change that breaks a program shown in the docs fails that language's job.

Guides are in `docs/guides/`, named for the task in the imperative (`sign-in-from-a-browser.md`), with
`pageType: guide`. Every hand-written page starts with front matter (below), then a `#` title.

### Meta descriptions

A search result shows a page's meta description under its title. Every page has one of 110 to 160 characters, and
the build fails on any other (`scripts/docs-descriptions.mjs`, checked in `scripts/docs-build.mjs`).

- **A hand-written page** writes its own, as `description:` first in its front matter: what the page helps someone
  do, in its own words, from what the page says. Plain English, no dashes, no marketing, and not the page's first
  paragraph again. Put it in double quotes when it has a colon followed by a space in it.
- **A generated page** takes a template around the thing's own one line: `ListModels in the Caitlyn SDKs for
  TypeScript, Python, Go and Rust. Lists the models …`, `PATCH /api/v3/agents/{agentId} in the Caitlyn HTTP API.
  Changes … Request, response and errors.`, `The ALREADY_EXISTS error in the Caitlyn API: <what it means> <what to
  do>`, and the same for types, helpers and CLI commands. It always names the page's subject, the thing people search
  for, and names Caitlyn ("in the Caitlyn SDKs", "in the Caitlyn HTTP API", "in the Caitlyn CLI"). A line too long for
  its template loses the template's extras first (the languages, the closing phrase, a long path for the operation's
  name), then the name becomes the line's subject ("ArchiveAgentVersion archives …", "IngestionBatch, a type in the
  Caitlyn SDKs and HTTP API, is an ingestion batch: …"). Every form with the whole line comes before any with a cut one:
  only when no form fits the line whole is it cut at a clause, to a whole sentence, the longest that fits, and never
  inside brackets. A command group never takes the subject form, since it is not one command. A page whose summary is too short for any form is fixed at the summary's source, never
  padded here: the model's, or an error's in `docs/error-codes.mjs`. Summaries from the model are checked where they
  arrive: `model:main` runs `scripts/model-descriptions.mjs` over the incoming model before its suites, and stops with
  each operation or type named, its summary and its length, so a short summary never reaches main to turn `docs:build`
  red. A lint in the app, where the summaries are written, is
  [app #3475](https://git.customd.com/custom-d/caitlyn/platform/caitlyn/-/work_items/3475). A description has one colon at
  most; a form with two is passed over for the next.
- **An error page** always says what to do: a shorter meaning with the first sentence of what to do comes before the
  whole meaning without it, and the first sentence of what to do is kept whole wherever a form fits it, and "The X error in the Caitlyn API: …" before "X means …", which is only for when the
  first cannot fit with what to do. Keep each error's meaning and the first sentence of its action short enough to share 160
  characters with the code, and open the action with the thing to do, not where to read about it.
- **A CLI command** says what it does in its operation's words only when it is that operation's one command; a command
  that shares its operation (the four watches of `WatchKnowledgeBase`) uses its own line, and the operation's only when
  its own is too thin. A command group says what the group is and what its commands do.
- **Words after a name.** A line is lower-cased to follow a name or a colon only when its first word is a common
  opener (`The`, `A`, `What`, `Lists` …); a name (Mixpanel, SharePoint) stays as written. Code keeps its quotes when
  it starts with a lower-case letter, so a value reads as a value ("its status is "published"").
  `SHORT_DESCRIPTIONS` lists the few pages allowed a shorter one, each with its reason; it is empty.

The description is the page's `<meta name="description">` and its line in `llms.txt`. It is not in the page's
Markdown copy: that front matter is the knowledge base's fields and nothing else, and every page would otherwise
change its bytes, and so get a new version in the knowledge base, each time a description is reworded.

## Into Ask Caitlyn

Ask Caitlyn answers from the developer docs. Each time `docs:publish` puts the site live (on `main` and on every `v*`
tag, a beta's included), `docs:knowledge-base` runs `scripts/docs-kb-publish.mjs`, which publishes every page into the `ask.caitlyn.ai` workspace's developer-docs knowledge base (`caitlyn-developer-docs`,
`01M73EYJMHXXS4GMWBG827B7RB`) with one `kb.ingestion.sync` of the TypeScript SDK over `build/docs/pages.json`:

- one document per page, its Markdown copy, keyed by the page's URL (`externalId`), with that URL as `sourceUrl`
  so a citation links to the page;
- until the app stores a batch item's `externalId` and `sourceUrl` (it drops them today), each document is matched
  by its path alone; a page's path maps one-to-one to its URL (`/x.md` is the Markdown copy of
  `https://build.caitlyn.ai/x/`), so it is the same document either way, with no conflict or duplicate;
- a page whose bytes are unchanged is skipped, a changed page gets a new version, and a document whose page has gone
  is removed;
- before the sync, each page whose document is failed is recovered, up to 4 at a time: its file is sent as a new
  version (the document's `replace`, `CreateDocumentVersion`, with the document's ETag as `If-Match`). When the
  replace says `unchanged`, the page's bytes are the document's current version's, indexed or failed, so the document
  is processed again (`retry`, `RetryDocument`); `restored` or `created` ingest the bytes themselves. Either way the
  run waits until it is indexed (or partially indexed), trying the wait again (3 times in all) when it breaks off for
  a throttle, a server error, a dropped connection or a lost stream. Those pages then plan as unchanged and are
  skipped. A failed document is matched to its page by its `externalId` alone when it has one, else by its path, and
  a page by one failed document at most. A run recovers at most 40, and starts none with under 15 minutes of its
  deadline left; the rest are left for the next run;
- a recovery that fails never stops the sync, so one broken page cannot hold back the rest: the job fails at the end,
  naming it and any left for the next run. A recovery still ingesting when the run moves on plans as `in_progress`,
  which stops the plan, so nothing publishes that run; the next run plans around it. `--plan` only lists the failed
  pages;
- it returns once every page is indexed, and fails the job if any page failed, any failed document was not
  recovered, or any document in the knowledge base is still failed;
- a plan with a conflict, an unresolved item, an item an earlier batch is still ingesting, or an item that would
  change metadata alone, or one that would remove more than a tenth of the documents (at least 5), stops before
  anything changes; for removals, `DOCS_KB_ALLOW_MASS_REMOVE=1` lets it go ahead;
- the whole run has one deadline, 50 minutes, under the job's hour; a batch it started goes on ingesting.

**The knowledge base holds these docs and nothing else.** The sync removes every document that no page names
(`removeMissing`, over the whole knowledge base), so a document added to it any other way is removed by the next run.

A merge request's pipeline runs `docs:knowledge-base:check` (the tests and `--dry-run`) only, and a preview build
cannot publish: the publisher refuses a `pages.json` without `live: true`, which only the live build writes. The
target is the job's variables `DOCS_KB_WORKSPACE` and `DOCS_KB_ID`, which are also project CI variables (a project
variable wins over the job's, so change both), never `CAITLYN_KNOWLEDGE_BASE_ID` (the live examples' scratch
knowledge base). It signs in as the docs publisher's machine client (`ASK_CAITLYN_CLIENT_ID`, protected, and
`ASK_CAITLYN_CLIENT_SECRET`, masked and protected), which may write only to this knowledge base.

| Command | What it does |
| --- | --- |
| `node scripts/docs-kb-publish.mjs --dry-run` | Checks every page and prints what would be sent; signs in to nothing |
| `node scripts/docs-kb-publish.mjs --plan` | Signs in, plans the batch on the server, prints what it would do, and cancels the batch |
| `node scripts/docs-kb-publish.mjs` | Publishes (only a live build's pages) |

The page's metadata is its **front matter**, written by the docs build (`scripts/docs-metadata.mjs`), and
ingestion sets the knowledge base's custom fields from it. The items send no `metadata`: the knowledge base stores a
field without its empty lists and with at most 50 values, so sent metadata would never equal what it stored, and
every unchanged page would plan as a metadata-only update, which stops the plan. A change to a page's metadata is a
change to its front matter, so the page gets a new version. Before sending, the publisher checks the pages' values
against the knowledge base's own fields (`ListFields`) and sends nothing if one would be refused.

| Key (exact, case matters) | Type | Values |
| --- | --- | --- |
| `pageType` | one option | `guide`, `concept`, `reference`, `error`, `sdk`, `cli`, `migration`, `changelog` |
| `resources` | list of options | `agent`, `version`, `conversation`, `knowledge-base`, `document`, `upload`, `operation`, `organisation`, `policy-review`, `unattended-run`, `workspace` |
| `integrations` | list of options | `microsoft-entra-id`, `google-workspace`, `auth0`, `mcp-server`, `mcp-connectors`, `amazon-connect`, `live-avatar`, `embed-widget`, `agentcore`, `workload-identity` |
| `operations` | list of text | Model operation names, for example `ListDocuments` |
| `sinceVersion` | whole number | The release the content needs, as major×10^12 + minor×10^6 + patch (5.149.0 is 5000149000000), so "available in my version" is a numeric filter. A hand-written page needs every operation it lists, so it is at least the latest release among them; the build fails on a lower one |

Options take the option key, not its label. A number may be written as text, and a list field takes a YAML
list or a single value. For example:

```yaml
---
pageType: reference
sinceVersion: 5000149000000
resources:
  - document
integrations: []
operations:
  - ListDocuments
---
```

Ingestion skips an invalid value and records it as a partial failure, so both the docs build and the
publisher check every page against these options first, and fail rather than publish a page ingestion would
only partly read.

It signs in with the docs publisher's machine client; its client ID and secret are the masked, protected CI
variables `ASK_CAITLYN_CLIENT_ID` and `ASK_CAITLYN_CLIENT_SECRET`, set from the Caitlyn vault in 1Password.
They are to be replaced with `workloadIdentity` once the server accepts workload sign-in.

## No internal details

The published pages say what the SDK does, in the reader's terms. `scripts/docs-build.mjs` fails the build when a
page's prose mentions `PROTOCOL.md`, Smithy, the conformance suites, a model trait, the generators, a repository
path, or release plans, or when any line names a merge request or an internal host. Write what the reader can do
and what happens instead; a behaviour that is not available yet is left out, or says so in plain terms.
