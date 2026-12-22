// Custom filters (PROTOCOL.md 18): the check made before sending against the rules the server renders, the rules
// cache, and the query the filters are sent as. Every case of the shared vectors (testdata/filter-checks.json) runs
// through a real client, whose rules read and operation call are answered by a handler. No model operation has custom
// filters yet, so the tests give ListDocuments a custom part through the SDK plugin's `filters` option.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { HttpResponse, type HttpRequest } from '@smithy/core/protocols';
import { Caitlyn, CaitlynError, ValidationError } from '@caitlyn-ai/sdk';
import { ListDocumentsCommand } from '@caitlyn-ai/sdk/commands';
import { getCaitlynSdkPlugin, type CustomFilters } from '@caitlyn-ai/sdk-core';
import { FilterRulesCache, filterClauses, lowerFilterText, matchesFilterPattern, parseFilterRules, trimFilterText, type FilterRules } from '../packages/sdk-core/src/filters.js';

const ROOT = process.env.CAITLYN_REPO_ROOT ?? path.resolve(import.meta.dirname, '../..');
interface Vector {
  name: string;
  filters: [string, string, unknown][];
  sent?: [string, string][];
  refused?: { code: string; detail: string; errors: { parameter: string; code: string; detail: string }[] };
}
interface UnreadableVector {
  name: string;
  rules: unknown;
  filters: [string, string, unknown][];
  sent: [string, string][];
}
const VECTORS = JSON.parse(fs.readFileSync(path.join(ROOT, 'testdata/filter-checks.json'), 'utf8')) as {
  rules: FilterRules;
  cases: Vector[];
  unreadableRules: UnreadableVector[];
};

const RULES_PATH = '/api/v3/knowledge-bases/kb%201/filter-rules';

/**
 * A client whose ListDocuments takes custom filters in `filters`, with a handler that answers the rules read with
 * `rules()` (or that status) and records each request.
 */
function client(rules: () => unknown, opts: { rulesStatus?: () => number } = {}) {
  const requests: HttpRequest[] = [];
  const handler = {
    async handle(request: HttpRequest) {
      requests.push(request);
      const json = (status: number, body: unknown) => ({
        response: new HttpResponse({ statusCode: status, headers: { 'content-type': status < 300 ? 'application/json' : 'application/problem+json' }, body: new TextEncoder().encode(JSON.stringify(body)) }),
      });
      if (request.path === RULES_PATH) {
        const status = opts.rulesStatus?.() ?? 200;
        return status === 200 ? json(200, rules()) : json(status, { status, code: status === 403 ? 'PERMISSION_DENIED' : 'NOT_FOUND', title: 'Problem' });
      }
      return json(200, { items: [] });
    },
  };
  const c = new Caitlyn({ workspace: 'your-company.caitlyn.ai', auth: { mode: 'token', token: 'cait-pat-test' }, maxAttempts: 1, requestHandler: handler });
  // The client's own plugin, given a custom part for ListDocuments
  c.transport.middlewareStack.remove('caitlynRetrySafety');
  c.transport.middlewareStack.use(
    getCaitlynSdkPlugin(c.transport.config, {
      sdkModel: '5.0.0',
      retrySafeOperations: ['ListDocuments'],
      filters: ['ListDocuments|filters|/v3/knowledge-bases/{knowledgeBaseId}/filter-rules|knowledgeBaseId'],
    }),
  );
  const list = (filters: CustomFilters) => c.transport.send(new ListDocumentsCommand({ knowledgeBaseId: 'kb 1', filters } as never));
  const rulesReads = () => requests.filter((r) => r.path === RULES_PATH).length;
  const calls = () => requests.filter((r) => r.path !== RULES_PATH);
  return { list, requests, rulesReads, calls };
}

async function caught(p: Promise<unknown>): Promise<unknown> {
  try {
    await p;
  } catch (e) {
    return e;
  }
  assert.fail('expected an error');
}

const filtersOf = (clauses: [string, string, unknown][]): CustomFilters => {
  const out: Record<string, Record<string, unknown>> = {};
  for (const [field, op, value] of clauses) (out[field] ??= {})[op] = value;
  return out as CustomFilters;
};
const sentFilters = (r: HttpRequest): [string, string][] =>
  Object.entries(r.query ?? {})
    .filter(([k]) => k.startsWith('filter['))
    .map(([k, v]) => [k, String(v)]);

for (const v of VECTORS.cases) {
  test(`vector: ${v.name}`, async () => {
    const c = client(() => VECTORS.rules);
    if (v.sent) {
      await c.list(filtersOf(v.filters));
      const [call] = c.calls();
      assert.deepEqual(sentFilters(call!), v.sent);
      // After the operation's own parameters, in the order given
      assert.deepEqual(Object.keys(call!.query ?? {}).slice(-v.sent.length), v.sent.map(([k]) => k));
    } else {
      const e = await caught(c.list(filtersOf(v.filters)));
      assert.ok(e instanceof ValidationError, String(e));
      const err = e as CaitlynError;
      assert.equal(err.status, 0);
      assert.equal(err.code, v.refused!.code);
      assert.equal(err.detail, v.refused!.detail);
      assert.equal(err.title, 'The request is not valid');
      assert.deepEqual(
        err.errors?.map((x) => ({ parameter: x.parameter, code: x.code, detail: x.detail })),
        v.refused!.errors,
      );
      assert.equal(c.calls().length, 0, 'nothing sent');
    }
  });
}

for (const v of VECTORS.unreadableRules) {
  test(`unreadable rules: ${v.name}`, async () => {
    assert.equal(parseFilterRules(v.rules), undefined);
    const c = client(() => v.rules);
    await c.list(filtersOf(v.filters));
    assert.deepEqual(sentFilters(c.calls()[0]!), v.sent);
    assert.equal(c.rulesReads(), 1);
  });
}

test("a pattern this runtime can't compile doesn't refuse: the value is sent", async () => {
  assert.equal(matchesFilterPattern('^[z-a]$', 'q'), true);
  const c = client(() => ({ fields: [{ key: 'metadata.a', custom: true, operators: [{ operator: 'eq', pattern: '^[z-a]$' }] }] }));
  await c.list({ 'metadata.a': { eq: 'q' } } as CustomFilters);
  assert.deepEqual(sentFilters(c.calls()[0]!), [['filter[metadata.a][eq]', 'q']]);
});

test('a null or undefined value leaves its clause out', () => {
  assert.deepEqual(filterClauses({ 'metadata.a': { eq: null as never, ne: undefined, in: 'x' } }), [{ field: 'metadata.a', operator: 'in', value: 'x' }]);
});

test('the types take a list holding a boolean, and an operator this SDK does not name', () => {
  // Compiles only when CustomFilterValue's list takes a boolean and CustomFilters takes any operator's name.
  const filters: CustomFilters = { 'metadata.a': { in: [true, 'x', 2], between: '1,2' } };
  assert.deepEqual(filterClauses(filters), [
    { field: 'metadata.a', operator: 'in', value: [true, 'x', 2] },
    { field: 'metadata.a', operator: 'between', value: '1,2' },
  ]);
});

test('a late first read does not overwrite rules a re-read kept meanwhile', async () => {
  const cache = new FilterRulesCache();
  const older: FilterRules = { fields: [] };
  let release!: (r: FilterRules) => void;
  const first = cache.get('/r', () => new Promise<FilterRules>((resolve) => (release = resolve)));
  assert.equal(await cache.refresh('/r', async () => VECTORS.rules), VECTORS.rules);
  release(older);
  assert.deepEqual(await first, { rules: older, cached: false }, 'the call that read them keeps its own rules');
  assert.deepEqual(await cache.get('/r', async () => undefined), { rules: VECTORS.rules, cached: true });
});

test('the vectors build their filters in the order they list them', () => {
  for (const v of VECTORS.cases) {
    const order = Object.entries(filtersOf(v.filters)).flatMap(([f, ops]) => Object.keys(ops).map((o) => `${f}|${o}`));
    assert.deepEqual(order, v.filters.map(([f, o]) => `${f}|${o}`), v.name);
  }
});

test('the rules are read with a GET to the rules path, signed in as the call is', async () => {
  const c = client(() => VECTORS.rules);
  await c.list({ 'metadata.pageType': { eq: 'guide' } });
  const read = c.requests.find((r) => r.path === RULES_PATH)!;
  assert.equal(read.method, 'GET');
  assert.equal(read.headers['Authorization'], 'Bearer cait-pat-test');
  assert.equal(read.body, undefined);
  assert.deepEqual(read.query, {});
});

test('a call without custom filters reads no rules', async () => {
  const c = client(() => VECTORS.rules);
  await c.list({});
  assert.equal(c.rulesReads(), 0);
  assert.equal(c.calls().length, 1);
});

test('a number that is not finite is refused before the rules are read', async () => {
  const c = client(() => VECTORS.rules);
  const e = (await caught(c.list({ 'metadata.pages': { gt: Number.NaN } }))) as CaitlynError;
  assert.ok(e instanceof ValidationError);
  assert.equal(e.code, 'INVALID_FILTER_VALUE');
  assert.equal(e.detail, '`metadata.pages[gt]` is not a finite number.');
  assert.equal(c.rulesReads(), 0);
});

for (const [name, value, detail] of [
  ['a plain object', { a: 1 }, 'is an object; a value is a string, a number, a boolean or a list of them'],
  ['a Map', new Map([['a', 1]]), 'is a Map; a value is a string, a number, a boolean or a list of them'],
  ['a list holding an object', ['guide', { a: 1 }], 'is an object; a value is a string, a number, a boolean or a list of them'],
  ['a Date that is not valid', new Date(Number.NaN), 'is not a valid date'],
] as const) {
  test(`${name} is refused before the rules are read, not sent as its String()`, async () => {
    const c = client(() => VECTORS.rules);
    const e = (await caught(c.list({ 'metadata.title': { eq: value as never } }))) as CaitlynError;
    assert.ok(e instanceof ValidationError);
    assert.equal(e.code, 'INVALID_FILTER_VALUE');
    assert.equal(e.detail, `\`metadata.title[eq]\` ${detail}.`);
    assert.equal(c.rulesReads(), 0);
    assert.equal(c.calls().length, 0);
  });
}

test('a Date is sent as its ISO 8601 text, as Go sends a time.Time', async () => {
  const c = client(() => VECTORS.rules);
  await c.list({ 'metadata.title': { eq: new Date(Date.UTC(2026, 11, 22, 9, 30)) as never } });
  assert.deepEqual(sentFilters(c.calls()[0]!), [['filter[metadata.title][eq]', '2026-12-22T09:30:00.000Z']]);
});

/** Runs `body` with the rules cache's clock at `now.value`, which the body moves. */
async function onClock(body: (now: { value: number }) => Promise<void>): Promise<void> {
  const real = FilterRulesCache.clock;
  const now = { value: 0 };
  FilterRulesCache.clock = () => now.value;
  try {
    await body(now);
  } finally {
    FilterRulesCache.clock = real;
  }
}

test('the rules are kept for five minutes, then read again', () =>
  onClock(async (now) => {
    const c = client(() => VECTORS.rules);
    await c.list({ 'metadata.pageType': { eq: 'guide' } });
    now.value += 5 * 60 * 1000 - 1;
    await c.list({ 'metadata.pageType': { eq: 'guide' } });
    assert.equal(c.rulesReads(), 1, 'within five minutes: from the cache');
    now.value += 1;
    await c.list({ 'metadata.pageType': { eq: 'guide' } });
    assert.equal(c.rulesReads(), 2, 'after five minutes: read again');
  }));

test('keeping rules drops expired entries of other paths, and leaves fresh ones and a read in flight', () =>
  onClock(async (now) => {
    const cache = new FilterRulesCache();
    const rules: FilterRules = { fields: [] };
    await cache.get('/old', async () => rules);
    now.value += 200_000;
    await cache.get('/fresh', async () => rules);
    let release!: (r: FilterRules) => void;
    const flying = cache.get('/flying', () => new Promise<FilterRules>((r) => (release = r)));
    now.value += 100_000; // /old is five minutes old; /fresh is not
    await cache.get('/new', async () => rules);
    const inner = cache as unknown as { kept: Map<string, unknown>; reading: Map<string, unknown> };
    assert.deepEqual([...inner.kept.keys()].sort(), ['/fresh', '/new']);
    assert.deepEqual([...inner.reading.keys()], ['/flying']);
    release(rules);
    await flying;
    assert.deepEqual([...inner.kept.keys()].sort(), ['/flying', '/fresh', '/new']);
  }));

test('the five minutes are on a monotonic clock: moving the system time changes nothing', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_800_000_000_000 });
  const c = client(() => VECTORS.rules);
  await c.list({ 'metadata.pageType': { eq: 'guide' } });
  t.mock.timers.tick(60 * 60 * 1000); // the system clock jumps an hour ahead
  await c.list({ 'metadata.pageType': { eq: 'guide' } });
  assert.equal(c.rulesReads(), 1, 'kept: no time passed on the monotonic clock');
});

test('a pattern matches per code point', () => {
  assert.equal(matchesFilterPattern('^.$', '\u{1F600}'), true);
  assert.equal(matchesFilterPattern('^[\u{1F600}]$', '\u{1F600}'), true);
});

test('a refusal on cached rules reads them again once, and the new rules replace the cached ones', async () => {
  let rules: FilterRules = { fields: VECTORS.rules.fields.filter((f) => f.key !== 'metadata.title') };
  const c = client(() => rules);
  await c.list({ 'metadata.pageType': { eq: 'guide' } });
  assert.equal(c.rulesReads(), 1);
  rules = VECTORS.rules; // a field added since the first read
  await c.list({ 'metadata.title': { eq: 'Getting started' } });
  assert.equal(c.rulesReads(), 2, 'read again before refusing');
  assert.deepEqual(sentFilters(c.calls().at(-1)!), [['filter[metadata.title][eq]', 'Getting started']]);
  await c.list({ 'metadata.title': { eq: 'Getting started' } });
  assert.equal(c.rulesReads(), 2, 'the new rules are kept');
  const e = (await caught(c.list({ 'metadata.nope': { eq: 'x' } }))) as CaitlynError;
  assert.equal(c.rulesReads(), 3, 'read again once, still refused');
  assert.equal(e.code, 'UNKNOWN_FILTER');
  assert.deepEqual(e.errors?.map((x) => x.parameter), ['filter[metadata.nope][eq]']);
});

test('a refusal on rules this call read is not read again', async () => {
  const c = client(() => VECTORS.rules);
  await caught(c.list({ 'metadata.nope': { eq: 'x' } }));
  assert.equal(c.rulesReads(), 1);
});

for (const status of [403, 404, 500]) {
  test(`rules that can't be read (${status}): the call is sent unchecked, and the failure is not kept`, async () => {
    const c = client(() => VECTORS.rules, { rulesStatus: () => status });
    await c.list({ 'metadata.nope': { eq: 'x' } });
    assert.deepEqual(sentFilters(c.calls()[0]!), [['filter[metadata.nope][eq]', 'x']]);
    await c.list({ 'metadata.nope': { eq: 'x' } });
    assert.equal(c.rulesReads(), 2, 'read again on the next call');
  });
}

test('a rules body that is not the object expected: the call is sent unchecked', async () => {
  const c = client(() => ({ rules: [] }));
  await c.list({ 'metadata.nope': { eq: 'x' } });
  assert.equal(c.calls().length, 1);
});

test('when the re-read fails, the call is sent unchecked', async () => {
  let status = 200;
  const c = client(() => VECTORS.rules, { rulesStatus: () => status });
  await c.list({ 'metadata.pageType': { eq: 'guide' } });
  status = 503;
  await c.list({ 'metadata.nope': { eq: 'x' } });
  assert.equal(c.rulesReads(), 2);
  assert.deepEqual(sentFilters(c.calls().at(-1)!), [['filter[metadata.nope][eq]', 'x']]);
});

test('concurrent calls share one rules read', async () => {
  const cache = new FilterRulesCache();
  let reads = 0;
  let release!: (r: FilterRules) => void;
  const read = () => {
    reads++;
    return new Promise<FilterRules>((resolve) => (release = resolve));
  };
  const a = cache.get('/r', read);
  const b = cache.get('/r', read);
  release(VECTORS.rules);
  assert.deepEqual(await Promise.all([a, b]), [
    { rules: VECTORS.rules, cached: false },
    { rules: VECTORS.rules, cached: false },
  ]);
  assert.equal(reads, 1);
  assert.deepEqual(await cache.get('/r', read), { rules: VECTORS.rules, cached: true });
  assert.equal(reads, 1);
});

test('the re-read bypasses the cache and a read in flight', async () => {
  const cache = new FilterRulesCache();
  let reads = 0;
  const read = async () => (reads++, VECTORS.rules);
  await cache.get('/r', read);
  await cache.refresh('/r', read);
  assert.equal(reads, 2);
  assert.equal((await cache.get('/r', read))?.cached, true);
  assert.equal(reads, 2);
});

test('concurrent calls through a client share one rules read', async () => {
  const c = client(() => VECTORS.rules);
  await Promise.all([c.list({ 'metadata.pageType': { eq: 'guide' } }), c.list({ 'metadata.pageType': { eq: 'reference' } })]);
  assert.equal(c.rulesReads(), 1);
  assert.equal(c.calls().length, 2);
});

test('trimming removes exactly what String.prototype.trim removes', () => {
  for (let cp = 0; cp <= 0xffff; cp++) {
    if (cp >= 0xd800 && cp <= 0xdfff) continue;
    const c = String.fromCodePoint(cp);
    assert.equal(trimFilterText(`${c}x${c}`), `${c}x${c}`.trim(), `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`);
  }
  assert.equal(trimFilterText('﻿guide'), 'guide');
  assert.equal(trimFilterText('\u0085guide'), '\u0085guide');
});

test("letter case: 'ΟΔΟΣ' lowercases to the choice 'οδος'", () => {
  assert.equal(lowerFilterText('ΟΔΟΣ'), 'οδος');
});

