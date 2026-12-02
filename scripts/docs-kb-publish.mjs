// Publishes the built developer docs into the ask.caitlyn.ai developer-docs knowledge base, so Ask Caitlyn answers
// from them: one document per page (its Markdown copy), keyed by the page's URL as externalId, with that URL as
// sourceUrl for citations. The page's front matter is its metadata: ingestion sets the knowledge base's custom fields
// from it.
//
// The knowledge base holds these docs and nothing else: the sync removes every document under its folder (/) that no
// page names (removeMissing), so a document added to it by hand is removed by the next run.
//
// Until the app stores a v3 batch item's externalId and sourceUrl (it drops them today, with its metadata), every
// document has neither, so each is matched by its path alone. A page's path maps one-to-one to its URL (/x.md is the
// Markdown copy of https://build.caitlyn.ai/x/), so it is the same document either way, with no conflict or duplicate.
// Citations link to the page once the app keeps sourceUrl; nothing here changes.
//
// It is one kb.ingestion.sync of the TypeScript SDK over build/docs/pages.json: a page whose bytes are unchanged is
// skipped, a changed page gets a new version, and a document whose page has gone is removed. The call returns once
// every page is indexed (or failed).
//
// Before the sync, each page whose document is failed is recovered, so once the cause is fixed the next run recovers it
// with no run by hand. The page's file is sent as a new version (the document's replace, CreateDocumentVersion, with
// the document's ETag). When the replace says `unchanged`, the page's bytes are the document's current version's
// (indexed or failed), so the document is processed again (RetryDocument); `restored` or `created` ingest the bytes
// themselves. Either way the run waits until it is indexed (a wait that breaks off for a transient error is tried
// again), and those pages then plan as unchanged and are skipped. A run recovers at most MAX_RECOVERIES documents, and
// starts none with less than RECOVERY_MARGIN_MS of its deadline left; the rest are left for the next run. A recovery
// that fails never stops the sync, so one broken page cannot hold back every other page: the job fails at the end,
// naming it, and any left, with the documents still failed. A recovery still ingesting when the run moves on plans as
// in_progress, which stops the plan: nothing publishes that run, and the next one plans around it.
//
// The items send no metadata: the knowledge base stores a custom field without its empty lists and with at most 50
// values, so supplied metadata never equals what it stored, and every unchanged page would plan as `update_metadata`,
// which Start fails. A metadata change is a change to the page's bytes (its front matter), so it is a new version, and
// ingestion reads the new values. Every page's metadata is checked against the field options first, and, once signed
// in, against the knowledge base's own fields; nothing is sent if any page fails.
//
// A plan with a conflict, an item left unresolved, an item still being ingested by an earlier batch (in_progress) or
// an item that would change metadata alone (update_metadata) starts nothing. So does a run that would remove more than
// a tenth of the documents (at least 5), unless DOCS_KB_ALLOW_MASS_REMOVE=1: a broken build would otherwise empty the
// knowledge base. The sync's confirm only reviews the plan: it never changes the planned batch. The whole run has one
// deadline (DEADLINE_MS), under the job's timeout, so it ends with its own error rather than being killed; a batch
// already started goes on ingesting, and the next run plans around it.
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
import { FIELDS, OPTIONS, metadataProblems, parseFrontMatter } from './docs-metadata.mjs';

const root = path.resolve(import.meta.dirname, '..');
const MASS_REMOVE_SHARE = 0.1;
const MASS_REMOVE_FLOOR = 5;
/** The whole run's deadline: under the docs:knowledge-base job's timeout (1 hour). */
export const DEADLINE_MS = 50 * 60_000;

export const PREVIEW_REFUSED = 'build/docs/pages.json is from a preview build; publishing needs the live docs build (docs:build on main or a v* tag, or DOCS_LIVE=on scripts/docs-build.sh). Use --dry-run or --plan.';

/** An error that ends the run with its message: nothing was sent, or the run failed. */
export class PublishError extends Error {}
const fail = (message) => {
  throw new PublishError(message);
};

/**
 * The pages to publish, from the docs build's manifest, each checked, and whether the build was the live one. Throws a
 * PublishError when the manifest is missing or empty, or any page has a problem (each is printed first).
 */
export function loadPages({ manifest = path.join(root, 'build/docs/pages.json'), site = path.join(root, 'build/docs/site'), error = console.error } = {}) {
  if (!fs.existsSync(manifest)) fail('no build/docs/pages.json; run make docs first.');
  const { pages, live } = JSON.parse(fs.readFileSync(manifest, 'utf8'));
  if (!Array.isArray(pages) || !pages.length) fail('no pages; nothing sent.');
  const out = [];
  let bad = 0;
  for (const page of pages) {
    const file = path.join(site, page.path);
    const problems = [];
    let front;
    if (!fs.existsSync(file)) problems.push('no such file');
    else {
      front = parseFrontMatter(fs.readFileSync(file, 'utf8'));
      if (!front) problems.push('no front matter');
      else problems.push(...metadataProblems(front));
    }
    const metadata = pick(page.metadata ?? {});
    if (front && JSON.stringify(pick(front)) !== JSON.stringify(metadata)) problems.push('its front matter and its manifest metadata differ');
    if (!/^https:\/\/[^/]+\//.test(page.url ?? '')) problems.push(`its URL "${page.url}" is not an https address`);
    for (const p of problems) error(`${page.path}: ${p}`);
    if (problems.length) bad++;
    // `metadata` is for the checks and the dry run only: the items never send it (see the top of the file).
    else out.push({ path: `/${page.path}`, file, externalId: page.url, sourceUrl: page.url, metadata });
  }
  if (bad) fail(`${bad} of ${pages.length} pages have problems; nothing sent.`);
  const urls = new Set();
  for (const p of out) {
    if (urls.has(p.externalId)) fail(`two pages have the URL ${p.externalId}; nothing sent.`);
    urls.add(p.externalId);
  }
  return { pages: out, live: live === true };
}

/** The custom-field values of a page, in the fields' order, leaving out any that are not set. */
function pick(m) {
  const out = {};
  for (const k of FIELDS) {
    if (m[k] === undefined) continue;
    out[k] = k === 'sinceVersion' && typeof m[k] === 'string' ? Number(m[k]) : m[k];
  }
  return out;
}

/** Problems with the pages' values against the knowledge base's own fields (ListFields), as ingestion would see them. */
export function fieldProblems(fields, pages) {
  const byKey = new Map(fields.map((f) => [f.key, f]));
  const problems = [];
  for (const key of FIELDS) if (!byKey.has(key)) problems.push(`the knowledge base has no field "${key}"`);
  for (const key of ['pageType', 'resources', 'integrations']) {
    const field = byKey.get(key);
    const options = new Set((field?.choices ?? []).map((c) => c.key));
    if (!field || !options.size) continue;
    const used = new Set(pages.flatMap((p) => [p.metadata[key]].flat().filter((v) => v !== undefined)));
    for (const v of used) if (!options.has(v)) problems.push(`${key}: "${v}" is not one of the knowledge base's choices`);
    for (const v of OPTIONS[key]) if (!options.has(v)) problems.push(`${key}: scripts/docs-metadata.mjs allows "${v}", which the knowledge base does not have`);
  }
  return problems;
}

/** How many documents the plan removes, and how many the knowledge base has under the folder now. */
export function removals(items) {
  const existing = items.filter((i) => ['unchanged', 'changed', 'moved', 'in_progress', 'to_remove'].includes(i.outcome)).length;
  const removed = items.filter((i) => i.outcome === 'to_remove' || i.action === 'remove').length;
  return { removed, existing };
}

/** Whether a plan removes too much to go ahead without DOCS_KB_ALLOW_MASS_REMOVE=1. */
export function tooManyRemovals({ removed, existing }) {
  return removed >= MASS_REMOVE_FLOOR && removed > existing * MASS_REMOVE_SHARE;
}

/**
 * The pages whose documents are failed now, each with its document. A document with an externalId is matched by it
 * alone; one without, by its path. A page is matched by one failed document at most: a second is left alone, and stays
 * failed, which fails the job.
 */
export function failedPages(pages, failedDocuments) {
  const byPath = new Map(pages.map((p) => [p.path, p]));
  const byExternalId = new Map(pages.map((p) => [p.externalId, p]));
  const taken = new Set();
  return failedDocuments.flatMap((d) => {
    const page = d.externalId ? byExternalId.get(d.externalId) : byPath.get(`${d.folder}${d.name}`);
    if (!page || taken.has(page.path)) return [];
    taken.add(page.path);
    return [{ page, document: d }];
  });
}

/** How many failed documents are recovered at once: few, so a recovery does not throttle ingestion. */
export const REPLACE_CONCURRENCY = 4;
/** How many times a recovery's wait is tried in all, when it breaks off for a transient error. */
export const WAIT_ATTEMPTS = 3;
/** The most failed documents one run recovers; the rest wait for the next run. */
export const MAX_RECOVERIES = 40;
/** No recovery starts with less than this left before the run's deadline. */
export const RECOVERY_MARGIN_MS = 15 * 60_000;
/** A recovery's statuses that count as recovered, as the sync counts them. */
const RECOVERED = new Set(['indexed', 'partially_indexed']);
const isAbort = (err, signal) => !!signal?.aborted || err?.name === 'AbortError' || err?.name === 'TimeoutError';
/**
 * An error a wait may break off with that says nothing about the document: a throttle or a server error, a
 * connection that failed with no response (CONNECTION_ERROR), or a watch stream that dropped (STREAM_LOST). A failed
 * ingestion (the job's own error, such as DOCUMENT_FAILED) is not one.
 */
export function isTransient(err) {
  const status = err?.$metadata?.httpStatusCode ?? err?.status;
  if (err?.$retryable) return true;
  if ([429, 500, 502, 503, 504].includes(status)) return true;
  return ['CONNECTION_ERROR', 'STREAM_LOST'].includes(err?.code);
}

/** A work's wait(), tried again while it breaks off for a transient error, up to WAIT_ATTEMPTS in all. */
async function waitFor(work, signal) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await work.wait({ signal });
    } catch (err) {
      if (isAbort(err, signal) || !isTransient(err) || attempt >= WAIT_ATTEMPTS) throw err;
    }
  }
}

/**
 * Recovers each failed page's document: sends the page's file as a new version (If-Match the document's ETag), or,
 * when the replace says `unchanged` (the bytes are the current version's), processes the document again (retry), and
 * waits until it is indexed. Starts a recovery only while `canStart()`. Returns the problems, one per page not
 * recovered, and the pages left unstarted; never throws for one (a 412 or a failed ingestion is a problem), only when
 * the run is aborted.
 */
export async function replaceFailed(kb, failed, { signal, log = console.log, canStart = () => true } = {}) {
  const problems = [];
  const left = [];
  const queue = [...failed];
  const recover = async ({ page, document }) => {
    const doc = kb.documents(document.id);
    const replaced = doc.replace(page.file, {}, { signal, ...(document.etag ? { ifMatch: document.etag } : {}) });
    const { result } = await replaced;
    let work = replaced;
    if (result === 'unchanged') {
      // These bytes are the document's current version's (indexed or failed): process it again.
      work = doc.retry({ signal });
      await work;
    }
    const done = await waitFor(work, signal);
    const how = result === 'unchanged' ? 'processed again' : `replaced (${result})`;
    log(`  ${how}  ${page.path} (${document.id}): now ${done.status}`);
    if (!RECOVERED.has(done.status)) problems.push(`${page.path} (${document.id}): ${how}, now ${done.status}`);
  };
  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      if (!canStart()) {
        left.push(next, ...queue.splice(0));
        return;
      }
      try {
        await recover(next);
      } catch (err) {
        if (isAbort(err, signal)) throw err;
        problems.push(`${next.page.path} (${next.document.id}): ${err?.code ?? err?.name ?? 'Error'} ${err?.detail ?? err?.message ?? ''}`.trim());
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(REPLACE_CONCURRENCY, failed.length) }, worker));
  return { problems, left };
}

/**
 * Why a plan must not start: a conflict; an item left unresolved (the batch would stop
 * at Start and stay planned); an item whose document an earlier batch is still ingesting (`in_progress`: this run would
 * skip it, and its page could be left behind); or an `update_metadata` item (which Start fails: a batch cannot yet
 * change metadata alone).
 */
export function planProblems(items) {
  return items
    .filter((i) => i.outcome === 'conflict' || i.outcome === 'in_progress' || i.resolution === 'unresolved' || i.resolution === 'update_metadata')
    .map((i) => `${i.outcome}${i.reason ? ` (${i.reason})` : ''}, ${i.resolution}  ${i.path}`);
}

/** Counts of items by a key (outcome or status), as "new 3, unchanged 470". */
const counts = (items, key) => {
  const c = {};
  for (const i of items) c[i[key] ?? 'none'] = (c[i[key] ?? 'none'] ?? 0) + 1;
  return Object.entries(c).sort(([a], [b]) => a.localeCompare(b)).map(([k, n]) => `${k} ${n}`).join(', ');
};

/** The sync's options: every rule explicit, so a conflict is asked about, and a plan with one starts nothing. */
const syncOptions = (signal) => ({
  folder: '/',
  policy: { onUnchanged: 'skip', onMoved: 'move', onRemove: 'remove', onConflict: { default: 'ask' } },
  removeMissing: true,
  concurrency: 8,
  signal,
});

/**
 * The confirm the sync is given: it prints the plan and decides whether it may start, changing nothing. It returns
 * false, so the SDK cancels the batch, for a plan with problems, one that removes too much, or any plan when
 * `planOnly`. `state` records the plan it saw, why it refused, and whether it started.
 */
export function makeConfirm({ planOnly = false, env = process.env, log = console.log, error = console.error, state = {} } = {}) {
  return (plan) => {
    const label = planOnly ? 'docs-kb-publish (plan)' : 'docs-kb-publish: planned';
    const r = removals(plan.items);
    const problems = planProblems(plan.items);
    state.plan = plan;
    log(`${label}: ${plan.items.length} items: ${counts(plan.items, 'outcome')}. It removes ${r.removed} of ${r.existing} documents.`);
    for (const i of plan.items.filter((x) => x.outcome !== 'unchanged')) log(`  ${i.outcome}  ${i.path}`);
    for (const p of problems) error(`  ${p}`);
    if (problems.length) {
      state.refused = `the plan has ${problems.length} items it cannot start (a conflict, unresolved, still being ingested, or metadata alone); nothing changed.`;
      return false;
    }
    if (tooManyRemovals(r) && env.DOCS_KB_ALLOW_MASS_REMOVE !== '1') {
      state.refused = `the plan removes ${r.removed} of ${r.existing} documents, more than a tenth; nothing changed. If that is right, run again with DOCS_KB_ALLOW_MASS_REMOVE=1.`;
      return false;
    }
    if (planOnly) return false;
    state.started = true;
    return true;
  };
}

/**
 * Plans, and unless `planOnly` publishes, the pages into the knowledge base `kb` (the SDK's knowledgeBases(id) scope).
 * Throws a PublishError when the run fails or refuses; returns the sync's report (undefined for a plan).
 */
export async function publish({ kb, pages, live, planOnly = false, env = process.env, signal, now = Date.now, deadlineAt = now() + DEADLINE_MS, log = console.log, error = console.error }) {
  if (!planOnly && !live) fail(PREVIEW_REFUSED);

  const fields = [];
  for await (const f of kb.fields.list({}, { signal })) fields.push(f);
  const wrong = fieldProblems(fields, pages);
  if (wrong.length) {
    for (const w of wrong) error(`docs-kb-publish: ${w}`);
    fail('the pages do not match the knowledge base\'s fields; nothing sent.');
  }

  // The documents failed now: each page of one is recovered first (replaceFailed); a plan only names them.
  const failedNow = [];
  for await (const d of kb.documents.list({ deep: true, status: 'failed' }, { signal })) failedNow.push(d);
  const failed = failedPages(pages, failedNow);
  if (failed.length) log(`docs-kb-publish: ${failed.length} pages have failed documents${planOnly ? ', which a publish recovers first' : '; recovering each first'}:`);
  for (const { page, document } of failed) if (planOnly) log(`  failed  ${page.path} (${document.id})`);
  let replaceProblems = [];
  let left = [];
  if (failed.length && !planOnly) {
    // At most MAX_RECOVERIES, and none started with less than RECOVERY_MARGIN_MS of the deadline left: the sync and the
    // checks after it need the rest. Those left are recovered by the next run.
    const canStart = () => deadlineAt - now() >= RECOVERY_MARGIN_MS;
    const recovered = await replaceFailed(kb, failed.slice(0, MAX_RECOVERIES), { signal, log, canStart });
    replaceProblems = recovered.problems;
    left = [...recovered.left, ...failed.slice(MAX_RECOVERIES)];
  }
  for (const p of replaceProblems) error(`  not recovered  ${p}`);
  if (left.length) log(`docs-kb-publish: ${left.length} failed documents are left for the next run (at most ${MAX_RECOVERIES} a run, and none started with under ${RECOVERY_MARGIN_MS / 60_000} minutes left).`);

  const items = pages.map(({ path: p, file, externalId, sourceUrl }) => ({ path: p, file, externalId, sourceUrl }));
  const state = {};
  const confirm = makeConfirm({ planOnly, env, log, error, state });

  if (planOnly) {
    // A sync whose confirm prints the plan and declines it: the SDK then cancels the batch. Its estimate may be missing
    // (a deployment without ingestion estimates), which a confirm is shown rather than failed by.
    try {
      await kb.ingestion.sync(items, { ...syncOptions(signal), confirm });
    } catch (err) {
      if (err?.code !== 'CANCELLED') throw err;
    }
    if (state.refused) fail(state.refused);
    log('docs-kb-publish (plan): the batch is cancelled; nothing changed.');
    return undefined;
  }

  const failedItems = [];
  let report;
  try {
    report = await kb.ingestion.sync(items, {
      ...syncOptions(signal),
      confirm,
      onItem: (item) => {
        if (item.status === 'failed') failedItems.push(item);
      },
    });
  } catch (err) {
    if (err?.code === 'CANCELLED' && state.refused) fail(state.refused);
    throw err;
  }
  log(`docs-kb-publish: batch ${report.batch.id} ${report.batch.status}: ${counts(report.items, 'status')}.`);
  for (const i of failedItems) error(`  failed  ${i.path}: ${i.failureCode ?? ''} ${i.failureDetail ?? ''}`);
  // Any document still failed in the knowledge base fails the job too, whether this batch or an earlier one failed it:
  // the next run recovers each of them first, so fixing the cause and running again recovers them.
  const stillFailed = [];
  for await (const d of kb.documents.list({ deep: true, status: 'failed' }, { signal })) stillFailed.push(d);
  for (const d of stillFailed) error(`  still failed  ${d.folder}${d.name} (${d.id}): ${d.failure?.code ?? ''}`);
  if (stillFailed.length) error(`docs-kb-publish: ${stillFailed.length} documents are failed in the knowledge base; the next run recovers each, once the cause is fixed.`);
  for (const p of replaceProblems) error(`  not recovered before the sync  ${p}`);
  if (replaceProblems.length) error(`docs-kb-publish: ${replaceProblems.length} of ${failed.length} failed documents were not recovered before the sync.`);
  for (const { page, document } of left) error(`  left for the next run  ${page.path} (${document.id})`);
  if (failedItems.length || stillFailed.length || replaceProblems.length || left.length || report.batch.status !== 'succeeded') {
    fail(`batch ${report.batch.id} ${report.batch.status}; ${failedItems.length} items failed, ${stillFailed.length} documents are still failed, ${replaceProblems.length} failed documents were not recovered, and ${left.length} were left for the next run.`);
  }
  return report;
}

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
