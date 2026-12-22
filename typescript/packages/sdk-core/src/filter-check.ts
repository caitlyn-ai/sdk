// The custom-filter check's middleware (PROTOCOL.md 18), loaded by getCaitlynSdkPlugin only for a model that has custom
// filters. A call's custom filters are taken from its input before serialisation, checked against the rules its
// operation's rules read renders (kept per client for five minutes), then added to the query in the order given.
import { HttpRequest, HttpResponse } from '@smithy/core/transport';
import type { BuildMiddleware, DeserializeMiddleware, InitializeMiddleware } from '@smithy/types';
import {
  FilterRulesCache,
  filterClauses,
  filterParameter,
  filterProblems,
  filterRefusal,
  filterValueProblems,
  filterValueText,
  parseFilterRules,
  type CustomFilters,
  type FilterClause,
  type FilterProblem,
  type FilterRules,
} from './filters.js';

export interface FilterMiddleware {
  filtersIn: InitializeMiddleware<any, any>;
  filterCheck: BuildMiddleware<any, any>;
  rulesBody: DeserializeMiddleware<any, any>;
}

// The clauses and rules path of a call, from its input; the body of a rules read in flight on a call.
const CALL = Symbol('caitlynCustomFilters');
const RULES_READ = Symbol('caitlynFilterRulesRead');
type FilterCall = { clauses: FilterClause[]; rulesPath?: string };
type RulesRead = { body?: Uint8Array };
type Slots = Record<symbol, FilterCall | RulesRead | undefined>;

/**
 * One client's custom-filter middleware.
 *
 * @param entries `Operation|member|/v3/things/{thingId}/filter-rules|thingId`: the input member that carries the
 *   custom filters, the rules read's URI, and the labels it takes from the call
 * @param refuse the operation's 400 error, status 0, for these problems
 * @param io the protocol's path-label encoding and body reader, passed in so this module, loaded on its own, shares no
 *   code with the client's bundle
 */
export function createFilterMiddleware(
  entries: readonly string[],
  refuse: (problems: FilterProblem[], refusal: { code: string; detail: string }) => Error,
  io: { encodeLabel: (s: string) => string; collectBody: (body: unknown) => Promise<Uint8Array> },
): FilterMiddleware {
  const { encodeLabel, collectBody } = io;
  const ops = new Map(
    entries.map((e) => {
      const [op, member, uri, labels] = e.split('|') as [string, string, string, string | undefined];
      return [op, { member, uri, labels: labels ? labels.split(',') : [] }] as const;
    }),
  );
  const cache = new FilterRulesCache();
  const refuseAll = (problems: FilterProblem[]) => refuse(problems, filterRefusal(problems));

  const filtersIn: InitializeMiddleware<any, any> = (next, context) => async (args) => {
    const spec = ops.get(context.commandName?.replace(/Command$/, '') ?? '');
    const input = args.input as Record<string, unknown> | undefined;
    const filters = spec && input ? input[spec.member] : undefined;
    if (!spec || !input || filters == null || typeof filters !== 'object') return next(args);
    let rulesPath: string | undefined = spec.uri;
    for (const label of spec.labels) {
      const v = input[label];
      rulesPath = typeof v === 'string' && v !== '' && rulesPath ? rulesPath.replace(`{${label}}`, encodeLabel(v)) : undefined;
    }
    (context as Slots)[CALL] = { clauses: filterClauses(filters as CustomFilters), ...(rulesPath ? { rulesPath } : {}) };
    // The protocol serialises the rest; the filters join the query after the check.
    return next({ ...args, input: { ...input, [spec.member]: undefined } });
  };

  const filterCheck: BuildMiddleware<any, any> = (next, context) => async (args) => {
    const call = (context as Slots)[CALL] as FilterCall | undefined;
    if (!call || !call.clauses.length || !HttpRequest.isInstance(args.request)) return next(args);
    const request = args.request;
    const unsendable = filterValueProblems(call.clauses);
    if (unsendable.length) throw refuseAll(unsendable);
    if (call.rulesPath) {
      const endpoint = (context as { endpointV2?: { url?: URL; headers?: Record<string, string[]> } }).endpointV2;
      const base = endpoint?.url?.pathname && endpoint.url.pathname !== '/' ? endpoint.url.pathname : '';
      const rulesPath = call.rulesPath;
      // The rules read goes through the rest of this call's stack (sign-in, retries, telemetry); rulesBody takes its
      // body before the operation's own deserialiser sees the response.
      const read = async (): Promise<FilterRules | undefined> => {
        const query: Record<string, string> = {};
        for (const [k, v] of endpoint?.url?.searchParams.entries() ?? []) query[k] = v;
        const headers: Record<string, string> = { accept: 'application/json' };
        for (const name in endpoint?.headers ?? {}) headers[name] = endpoint!.headers![name]!.join(', ');
        const rulesRequest = new HttpRequest({ ...request, method: 'GET', path: base + rulesPath, query, headers, body: undefined });
        const slot: RulesRead = {};
        (context as Slots)[RULES_READ] = slot;
        try {
          await next({ ...args, request: rulesRequest });
        } catch {
          return undefined; // can't be read (a 403, a 404, any failure): the call is sent unchecked
        } finally {
          (context as Slots)[RULES_READ] = undefined;
        }
        if (!slot.body) return undefined;
        try {
          return parseFilterRules(JSON.parse(new TextDecoder().decode(slot.body)));
        } catch {
          return undefined;
        }
      };
      const got = await cache.get(rulesPath, read);
      if (got) {
        let problems = filterProblems(got.rules, call.clauses);
        if (problems.length && got.cached) {
          // Rules from the cache may be older than a field added since: read them again once before refusing.
          const fresh = await cache.refresh(rulesPath, read);
          problems = fresh ? filterProblems(fresh, call.clauses) : [];
        }
        if (problems.length) throw refuseAll(problems);
      }
    }
    const query = (request.query ?? {}) as Record<string, string | string[]>;
    for (const c of call.clauses) {
      const name = filterParameter(c);
      delete query[name];
      query[name] = filterValueText(c.value);
    }
    request.query = query;
    return next(args);
  };

  // Closest to the HTTP handler: a rules read's 2xx body is kept for the check, and the operation's deserialiser gets an
  // empty body (an error status passes as it is, so it raises, and is retried, as any call's would be).
  const rulesBody: DeserializeMiddleware<any, any> = (next, context) => async (args) => {
    const slot = (context as Slots)[RULES_READ] as RulesRead | undefined;
    const out = await next(args);
    if (slot && HttpResponse.isInstance(out.response) && out.response.statusCode >= 200 && out.response.statusCode < 300) {
      slot.body = await collectBody(out.response.body);
      out.response.body = new Uint8Array();
    }
    return out;
  };

  return { filtersIn, filterCheck, rulesBody };
}
