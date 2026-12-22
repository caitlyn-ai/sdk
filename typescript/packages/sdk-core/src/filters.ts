// Custom filters (PROTOCOL.md 18): filters the server defines for each resource, such as a knowledge base's metadata
// fields, sent as `filter[<field>][<operator>]=<value>` and checked before sending against the rules the server
// renders (its `custom.rules` read). The check applies the rules data only: it encodes none of the server's own
// rules, and when the rules can't be read the call is sent unchecked and the server decides.

/** An operator a filter takes, as it is written inside the second brackets. */
export type FilterOperator = 'eq' | 'ne' | 'in' | 'lt' | 'lte' | 'gt' | 'gte' | 'startsWith' | 'exists';

/** A custom filter's value: text, a number, a boolean, or a list of them for `in` (sent comma-joined). */
export type CustomFilterValue = string | number | boolean | readonly (string | number | boolean)[];

/**
 * Custom filters, keyed by the full field name (`metadata.pageType`), then by operator. They are sent, and checked,
 * in the order given. An operator this SDK doesn't name yet is written as the server spells it.
 *
 * @example
 * { 'metadata.pageType': { eq: 'guide' }, 'metadata.sinceVersion': { lte: '5.120' } }
 */
export type CustomFilters = Record<string, Partial<Record<FilterOperator | (string & {}), CustomFilterValue>>>;

/** One clause of a call's custom filters. */
export interface FilterClause {
  field: string;
  operator: string;
  value: unknown;
}

/** One operator rule of a field, as the rules read renders it. */
export interface FilterOperatorRule {
  operator: string;
  allowedValues?: string[];
  pattern?: string;
  separator?: string;
  exact?: boolean;
}

/** One field of the rules read. */
export interface FilterFieldRule {
  key: string;
  custom?: boolean;
  valueFormat?: string;
  operators: FilterOperatorRule[];
}

/** The rules read's body. */
export interface FilterRules {
  fields: FilterFieldRule[];
}

/** One field error of a refusal, as the server's 400 carries it. */
export interface FilterProblem {
  parameter: string;
  code: 'UNKNOWN_FILTER' | 'INVALID_FILTER_VALUE';
  detail: string;
}

// Exactly what JavaScript's String.prototype.trim removes (PROTOCOL.md 18), written out so every SDK uses one set.
const TRIMMED = new Set([
  0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x20, 0xa0, 0x1680, 0x2000, 0x2001, 0x2002, 0x2003, 0x2004, 0x2005, 0x2006, 0x2007, 0x2008, 0x2009, 0x200a, 0x2028,
  0x2029, 0x202f, 0x205f, 0x3000, 0xfeff,
]);

/** `s` without the characters PROTOCOL.md 18 trims at either end. */
export function trimFilterText(s: string): string {
  const chars = [...s];
  let i = 0;
  let j = chars.length;
  while (i < j && TRIMMED.has(chars[i]!.codePointAt(0)!)) i++;
  while (j > i && TRIMMED.has(chars[j - 1]!.codePointAt(0)!)) j--;
  return chars.slice(i, j).join('');
}

/** `s` lowercased for comparing letter case (PROTOCOL.md 18): Unicode's default full lowercase mapping. */
export function lowerFilterText(s: string): string {
  return s.toLowerCase();
}

/** A finite number as the shortest decimal that reads back as the same number, never with an exponent. */
function numberText(n: number): string {
  if (Object.is(n, -0)) return '0';
  const s = String(n);
  const e = s.indexOf('e');
  if (e < 0) return s;
  const mantissa = s.slice(0, e);
  const exponent = Number(s.slice(e + 1));
  const negative = mantissa.startsWith('-');
  const unsigned = negative ? mantissa.slice(1) : mantissa;
  const dot = unsigned.indexOf('.');
  const digits = unsigned.replace('.', '');
  const point = (dot < 0 ? unsigned.length : dot) + exponent;
  const text =
    point <= 0 ? `0.${'0'.repeat(-point)}${digits}` : point >= digits.length ? digits + '0'.repeat(point - digits.length) : `${digits.slice(0, point)}.${digits.slice(point)}`;
  return (negative ? '-' : '') + text;
}

/** The items of a list value, a list inside it flattened, null and undefined left out. */
const listItems = (value: readonly unknown[]): unknown[] => (value.flat(Infinity) as unknown[]).filter((x) => x != null);

/**
 * A value as it is sent: text as it is, `true`/`false`, a number in decimal, a list comma-joined (a list inside it
 * flattened, a null item left out).
 */
export function filterValueText(value: unknown): string {
  if (Array.isArray(value)) return listItems(value).map(filterValueText).join(',');
  // A Date is its ISO 8601 text, as Go sends a time.Time through its MarshalText.
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'number') return numberText(value);
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  return String(value);
}

/** The query parameter a clause is sent as. */
export const filterParameter = (c: { field: string; operator: string }): string => `filter[${c.field}][${c.operator}]`;

/** The clauses of `filters`, in the order given. */
export function filterClauses(filters: CustomFilters): FilterClause[] {
  const out: FilterClause[] = [];
  for (const [field, ops] of Object.entries(filters)) {
    if (ops == null || typeof ops !== 'object') continue;
    for (const [operator, value] of Object.entries(ops)) if (value !== undefined && value !== null) out.push({ field, operator, value });
  }
  return out;
}

const isNumberLike = (v: unknown): boolean => typeof v === 'number' || (Array.isArray(v) && listItems(v).some((x) => typeof x === 'number'));
const notFinite = (v: unknown): boolean =>
  (typeof v === 'number' && !Number.isFinite(v)) || (Array.isArray(v) && listItems(v).some((x) => typeof x === 'number' && !Number.isFinite(x)));

/**
 * Why a value can't be sent, or undefined: an object that is not a list or a Date (a plain object or a Map would be
 * sent as "[object Object]"), a function or a symbol, a Date that is not valid, or a number that is not finite.
 */
function valueProblem(value: unknown): string | undefined {
  for (const x of Array.isArray(value) ? listItems(value) : [value]) {
    if (x instanceof Date) {
      if (Number.isNaN(x.getTime())) return 'is not a valid date';
    } else if (typeof x === 'object' || typeof x === 'function' || typeof x === 'symbol') {
      const tag = typeof x === 'object' ? Object.prototype.toString.call(x).slice(8, -1) : typeof x;
      return `is ${tag === 'Object' ? 'an object' : `a ${tag}`}; a value is a string, a number, a boolean or a list of them`;
    }
  }
  return notFinite(value) ? 'is not a finite number' : undefined;
}

/** Values that can't be sent, refused before the rules are read (PROTOCOL.md 18), as Go and Python refuse them. */
export function filterValueProblems(clauses: readonly FilterClause[]): FilterProblem[] {
  const out: FilterProblem[] = [];
  for (const c of clauses) {
    const why = valueProblem(c.value);
    if (why) out.push({ parameter: filterParameter(c), code: 'INVALID_FILTER_VALUE', detail: `\`${c.field}[${c.operator}]\` ${why}.` });
  }
  return out;
}

const ticked = (xs: readonly string[]): string => xs.map((x) => `\`${x}\``).join(', ');
const nonAsciiLetter = (s: string): boolean => [...s].some((c) => c.codePointAt(0)! > 0x7f && /\p{L}/u.test(c));

/**
 * Whether `part` matches the whole of `pattern`, per code point (the `u` flag), as the other SDKs and the server match;
 * a pattern this runtime can't read counts as a match.
 */
export function matchesFilterPattern(pattern: string, part: string): boolean {
  let re: RegExp;
  try {
    re = new RegExp(`^(?:${pattern})$`, 'u');
  } catch {
    return true;
  }
  return re.test(part);
}

/** Each clause checked against the rules (PROTOCOL.md 18), one problem at most per clause, in clause order. */
export function filterProblems(rules: FilterRules, clauses: readonly FilterClause[]): FilterProblem[] {
  const problems: FilterProblem[] = [];
  for (const c of clauses) {
    const parameter = filterParameter(c);
    const named = `${c.field}[${c.operator}]`;
    const invalid = (detail: string) => problems.push({ parameter, code: 'INVALID_FILTER_VALUE', detail });
    const field = rules.fields.find((f) => f.key === c.field && f.custom === true);
    if (!field) {
      problems.push({ parameter, code: 'UNKNOWN_FILTER', detail: `\`${c.field}\` is not a custom filter this operation accepts.` });
      continue;
    }
    const rule = field.operators.find((o) => o.operator === c.operator);
    if (!rule) {
      problems.push({ parameter, code: 'UNKNOWN_FILTER', detail: `\`${c.field}\` does not take the \`${c.operator}\` operator; it takes ${ticked(field.operators.map((o) => o.operator))}.` });
      continue;
    }
    if (field.valueFormat === 'version' && isNumberLike(c.value)) {
      invalid(`\`${c.field}\` is a version: write it as text, for example "5.120", because a number loses its trailing zeros.`);
      continue;
    }
    const exact = rule.exact === true;
    const text = exact ? filterValueText(c.value) : trimFilterText(filterValueText(c.value));
    const parts =
      rule.separator !== undefined
        ? text
            .split(rule.separator)
            .map((p) => (exact ? p : trimFilterText(p)))
            .filter((p) => trimFilterText(p) !== '')
        : [text];
    if (rule.separator !== undefined && parts.length === 0) {
      invalid(`\`${named}\` needs at least one value.`);
      continue;
    }
    for (const part of parts) {
      const allowed = rule.allowedValues;
      let ok: boolean;
      if (allowed || rule.pattern !== undefined) {
        ok = false;
        if (allowed) {
          ok = exact ? allowed.includes(part) : allowed.some((a) => lowerFilterText(a) === lowerFilterText(part));
          // Lowercasing outside ASCII differs between languages: there the server decides.
          if (!ok && !exact && (nonAsciiLetter(part) || allowed.some(nonAsciiLetter))) ok = true;
        }
        if (!ok && rule.pattern !== undefined) ok = matchesFilterPattern(rule.pattern, part);
      } else {
        ok = part !== '';
      }
      if (!ok) {
        invalid(
          allowed
            ? `\`${named}\` takes one of ${ticked(allowed)}; it is \`${part}\`.`
            : rule.pattern !== undefined
              ? `\`${named}\` must match \`${rule.pattern}\`; it is \`${part}\`.`
              : `\`${named}\` needs a value.`,
        );
        break;
      }
    }
  }
  return problems;
}

/** A refusal's code and detail, from its problems (PROTOCOL.md 18). */
export function filterRefusal(problems: readonly FilterProblem[]): { code: string; detail: string } {
  const codes = new Set(problems.map((p) => p.code));
  const code = codes.size === 1 ? problems[0]!.code : 'VALIDATION_FAILED';
  const detail = problems.length === 1 ? problems[0]!.detail : `${problems.length} filters are not valid. ${problems.map((p) => p.detail).join(' ')}`;
  return { code, detail };
}

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
// A member the check reads is absent, null, or of its type.
const typed = (v: unknown, type: 'string' | 'boolean'): boolean => v == null || typeof v === type;

/**
 * The rules read's body, or undefined when it is not the object expected. Unknown members are ignored; a member the
 * check reads that has the wrong type (an allowed value that is not text), a field without its operators (missing or
 * null; the model requires them), or an empty pattern or separator (the model's length is at least 1) makes the body
 * not the rules, so the whole check is skipped, as in the other SDKs. An empty operators list is read: that field
 * takes no operator.
 */
export function parseFilterRules(body: unknown): FilterRules | undefined {
  if (!isObject(body) || !Array.isArray(body.fields)) return undefined;
  const fields: FilterFieldRule[] = [];
  for (const r of body.fields as unknown[]) {
    if (!isObject(r) || typeof r.key !== 'string' || !typed(r.custom, 'boolean') || !typed(r.valueFormat, 'string')) return undefined;
    if (!Array.isArray(r.operators)) return undefined;
    const operators: FilterOperatorRule[] = [];
    for (const op of r.operators as unknown[]) {
      if (!isObject(op) || typeof op.operator !== 'string' || !typed(op.pattern, 'string') || !typed(op.separator, 'string') || !typed(op.exact, 'boolean')) return undefined;
      if (op.pattern === '' || op.separator === '') return undefined;
      const allowed = op.allowedValues;
      if (allowed != null && !(Array.isArray(allowed) && allowed.every((x) => typeof x === 'string'))) return undefined;
      operators.push({
        operator: op.operator,
        ...(allowed != null ? { allowedValues: allowed as string[] } : {}),
        ...(typeof op.pattern === 'string' ? { pattern: op.pattern } : {}),
        ...(typeof op.separator === 'string' ? { separator: op.separator } : {}),
        ...(op.exact === true ? { exact: true } : {}),
      });
    }
    fields.push({ key: r.key, ...(r.custom === true ? { custom: true } : {}), ...(typeof r.valueFormat === 'string' ? { valueFormat: r.valueFormat } : {}), operators });
  }
  return { fields };
}

/** How long a rules read is kept: 5 minutes. */
export const FILTER_RULES_TTL_MS = 5 * 60 * 1000;

/**
 * A client's rules, by rules path (PROTOCOL.md 18): kept for five minutes from when the read completed; concurrent
 * calls share one read in flight; a read that fails (undefined) is not kept.
 */
export class FilterRulesCache {
  /**
   * The clock the five minutes are measured on, in milliseconds: monotonic, so a change to the system time neither
   * keeps old rules nor drops fresh ones. Replace it only in tests.
   */
  static clock: () => number = () => performance.now();
  private readonly kept = new Map<string, { rules: FilterRules; at: number }>();
  private readonly reading = new Map<string, Promise<FilterRules | undefined>>();

  /** The rules for `path`, and whether they came from the cache; undefined when they can't be read. */
  async get(path: string, read: () => Promise<FilterRules | undefined>): Promise<{ rules: FilterRules; cached: boolean } | undefined> {
    const hit = this.kept.get(path);
    if (hit && FilterRulesCache.clock() - hit.at < FILTER_RULES_TTL_MS) return { rules: hit.rules, cached: true };
    let pending = this.reading.get(path);
    if (!pending) {
      const mine: Promise<FilterRules | undefined> = FilterRulesCache.attempt(read).then((rules) => {
        // Only this read's own entry: a refresh may have replaced it meanwhile, with newer rules.
        if (this.reading.get(path) === mine) {
          this.reading.delete(path);
          if (rules) this.keep(path, rules);
        }
        return rules;
      });
      pending = mine;
      this.reading.set(path, mine);
    }
    const rules = await pending;
    return rules ? { rules, cached: false } : undefined;
  }

  /**
   * Reads the rules for `path` again, past the cache and any read in flight, and keeps them when the read succeeds; a
   * read still in flight then no longer owns the entry (calls waiting on it keep its result).
   */
  async refresh(path: string, read: () => Promise<FilterRules | undefined>): Promise<FilterRules | undefined> {
    const rules = await FilterRulesCache.attempt(read);
    if (rules) {
      this.keep(path, rules);
      this.reading.delete(path);
    }
    return rules;
  }

  /**
   * Keeps `rules` for `path`, first dropping every entry that has expired, so a client that reads the rules of many
   * paths doesn't keep them all. Reads in flight are kept apart, so this never touches one.
   */
  private keep(path: string, rules: FilterRules): void {
    const now = FilterRulesCache.clock();
    for (const [p, e] of this.kept) if (now - e.at >= FILTER_RULES_TTL_MS) this.kept.delete(p);
    this.kept.set(path, { rules, at: now });
  }

  private static async attempt(read: () => Promise<FilterRules | undefined>): Promise<FilterRules | undefined> {
    try {
      return await read();
    } catch {
      return undefined;
    }
  }
}
