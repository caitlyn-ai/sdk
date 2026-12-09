// Publishes the built developer docs into the ask.caitlyn.ai developer-docs knowledge base, so Ask Caitlyn answers
// from them: the docs kit's publisher (docs/kit/src/kb/publish.mjs, which says how a run works and what it refuses)
// with this site's page metadata (scripts/docs-metadata.mjs) and build paths.
//
// Each item sends its page's externalId and sourceUrl (the page's URL), and the app stores both on the document, so
// citations link to the page. Documents published before the app stored them have neither: their first run plans as
// `update_metadata`, which writes the two settings with nothing re-ingested, and later runs plan as `skip`. A page's
// path maps one-to-one to its URL (/x.md is the Markdown copy of https://build.caitlyn.ai/x/), so it is the same
// document matched either way, with no conflict or duplicate.
//
// Usage:
//   node scripts/docs-kb-publish.mjs --dry-run   check every page and print what would be sent; signs in to nothing
//   node scripts/docs-kb-publish.mjs --plan      sign in, plan the batch on the server, print what it would do, and
//                                                cancel the batch; nothing changes
//   node scripts/docs-kb-publish.mjs             publish; only a live docs build's pages (pages.json `live: true`,
//                                                which docs:build writes with DOCS_LIVE=on on main and v* tags)
//
// Settings:
//   DOCS_KB_WORKSPACE, DOCS_KB_ID   the workspace and knowledge base (the docs:knowledge-base job sets them:
//                                   ask.caitlyn.ai, 01M73EYJMHXXS4GMWBG827B7RB; the project's CI variables win)
//   ASK_CAITLYN_CLIENT_ID,          the docs publisher's machine client (client credentials; protected CI
//   ASK_CAITLYN_CLIENT_SECRET       variables, the secret masked too; never in the repository)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEADLINE_MS, PublishError, createPublisher, isAbort } from '../docs/kit/src/kb/publish.mjs';
import { FIELDS, OPTIONS, metadataProblems } from './docs-metadata.mjs';

export {
  DEADLINE_MS,
  MAX_RECOVERIES,
  PublishError,
  RECOVERY_MARGIN_MS,
  REPLACE_CONCURRENCY,
  WAIT_ATTEMPTS,
  failedPages,
  isTransient,
  makeConfirm,
  planProblems,
  removals,
  replaceFailed,
  tooManyRemovals,
} from '../docs/kit/src/kb/publish.mjs';

const root = path.resolve(import.meta.dirname, '..');
const fail = (message) => {
  throw new PublishError(message);
};

export const PREVIEW_REFUSED = 'build/docs/pages.json is from a preview build; publishing needs the live docs build (docs:build on main or a v* tag, or DOCS_LIVE=on scripts/docs-build.sh). Use --dry-run or --plan.';

const publisher = createPublisher({
  fields: FIELDS,
  options: { pageType: OPTIONS.pageType, resources: OPTIONS.resources, integrations: OPTIONS.integrations },
  numberFields: ['sinceVersion'],
  metadataProblems,
  source: 'scripts/docs-metadata.mjs',
  previewRefused: PREVIEW_REFUSED,
});

/**
 * The pages to publish, from the docs build's manifest, each checked, and whether the build was the live one. Throws a
 * PublishError when the manifest is missing or empty, or any page has a problem (each is printed first).
 */
export function loadPages({ manifest = path.join(root, 'build/docs/pages.json'), site = path.join(root, 'build/docs/site'), error = console.error } = {}) {
  if (!fs.existsSync(manifest)) fail('no build/docs/pages.json; run make docs first.');
  return publisher.loadPages({ manifest, site, error });
}

/** Problems with the pages' values against the knowledge base's own fields (ListFields), as ingestion would see them. */
export const fieldProblems = publisher.fieldProblems;

/** Plans, and unless `planOnly` publishes, the pages into the knowledge base (docs/kit/src/kb/publish.mjs). */
export const publish = publisher.publish;

function settings(env = process.env) {
  const values = { DOCS_KB_WORKSPACE: env.DOCS_KB_WORKSPACE, DOCS_KB_ID: env.DOCS_KB_ID, ASK_CAITLYN_CLIENT_ID: env.ASK_CAITLYN_CLIENT_ID, ASK_CAITLYN_CLIENT_SECRET: env.ASK_CAITLYN_CLIENT_SECRET };
  const missing = Object.entries(values).filter(([, v]) => !v).map(([k]) => k);
  if (missing.length) fail(`set ${missing.join(', ')}.`);
  return { workspace: values.DOCS_KB_WORKSPACE, knowledgeBaseId: values.DOCS_KB_ID, clientId: values.ASK_CAITLYN_CLIENT_ID, clientSecret: values.ASK_CAITLYN_CLIENT_SECRET };
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const planOnly = args.includes('--plan');
  const { pages, live } = loadPages();

  if (dryRun) {
    console.log(`docs-kb-publish (dry run): ${pages.length} pages from a ${live ? 'live' : 'preview'} build, every one valid. Each would be sent as:`);
    for (const p of pages) console.log(`  ${p.externalId}  ${p.path}  ${JSON.stringify(p.metadata)}`);
    return;
  }
  // Refused before signing in: a preview build's pages never publish.
  if (!planOnly && !live) fail(PREVIEW_REFUSED);

  const { workspace, knowledgeBaseId, clientId, clientSecret } = settings();
  const { Caitlyn } = await import(path.join(root, 'typescript/packages/sdk/dist-es/sdk/index.mjs'));
  const caitlyn = new Caitlyn({
    workspace,
    auth: { mode: 'clientCredentials', clientId, clientSecret },
    appId: 'caitlyn-docs-publisher',
    ...(process.env.GITLAB_CI ? { ci: 'gitlab' } : {}),
  });
  const deadlineAt = Date.now() + DEADLINE_MS;
  await publish({ kb: caitlyn.knowledgeBases(knowledgeBaseId), pages, live, planOnly, signal: AbortSignal.timeout(DEADLINE_MS), deadlineAt });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    // The SDK's errors carry code and detail; never the request's credentials.
    if (err instanceof PublishError) console.error(`docs-kb-publish: ${err.message}`);
    else if (isAbort(err)) console.error(`docs-kb-publish: the run passed its ${DEADLINE_MS / 60_000}-minute deadline; a batch already started goes on ingesting, and the next run plans around it.`);
    else console.error(`docs-kb-publish: ${err?.code ?? err?.name ?? 'Error'}: ${err?.detail ?? err?.message ?? err}`);
    process.exit(1);
  });
}
