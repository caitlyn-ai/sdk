// The docs publisher's checks: the manifest it reads, the pages' values against the knowledge base's own fields, the
// guard that stops a run removing most of the knowledge base, the failed documents it replaces before the sync, the
// plans it refuses to start, and the preview build it refuses to publish.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { MAX_RECOVERIES, PREVIEW_REFUSED, PublishError, RECOVERY_MARGIN_MS, REPLACE_CONCURRENCY, WAIT_ATTEMPTS, failedPages, fieldProblems, loadPages, makeConfirm, planProblems, publish, removals, tooManyRemovals } from './docs-kb-publish.mjs';
import { OPTIONS, frontMatter } from './docs-metadata.mjs';

const choices = (keys) => keys.map((key) => ({ key, value: key }));
const fields = [
  { key: 'pageType', type: 'string', choices: choices(OPTIONS.pageType) },
  { key: 'sinceVersion', type: 'number' },
  { key: 'resources', type: 'list', choices: choices(OPTIONS.resources) },
  { key: 'integrations', type: 'list', choices: choices(OPTIONS.integrations) },
  { key: 'operations', type: 'list' },
];
const page = (metadata) => ({ path: '/guides/x.md', metadata });

test('pages whose values are all the knowledge base\'s choices pass', () => {
  assert.deepEqual(fieldProblems(fields, [page({ pageType: 'guide', sinceVersion: 5000115000000, resources: ['agent'], integrations: [], operations: ['GetAgentVersion'] })]), []);
});

test('a value the knowledge base has no choice for, a choice it lacks, and a missing field are each a problem', () => {
  const lacking = fields.map((f) => (f.key === 'resources' ? { ...f, choices: choices(OPTIONS.resources.filter((r) => r !== 'workspace')) } : f)).filter((f) => f.key !== 'operations');
  const problems = fieldProblems(lacking, [page({ pageType: 'guide', resources: ['workspace'] })]);
  assert.ok(problems.some((p) => p.includes('no field "operations"')), problems.join('\n'));
  assert.ok(problems.some((p) => p.includes('resources: "workspace" is not one of')), problems.join('\n'));
  assert.ok(problems.some((p) => p.includes('allows "workspace", which the knowledge base does not have')), problems.join('\n'));
});

test('removals counts the documents a plan removes against those the knowledge base has', () => {
  const items = [
    ...Array.from({ length: 90 }, () => ({ outcome: 'unchanged' })),
    ...Array.from({ length: 5 }, () => ({ outcome: 'changed' })),
    ...Array.from({ length: 5 }, () => ({ outcome: 'to_remove' })),
    { outcome: 'new' },
  ];
  assert.deepEqual(removals(items), { removed: 5, existing: 100 });
});

test('a few removals go ahead; more than a tenth of the documents (at least 5) stop the run', () => {
  assert.equal(tooManyRemovals({ removed: 3, existing: 10 }), false, 'under the floor of 5');
  assert.equal(tooManyRemovals({ removed: 10, existing: 475 }), false, 'about 2 per cent');
  assert.equal(tooManyRemovals({ removed: 48, existing: 475 }), true, 'just over a tenth');
  assert.equal(tooManyRemovals({ removed: 475, existing: 475 }), true, 'an empty build');
});

const planned = (path, outcome, resolution, documentId, more = {}) => ({ id: `item-${path}`, path, outcome, resolution, etag: '1', ...(documentId ? { matches: [{ documentId, path }] } : {}), ...more });

test('a failed document is matched by its externalId alone when it has one, else by its path; never two to one page', () => {
  const pages = [
    { path: '/a.md', externalId: 'https://build.caitlyn.ai/a/' },
    { path: '/guides/b.md', externalId: 'https://build.caitlyn.ai/guides/b/' },
  ];
  const failed = failedPages(pages, [
    { id: 'doc-b', folder: '/guides/', name: 'b.md' },
    { id: 'doc-z', folder: '/', name: 'gone.md' },
    { id: 'doc-a', folder: '/old/', name: 'a.md', externalId: 'https://build.caitlyn.ai/a/' },
    { id: 'doc-y', folder: '/guides/', name: 'b.md', externalId: 'https://build.caitlyn.ai/unknown/' },
    { id: 'doc-b2', folder: '/', name: 'x.md', externalId: 'https://build.caitlyn.ai/guides/b/' },
  ]);
  assert.deepEqual(failed.map(({ page, document }) => [page.path, document.id]), [
    ['/guides/b.md', 'doc-b'],
    ['/a.md', 'doc-a'],
  ], 'doc-y has an externalId no page has, so its path is not tried; doc-b2 names a page already matched');
});

test('a conflict, an unresolved item or a metadata-only update stops the plan; a clean plan has no problems', () => {
  assert.deepEqual(planProblems([planned('/a.md', 'unchanged', 'skip', 'doc-a'), planned('/b.md', 'changed', 'new_version', 'doc-b'), planned('/gone.md', 'to_remove', 'remove', 'doc-c')]), []);
  const problems = planProblems([
    planned('/a.md', 'conflict', 'unresolved', 'doc-a', { reason: 'path_taken' }),
    planned('/b.md', 'conflict', 'skip', 'doc-b', { reason: 'duplicate_path' }),
    planned('/c.md', 'to_remove', 'unresolved', 'doc-c'),
    planned('/d.md', 'unchanged', 'update_metadata', 'doc-d'),
  ]);
  assert.deepEqual(problems, ['conflict (path_taken), unresolved  /a.md', 'conflict (duplicate_path), skip  /b.md', 'to_remove, unresolved  /c.md', 'unchanged, update_metadata  /d.md']);
});

test('an item an earlier batch is still ingesting stops the plan', () => {
  assert.deepEqual(planProblems([planned('/a.md', 'in_progress', 'skip', 'doc-a')]), ['in_progress, skip  /a.md']);
});

// ------------------------------------------------------------------------------------------------ loadPages

const META = { pageType: 'guide', sinceVersion: 5000115000000, resources: ['agent'], integrations: [], operations: [] };
/** A docs build in a temporary folder: pages.json and each page's Markdown copy; returns loadPages' options. */
function build(pages, { live = true, front = (p) => p.metadata, manifest } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'docs-kb-'));
  const site = path.join(dir, 'site');
  for (const p of pages) {
    fs.mkdirSync(path.dirname(path.join(site, p.path)), { recursive: true });
    fs.writeFileSync(path.join(site, p.path), `${frontMatter(front(p))}\n# ${p.path}\n`);
  }
  fs.writeFileSync(path.join(dir, 'pages.json'), JSON.stringify(manifest ?? { live, pages }));
  return { manifest: path.join(dir, 'pages.json'), site, error: () => {} };
}
const docPage = (name, more = {}) => ({ path: `${name}.md`, url: `https://build.caitlyn.ai/${name}/`, title: name, metadata: META, ...more });
const throwsPublish = (fn, pattern) => assert.throws(fn, (err) => err instanceof PublishError && pattern.test(err.message));

test('loadPages reads each page as an item keyed by its URL, and says whether the build was the live one', () => {
  const { pages, live } = loadPages(build([docPage('a'), docPage('guides/b')]));
  assert.equal(live, true);
  assert.deepEqual(pages.map((p) => [p.path, p.externalId, p.sourceUrl]), [
    ['/a.md', 'https://build.caitlyn.ai/a/', 'https://build.caitlyn.ai/a/'],
    ['/guides/b.md', 'https://build.caitlyn.ai/guides/b/', 'https://build.caitlyn.ai/guides/b/'],
  ]);
  assert.equal(loadPages(build([docPage('a')], { live: false })).live, false, 'a preview build');
  assert.equal(loadPages(build([docPage('a')], { manifest: { pages: [docPage('a')] } })).live, false, 'a manifest that does not say is not live');
});

test('loadPages refuses a missing manifest, an empty one, a page whose front matter differs, and two pages with one URL', () => {
  throwsPublish(() => loadPages({ manifest: path.join(os.tmpdir(), 'no-such-dir', 'pages.json'), error: () => {} }), /no build\/docs\/pages.json/);
  throwsPublish(() => loadPages(build([])), /no pages; nothing sent/);
  throwsPublish(() => loadPages(build([], { manifest: {} })), /no pages; nothing sent/);
  const seen = [];
  const differs = build([docPage('a'), docPage('b')], { front: (p) => (p.path === 'b.md' ? { ...META, pageType: 'concept' } : META) });
  throwsPublish(() => loadPages({ ...differs, error: (m) => seen.push(m) }), /1 of 2 pages have problems/);
  assert.deepEqual(seen, ['b.md: its front matter and its manifest metadata differ']);
  throwsPublish(() => loadPages(build([docPage('a'), docPage('b', { url: 'https://build.caitlyn.ai/a/' })])), /two pages have the URL https:\/\/build.caitlyn.ai\/a\//);
});

// ------------------------------------------------------------------------------------------------ publish and confirm

/** A failed document as ListDocuments returns it: no version fields (the v3 Document has none). */
const failedDoc = (id, more = {}) => ({ id, knowledgeBaseId: 'kb', name: `${id}.md`, folder: '/', status: 'failed', etag: `"${id}-1"`, failure: { code: 'INGESTION_FAILED' }, ...more });
/** The error the SDK's wait() raises for a failed ingestion: its jobError, the job's own code, with no HTTP status. */
const ingestionFailed = () => Object.assign(new Error('The document failed'), { name: 'CaitlynError', status: 0, code: 'DOCUMENT_FAILED', detail: 'Processing failed.' });
/** A throttle a wait can break off with. */
const throttled = () => Object.assign(new Error('Too many requests'), { name: 'CaitlynError', status: 429, code: 'THROTTLED', $retryable: { throttling: true } });
/** The SDK's error for a request that got no response, and for a watch stream that dropped: status 0. */
const connectionError = () => Object.assign(new Error('fetch failed'), { name: 'CaitlynError', status: 0, code: 'CONNECTION_ERROR' });
const streamLost = () => Object.assign(new Error('The stream ended'), { name: 'CaitlynError', status: 0, code: 'STREAM_LOST' });
const operation = (id) => ({ id: `op-${id}`, status: 'running' });

/**
 * A knowledge base scope with the calls the publisher makes, recording them in `calls`. Its sync calls confirm with
 * `plan` and, as the SDK does, raises CANCELLED when confirm returns false. `failed` lists the failed documents (ids,
 * or documents; the first listing), and the listing after the sync lists `stillFailed`. `recover[id]` says how a
 * document's recovery goes: `result` (the replace's, default `created`), `status` (what wait() returns once done;
 * `failed` raises as the SDK's wait() does), `raise` (an Error the replace raises) and `waitErrors` (errors wait()
 * raises first, in order). `inFlight.max` is the most recoveries at once.
 */
function fakeKb({ plan, failed = [], stillFailed = [], recover = {}, fields = defaultFields } = {}) {
  const calls = [];
  const inFlight = { now: 0, max: 0 };
  let lists = 0;
  const work = (id, how, value) => {
    const r = recover[id] ?? {};
    const waitErrors = [...(r.waitErrors ?? [])];
    return Object.assign(value, {
      wait: async () => {
        calls.push(['wait', id, how]);
        if (waitErrors.length) throw waitErrors.shift();
        inFlight.now--;
        if ((r.status ?? 'indexed') === 'failed') throw ingestionFailed();
        return { ...failedDoc(id), status: r.status ?? 'indexed' };
      },
    });
  };
  const documents = (id) => ({
    replace: (file, input, options) => {
      calls.push(['replace', id, file, options?.ifMatch]);
      const r = recover[id] ?? {};
      if (options?.signal?.aborted) return work(id, 'replace', Promise.reject(options.signal.reason));
      inFlight.max = Math.max(inFlight.max, ++inFlight.now);
      return work(id, 'replace', Promise.resolve().then(() => {
        if (r.raise) {
          inFlight.now--;
          throw r.raise;
        }
        return { result: r.result ?? 'created', version: { number: 2 }, location: `/api/v3/knowledge-bases/kb/documents/${id}/versions/2`, ...(r.result === 'unchanged' ? {} : { operation: operation(id) }) };
      }));
    },
    retry: () => (calls.push(['retry', id]), work(id, 'retry', Promise.resolve({ etag: `"${id}-2"`, document: { ...failedDoc(id), status: 'processing' }, operation: operation(id) }))),
  });
  documents.list = async function* (input) {
    calls.push(['ListDocuments', input.status]);
    yield* (lists++ ? stillFailed : failed).map((d) => (typeof d === 'string' ? failedDoc(d) : d));
  };
  const kb = {
    fields: { list: async function* () { yield* fields; } },
    documents,
    ingestion: {
      sync: async (items, options) => {
        calls.push(['sync', items.length, Object.keys(items[0]).sort().join(',')]);
        if (!(await options.confirm(plan))) throw Object.assign(new Error('declined'), { code: 'CANCELLED' });
        calls.push(['start']);
        return { batch: { id: plan.batch.id, status: 'succeeded' }, items: plan.items.map((i) => ({ ...i, status: 'indexed' })) };
      },
    },
  };
  return { kb, calls, inFlight };
}
const defaultFields = [
  { key: 'pageType', choices: OPTIONS.pageType.map((key) => ({ key })) },
  { key: 'sinceVersion' },
  { key: 'resources', choices: OPTIONS.resources.map((key) => ({ key })) },
  { key: 'integrations', choices: OPTIONS.integrations.map((key) => ({ key })) },
  { key: 'operations' },
];
const quiet = { log: () => {}, error: () => {} };
const somePages = [{ path: '/a.md', file: '/x/a.md', externalId: 'https://build.caitlyn.ai/a/', sourceUrl: 'https://build.caitlyn.ai/a/', metadata: META }];
const planOf = (...items) => ({ batch: { id: 'batch-1', etag: '"b-1"' }, items });

test('publishing a preview build is refused before anything is sent', async () => {
  const { kb, calls } = fakeKb({ plan: planOf() });
  await assert.rejects(publish({ kb, pages: somePages, live: false, ...quiet }), (err) => err instanceof PublishError && err.message === PREVIEW_REFUSED);
  assert.deepEqual(calls, []);
});

test('a plan of a preview build is allowed, prints the plan and starts nothing', async () => {
  const { kb, calls } = fakeKb({ plan: planOf(planned('/a.md', 'unchanged', 'skip', 'doc-a')) });
  const out = [];
  await publish({ kb, pages: somePages, live: false, planOnly: true, log: (m) => out.push(m), error: () => {} });
  assert.ok(out[0].startsWith('docs-kb-publish (plan): 1 items: unchanged 1.'), out[0]);
  assert.ok(!calls.some(([c]) => c === 'start' || c === 'replace'));
});

test('items send their path, file, externalId and sourceUrl, never metadata', async () => {
  const { kb, calls } = fakeKb({ plan: planOf(planned('/a.md', 'unchanged', 'skip', 'doc-a')) });
  await publish({ kb, pages: somePages, live: true, ...quiet });
  assert.deepEqual(calls.find(([c]) => c === 'sync'), ['sync', 1, 'externalId,file,path,sourceUrl']);
});

const pageNamed = (name) => ({ ...somePages[0], path: `/${name}.md`, file: `/x/${name}.md`, externalId: `https://build.caitlyn.ai/${name}/`, sourceUrl: `https://build.caitlyn.ai/${name}/` });
const unchangedPlan = (...names) => planOf(...names.map((n) => planned(`/${n}.md`, 'unchanged', 'skip', `doc-${n}`)));

test('each page whose document is failed is replaced with its file, If-Match its ETag, and indexed before the sync', async () => {
  const { kb, calls } = fakeKb({ plan: unchangedPlan('a', 'b'), failed: ['b'] });
  const report = await publish({ kb, pages: [pageNamed('a'), pageNamed('b')], live: true, ...quiet });
  assert.equal(report.batch.status, 'succeeded');
  assert.deepEqual(calls.filter(([c]) => ['replace', 'retry', 'wait', 'sync', 'start'].includes(c)), [['replace', 'b', '/x/b.md', '"b-1"'], ['wait', 'b', 'replace'], ['sync', 2, 'externalId,file,path,sourceUrl'], ['start']]);
});

test('a replace that is unchanged (the document has the page\'s bytes, in the version that failed) processes it again', async () => {
  const { kb, calls } = fakeKb({ plan: unchangedPlan('a'), failed: ['a'], recover: { a: { result: 'unchanged' } } });
  assert.equal((await publish({ kb, pages: [pageNamed('a')], live: true, ...quiet })).batch.status, 'succeeded');
  assert.deepEqual(calls.filter(([c]) => ['replace', 'retry', 'wait'].includes(c)), [['replace', 'a', '/x/a.md', '"a-1"'], ['retry', 'a'], ['wait', 'a', 'retry']]);
});

test('a document processed again that fails again is not recovered, and the job fails at the end', async () => {
  const { kb, calls } = fakeKb({ plan: unchangedPlan('a'), failed: ['a'], recover: { a: { result: 'unchanged', status: 'failed' } } });
  await assert.rejects(publish({ kb, pages: [pageNamed('a')], live: true, ...quiet }), /1 failed documents were not recovered/);
  assert.ok(calls.some(([c]) => c === 'start'), 'the sync ran');
});

test('a replacement indexed with some enrichments missing (partially_indexed) counts as recovered', async () => {
  const { kb } = fakeKb({ plan: unchangedPlan('a'), failed: ['a'], recover: { a: { status: 'partially_indexed' } } });
  assert.equal((await publish({ kb, pages: [pageNamed('a')], live: true, ...quiet })).batch.status, 'succeeded');
});

test(`a wait that breaks off for a transient error is tried again, up to ${WAIT_ATTEMPTS} times in all`, async () => {
  const ok = fakeKb({ plan: unchangedPlan('a'), failed: ['a'], recover: { a: { waitErrors: [connectionError(), streamLost()] } } });
  assert.equal((await publish({ kb: ok.kb, pages: [pageNamed('a')], live: true, ...quiet })).batch.status, 'succeeded');
  assert.equal(ok.calls.filter(([c]) => c === 'wait').length, 3);
  const stuck = fakeKb({ plan: unchangedPlan('a'), failed: ['a'], recover: { a: { waitErrors: [throttled(), throttled(), throttled(), throttled()] } } });
  await assert.rejects(publish({ kb: stuck.kb, pages: [pageNamed('a')], live: true, ...quiet }), /1 failed documents were not recovered/);
  assert.equal(stuck.calls.filter(([c]) => c === 'wait').length, WAIT_ATTEMPTS);
});

test('a throttle is tried again too; a failed ingestion is not', async () => {
  const ok = fakeKb({ plan: unchangedPlan('a'), failed: ['a'], recover: { a: { waitErrors: [throttled()] } } });
  assert.equal((await publish({ kb: ok.kb, pages: [pageNamed('a')], live: true, ...quiet })).batch.status, 'succeeded');

  const { kb, calls } = fakeKb({ plan: unchangedPlan('a'), failed: ['a'], recover: { a: { status: 'failed' } } });
  await assert.rejects(publish({ kb, pages: [pageNamed('a')], live: true, ...quiet }), PublishError);
  assert.equal(calls.filter(([c]) => c === 'wait').length, 1);
});

test(`a run recovers at most ${MAX_RECOVERIES} documents; the rest are left for the next run, named, and fail the job`, async () => {
  const names = Array.from({ length: MAX_RECOVERIES + 3 }, (_, n) => `p${n}`);
  const { kb, calls } = fakeKb({ plan: unchangedPlan(...names), failed: names });
  const errors = [];
  await assert.rejects(publish({ kb, pages: names.map(pageNamed), live: true, log: () => {}, error: (m) => errors.push(m) }), (err) => err instanceof PublishError && /3 were left for the next run/.test(err.message));
  assert.equal(calls.filter(([c]) => c === 'replace').length, MAX_RECOVERIES);
  assert.ok(calls.some(([c]) => c === 'start'), 'the sync ran');
  assert.deepEqual(errors.filter((m) => m.startsWith('  left for the next run')), names.slice(MAX_RECOVERIES).map((n) => `  left for the next run  /${n}.md (${n})`));
});

test(`no recovery starts with less than ${RECOVERY_MARGIN_MS / 60_000} minutes of the deadline left`, async () => {
  const deadlineAt = 1_000_000_000;
  // The first two recoveries start with the margin exactly left; then the clock reads past it.
  let reads = 0;
  const now = () => (reads++ < 2 ? deadlineAt - RECOVERY_MARGIN_MS : deadlineAt - RECOVERY_MARGIN_MS + 1);
  const names = ['a', 'b', 'c', 'd', 'e', 'f'];
  const { kb, calls } = fakeKb({ plan: unchangedPlan(...names), failed: names });
  await assert.rejects(publish({ kb, pages: names.map(pageNamed), live: true, now, deadlineAt, ...quiet }), /4 were left for the next run/);
  assert.deepEqual(calls.filter(([c]) => c === 'replace').map(([, id]) => id), ['a', 'b']);
  assert.ok(calls.some(([c]) => c === 'start'), 'the sync still ran');
});

test('a replacement that fails still lets the sync run, then fails the job naming it', async () => {
  for (const r of [{ raise: Object.assign(new Error('The document changed'), { name: 'CaitlynError', status: 412, code: 'PRECONDITION_FAILED' }) }, { status: 'failed' }, { status: 'processing' }]) {
    const { kb, calls } = fakeKb({ plan: unchangedPlan('a'), failed: ['a'], recover: { a: r } });
    const errors = [];
    await assert.rejects(publish({ kb, pages: [pageNamed('a')], live: true, log: () => {}, error: (m) => errors.push(m) }), (err) => err instanceof PublishError && /1 failed documents were not recovered/.test(err.message));
    assert.ok(calls.some(([c]) => c === 'start'), `the sync ran (${JSON.stringify(r)})`);
    assert.ok(errors.some((m) => m.startsWith('  not recovered before the sync  /a.md (a): ')), errors.join('\n'));
  }
});

test('of one page recovered and one not, both are tried, and the job fails naming one of two', async () => {
  const { kb, calls } = fakeKb({ plan: unchangedPlan('a', 'b'), failed: ['a', 'b'], recover: { b: { status: 'failed' } } });
  const errors = [];
  await assert.rejects(publish({ kb, pages: [pageNamed('a'), pageNamed('b')], live: true, log: () => {}, error: (m) => errors.push(m) }), PublishError);
  assert.deepEqual(calls.filter(([c]) => c === 'replace').map(([, id]) => id).sort(), ['a', 'b']);
  assert.ok(errors.includes('docs-kb-publish: 1 of 2 failed documents were not recovered before the sync.'), errors.join('\n'));
});

test(`at most ${REPLACE_CONCURRENCY} documents are recovered at once`, async () => {
  const names = Array.from({ length: 10 }, (_, n) => `p${n}`);
  const { kb, calls, inFlight } = fakeKb({ plan: unchangedPlan(...names), failed: names });
  await publish({ kb, pages: names.map(pageNamed), live: true, ...quiet });
  assert.equal(calls.filter(([c]) => c === 'replace').length, 10);
  assert.equal(inFlight.max, REPLACE_CONCURRENCY);
});

test('an aborted run is raised as it is, not as a replacement problem', async () => {
  const controller = new AbortController();
  controller.abort(Object.assign(new Error('The run passed its deadline'), { name: 'TimeoutError' }));
  const { kb, calls } = fakeKb({ plan: unchangedPlan('a'), failed: ['a'] });
  // The listings ignore the signal here, so the abort first reaches the replace.
  await assert.rejects(publish({ kb, pages: [pageNamed('a')], live: true, signal: controller.signal, ...quiet }), (err) => err.name === 'TimeoutError');
  assert.ok(!calls.some(([c]) => c === 'sync'));
});

test('pages that do not match the knowledge base\'s fields stop the run before any replacement', async () => {
  const { kb, calls } = fakeKb({ plan: unchangedPlan('a'), failed: ['a'], fields: defaultFields.filter((f) => f.key !== 'operations') });
  await assert.rejects(publish({ kb, pages: [pageNamed('a')], live: true, ...quiet }), /do not match the knowledge base's fields/);
  assert.deepEqual(calls, []);
});

test('a plan names the failed pages and replaces nothing', async () => {
  const { kb, calls } = fakeKb({ plan: planOf(planned('/a.md', 'unchanged', 'skip', 'doc-a')), failed: ['a'] });
  const out = [];
  await publish({ kb, pages: somePages, live: true, planOnly: true, log: (m) => out.push(m), error: () => {} });
  assert.ok(out.some((m) => m === '  failed  /a.md (a)'), out.join('\n'));
  assert.ok(!calls.some(([c]) => c === 'replace' || c === 'start'));
});

test('a document still failed after the batch fails the run', async () => {
  const { kb } = fakeKb({ plan: planOf(planned('/a.md', 'unchanged', 'skip', 'doc-a')), stillFailed: ['doc-z'] });
  await assert.rejects(publish({ kb, pages: somePages, live: true, ...quiet }), /1 documents are still failed/);
});

test('confirm declines a plan with a conflict, an in-progress item or too many removals, and starts nothing', async () => {
  for (const [items, why] of [
    [[planned('/a.md', 'conflict', 'unresolved', 'doc-a', { reason: 'path_taken' })], /cannot start/],
    [[planned('/a.md', 'in_progress', 'skip', 'doc-a')], /cannot start/],
    [[planned('/a.md', 'unchanged', 'skip', 'doc-a'), ...Array.from({ length: 5 }, (_, n) => planned(`/gone-${n}.md`, 'to_remove', 'remove', `doc-${n}`))], /more than a tenth/],
  ]) {
    const { kb, calls } = fakeKb({ plan: planOf(...items) });
    await assert.rejects(publish({ kb, pages: somePages, live: true, ...quiet }), (err) => err instanceof PublishError && why.test(err.message));
    assert.ok(!calls.some(([c]) => c === 'start'), why.source);
  }
});

test('DOCS_KB_ALLOW_MASS_REMOVE=1 lets a plan that removes many documents start', async () => {
  const items = [planned('/a.md', 'unchanged', 'skip', 'doc-a'), ...Array.from({ length: 5 }, (_, n) => planned(`/gone-${n}.md`, 'to_remove', 'remove', `doc-${n}`))];
  const confirm = makeConfirm({ env: { DOCS_KB_ALLOW_MASS_REMOVE: '1' }, ...quiet });
  assert.equal(await confirm(planOf(...items)), true);
});

test('a plan run declines even a clean plan', async () => {
  const state = {};
  assert.equal(await makeConfirm({ planOnly: true, state, ...quiet })(planOf(planned('/a.md', 'unchanged', 'skip', 'doc-a'))), false);
  assert.equal(state.refused, undefined, 'declined because it is a plan, not refused');
});
