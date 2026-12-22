// The API reference, generated from the model: one page per public operation, one per type the operations use,
// and one per error code (the `type` URI every error body carries, https://build.caitlyn.ai/errors/{code}).
// Each page is Markdown with its knowledge-base metadata; scripts/docs-build.mjs turns them into the site and
// the Markdown copies. Operation pages show the call in each SDK, the request and response members, the events of
// a stream, the permission checked, the errors, and every @examples entry as a runnable program per language
// (scripts/docs-snippets.mjs, compiled in CI) with the HTTP exchange.
import fs from 'node:fs';
import path from 'node:path';
import { C, T, allErrors, binding, operationErrors, callOption, eventsUnion, kebab, local, names, namespacePath, nextRelease, notYetNote, notYetWords, operations, retrySafe, root, unreleasedOperations } from './docs-model.mjs';
import { namespaceTree, operationTitle, walkTree } from './docs-api.mjs';
import { LANGUAGES, goChain, snippets } from './docs-snippets.mjs';
import { optionalPrimary } from './primary-members.mjs';
import { BETA_TITLE, INSTALL_BETA, REMOVED_TITLE, betaLabel, betaWords, channelSpan, channelSwitch, removedWords } from './docs-releases.mjs';
import { placement } from './docs-scopes.mjs';
import { OPTIONS, sinceVersion } from './docs-metadata.mjs';
import { ERROR_CODES, ROUTING_CODES } from '../docs/error-codes.mjs';



/** Each stability level the model has: the badge's word and what it means (the Stability row shows both) */
export const STABILITY = {
  ga: { badge: 'GA', text: 'Generally available' },
  preview: { badge: 'Preview', text: 'Public, and may still change before it is generally available' },
  experimental: { badge: 'Experimental', text: 'In the SDK betas only, and may change or go before it is a preview' },
  internal: { badge: 'Internal', text: 'For Caitlyn itself; not in the public SDKs' },
};
/** A stability level as its badge (src/styles/components.css .caitlyn-stability) */
export const stabilityBadge = (level) => `<span class="caitlyn-stability" data-stability="${level}">${STABILITY[level].badge}</span>`;

const plural = (n) => (n.endsWith('y') ? `${n.slice(0, -1)}ies` : n.endsWith('s') ? `${n}es` : `${n}s`);
/** A plural noun's singular: policies -> policy, statuses -> status, aliases -> alias, knowledge-bases ->
 * knowledge-base (only -sses, -xes, -zes, -ches, -shes and -uses drop -es; every other -es word, bases or
 * entries, is a plain -s) */
export const singular = (n) => (/ies$/.test(n) ? `${n.slice(0, -3)}y` : /(ss|x|z|ch|sh|us|ias)es$/.test(n) ? n.slice(0, -2) : n.replace(/s$/, ''));
const oneLine = (s) => s.replace(/\s*\n\s*/g, ' ').trim();
const cell = (s) => oneLine(s ?? '').replace(/\|/g, '\\|');
const firstSentence = (s) => (/^(.+?\.)(\s|$)/s.exec(oneLine(s))?.[1] ?? oneLine(s));
/** A heading's id as the site gives it (github-slugger, as Astro's rehypeHeadingIds): lower case, without punctuation,
 * spaces as hyphens. scripts/docs-build.mjs checks each example link against its heading's id in the built page. */
export const headingId = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, '').replace(/ /g, '-');

/** A shape's members, with its mixins' members first (the JSON AST does not copy them into the shape). */
/** A namespace path and its trailing dot, or nothing for a method on the client itself. */
const dotted = (p) => (p ? `${p}.` : '');

export function members(ast, id) {
  const s = ast.shapes[id];
  if (!s) return {};
  const out = {};
  for (const { target } of s.mixins ?? []) Object.assign(out, members(ast, target));
  for (const [k, m] of Object.entries(s.members ?? {})) out[k] = out[k] ? { ...out[k], ...m, traits: { ...out[k].traits, ...m.traits } } : m;
  // Each member says which structure it is shown in (a mixin's member is the structure's), for the release labels
  for (const k of Object.keys(out)) out[k] = { ...out[k], owner: local(id) };
  return out;
}

/** The named shapes that get a type page: structures, enums and unions an operation uses, apart from its own
 * input and output, errors, and mixins. */
function typeShapes(ast, ops) {
  const S = ast.shapes;
  const skip = new Set();
  for (const op of ops) {
    skip.add(op.shape.input.target);
    skip.add(op.shape.output.target);
  }
  const found = new Set();
  const walk = (id) => {
    const s = S[id];
    if (!s || found.has(id) || !id.startsWith('ai.caitlyn.v3#')) return;
    if (s.traits?.[T('error')]) return;
    if (['structure', 'union', 'enum', 'intEnum'].includes(s.type) && !skip.has(id) && !s.traits?.[T('mixin')]) found.add(id);
    if (s.type === 'list') return walk(s.member.target);
    if (s.type === 'map') return walk(s.value.target);
    for (const m of Object.values(members(ast, id))) walk(m.target);
  };
  for (const op of ops) {
    for (const m of Object.values(members(ast, op.shape.input.target))) walk(m.target);
    for (const m of Object.values(members(ast, op.shape.output.target))) walk(m.target);
    const ev = eventsUnion(ast, op);
    if (ev) walk(ev.id);
  }
  return [...found].sort((a, b) => local(a).localeCompare(local(b)));
}

export const typeSlug = (id) => `reference/types/${kebab(local(id))}`;

/**
 * Type pages one type per thing replaced, old name to the thing (or renamed type) that took its place. Each old page's
 * address redirects to the new one (scripts/docs-build.mjs), so links to the old pages keep working.
 */
export const RENAMED_TYPES = {
  AgentSummary: 'Agent',
  AgentVersionSummary: 'AgentVersion',
  ConversationSummary: 'Conversation',
  ConversationScope: 'ConversationSharing',
  DocumentVersionSummary: 'DocumentVersion',
  FolderSummary: 'Folder',
  HistorySummary: 'HistoryEntry',
  IngestionBatchItemSummary: 'IngestionBatchItem',
  IngestionBatchSummary: 'IngestionBatch',
  IngestionScope: 'IngestionBoundary',
  KnowledgeBaseSummary: 'KnowledgeBase',
  MetadataField: 'Field',
  MetadataFieldInstructions: 'FieldInstructions',
  MetadataFieldScope: 'FieldLevel',
  MetadataFieldType: 'FieldType',
};

/** How a member's type reads in a table: a link for named shapes, `list of …`, `map of …`, or the simple type. */
function typeText(ast, target, typePages) {
  const S = ast.shapes;
  const s = S[target];
  if (typePages.has(target)) return `[${local(target)}](/${typeSlug(target)}/)`;
  if (!s) return local(target).toLowerCase();
  if (s.type === 'list') return `list of ${typeText(ast, s.member.target, typePages)}`;
  if (s.type === 'map') return `map of string to ${typeText(ast, s.value.target, typePages)}`;
  if (s.type === 'timestamp') return 'timestamp (RFC 3339)';
  if (s.type === 'blob' && s.traits?.[T('streaming')]) return 'event stream';
  if (s.type === 'document') return 'JSON';
  return s.type;
}

/** Constraints the description does not already say: length and pattern. */
function constraints(ast, member) {
  const s = ast.shapes[member.target];
  const t = { ...s?.traits, ...member.traits };
  const out = [];
  const len = t[T('length')];
  if (len && (len.min !== undefined || len.max !== undefined)) {
    const unit = s?.type === 'list' ? 'items' : s?.type === 'map' ? 'entries' : 'characters';
    out.push(len.min !== undefined && len.max !== undefined ? `${len.min} to ${len.max} ${unit}.` : len.max !== undefined ? `At most ${len.max} ${unit}.` : `At least ${len.min} ${unit}.`);
  }
  if (t[T('pattern')]) out.push(`Pattern \`${t[T('pattern')]}\`.`);
  return out.join(' ');
}

function where(b) {
  if (b.in === 'path') return 'path';
  if (b.in === 'query') return `query \`${b.name}\``;
  if (b.in === 'header') return `header \`${b.name}\``;
  if (b.in === 'payload') return 'body';
  return 'body';
}

/** A Markdown table of members: name, type, where it is sent (when asked) and description. */
function memberTable(ast, mems, typePages, { showWhere = false, wireNames = false, stableOnly = false } = {}) {
  const rows = withRemoved(ast, mems)
    .filter(([, m]) => binding(m).in !== 'status')
    // The Markdown copy of a page with the Stable | Beta switch is the stable release's: no member only the betas have
    .filter(([name, m]) => !stableOnly || !memberChannel(ast, m, name).label)
    .map(([name, m]) => {
      const t = m.traits ?? {};
      const shown = wireNames ? (t[T('jsonName')] ?? name) : name;
      const req = t[T('required')] ? ' (required)' : '';
      const doc = [cell(t[T('documentation')]), constraints(m.removed ? ast.channels.stableModel : ast, m)].filter(Boolean).join(' ');
      // A member the latest stable release lacks has the Beta label; one it has in another form shows that form,
      // then the beta's (scripts/docs-releases.mjs)
      const ch = memberChannel(ast, m, name);
      const label = ch.label ? ` ${ch.label}` : m.removed ? ` (${removedWords(m.removed, { stable: ast.channels.stable }).toLowerCase()})` : '';
      const stableAst = ast.channels?.stableModel ?? ast;
      // The stable side links to the pages of the types only the stable release has, too (stableOnlyTypes)
      const stablePages = ast.channels?.typePages ?? typePages;
      const type = ch.changed
        ? `${typeText(stableAst, ch.changed.from.target, stablePages)}${ch.changed.from.required ? ' (required)' : ''} (beta ${ch.changed.beta}: ${typeText(ast, m.target, typePages)}${t[T('required')] ? ', required' : ''})`
        : m.removed ? typeText(stableAst, m.target, stablePages) : typeText(ast, m.target, typePages);
      const cols = [`\`${shown}\`${ch.changed ? '' : req}${label}`, type];
      if (showWhere) cols.push(where(binding(m)));
      cols.push(doc);
      return `| ${cols.join(' | ')} |`;
    });
  if (!rows.length) return '';
  const head = showWhere ? '| Member | Type | Sent in | Description |\n| --- | --- | --- | --- |' : '| Member | Type | Description |\n| --- | --- | --- |';
  return `${head}\n${rows.join('\n')}`;
}

/**
 * The site's form of a members table (the Markdown copy keeps the table). Rows are grouped under small headings by
 * where they are sent (path, query, headers, body) when `grouped`. Each row: the name, the wire name only when it
 * differs (a query's `filter[folder][eq]`), a Required label, then one muted line joining the type and its
 * constraints ("string · 1 to 128 characters · default 20"), the description with any sentence that only repeats that
 * line removed, and an enum's values as chips. A member with members of its own (a structure, or a list or map of one)
 * opens in place to show them, three levels deep at most and never round a cycle. Markdown inside HTML blocks (a
 * blank line either side), so links and code are written as in the table and the site's rewriting and checks apply.
 */
const GROUPS = [
  { in: 'path', label: 'Path parameters', icon: 'path' },
  { in: 'query', label: 'Query parameters', icon: 'query' },
  { in: 'header', label: 'Headers', icon: 'header' },
  { in: 'body', label: 'Body', icon: 'body' },
];
/** A small label over a group of rows, with its icon */
export const groupLabel = (icon, label) => `<p class="caitlyn-param-group"><span class="caitlyn-icon" data-icon="${icon}" aria-hidden="true"></span>${label}</p>`;

export function memberTree(ast, mems, typePages, { grouped = false, bodyLabel = 'Body', wireNames = false, depth = 0, seen = new Set(), extraMeta = null, idPrefix = null, hideBeta = false } = {}) {
  const rows = withRemoved(ast, mems).filter(([, m]) => binding(m).in !== 'status');
  if (!rows.length) return '';
  const where = (m) => { const b = binding(m).in; return b === 'payload' ? 'body' : b; };
  const sets = grouped ? GROUPS.map((g) => ({ ...g, label: g.in === 'body' ? bodyLabel : g.label, rows: rows.filter(([, m]) => where(m) === g.in) })).filter((g) => g.rows.length) : [{ rows }];
  const out = [];
  for (const set of sets) {
    if (set.label) out.push(groupLabel(set.icon, set.label), '');
    out.push(`<div class="caitlyn-params">`, '');
    // A row answers to #<idPrefix>-<name> (#request-idempotencyKey), and a row inside it to #<its id>.<name>
    // (#response-version.notes), which the page's beta line links to
    for (const [name, m] of set.rows) out.push(...memberRow(ast, name, m, typePages, { wireNames, depth, seen, extraMeta, hideBeta, id: idPrefix ? (depth === 0 ? `${idPrefix}-${name}` : `${idPrefix}.${name}`) : null }));
    out.push('</div>', '');
  }
  return out.join('\n');
}

/**
 * A member's release labels (ast.channels, scripts/docs-releases.mjs apiChannels): { label } with the Beta label when
 * the latest stable release lacks it, or { changed: { from, beta } } when that release has it in another form.
 */
/**
 * A structure's members with the ones main dropped since the latest stable release added back, each marked
 * `removed` (its arrival): the site describes the stable release, so they stay, behind the Stable | Beta switch.
 */
function withRemoved(ast, mems) {
  const rows = Object.entries(mems);
  const owner = rows[0]?.[1].owner;
  const gone = owner ? ast.channels?.removedMembers.get(owner) ?? [] : [];
  return [...rows, ...gone.filter((r) => r.member && !mems[r.name]).map((r) => [r.name, { ...r.member, owner, removed: r.arrival }])];
}

function memberChannel(ast, m, name) {
  const c = ast.channels;
  if (!c || !m.owner) return {};
  const key = `${m.owner}$${name}`;
  if (c.members.has(key)) return { label: betaLabel(c.members.get(key), { stable: c.stable }) };
  const ch = c.changed.get(key);
  // The stable side is read from the stable model: its type may not be in main's
  if (ch) return { changed: { from: ch.from, beta: ch.arrival.beta ?? `since ${c.stable}` } };
  return {};
}

function memberRow(ast, name, m, typePages, { wireNames, depth, seen, extraMeta, id = null, hideBeta = false }) {
  // A member main dropped: as the stable release has it (from its model), on the stable side; a note on the beta's
  if (m.removed) {
    const c = ast.channels;
    const beta = m.removed.beta ?? `since ${c.stable}`;
    const names = { stable: c.stable, beta };
    const { removed, ...member } = m;
    const was = memberRow(c.stableModel, name, member, c.typePages ?? typePages, { wireNames, depth, seen, extraMeta });
    const note = paramRow({ name: wireNames || depth ? (m.traits?.[T('jsonName')] ?? name) : name, meta: [channelSwitch(names), removedWords(removed, { stable: c.stable })], doc: '' });
    return ['<div data-channel-only="stable">', '', ...withSwitch(was, names), '</div>', '<div data-channel-only="beta">', '', ...note, '</div>', ''];
  }
  const S = ast.shapes;
  const t = m.traits ?? {};
  const b = binding(m);
  const shown = wireNames || depth ? (t[T('jsonName')] ?? name) : name;
  const wire = !depth && (b.in === 'query' || b.in === 'header') && b.name !== shown ? b.name : null;
  // The one muted line: type, then the constraints, each said once
  const shape = S[m.target];
  const all = { ...shape?.traits, ...t };
  const len = all[T('length')];
  const range = all[T('range')];
  const def = t[T('default')];
  const hasDefault = def !== undefined && def !== null && !(typeof def === 'object' && !Object.keys(def).length);
  const unit = shape?.type === 'list' ? 'items' : shape?.type === 'map' ? 'entries' : 'characters';
  const ch = memberChannel(ast, m, name);
  const typeLine = ch.changed
    ? `${channelSwitch({ stable: ast.channels.stable, beta: ch.changed.beta })} ${channelSpan('stable', `${typeText(ast.channels.stableModel ?? ast, ch.changed.from.target, ast.channels.typePages ?? typePages)}${ch.changed.from.required ? ' · required' : ''}`)}${channelSpan('beta', `${typeText(ast, m.target, typePages)}${t[T('required')] ? ' · required' : ''}`, `Beta ${ch.changed.beta}`)}`
    : typeText(ast, m.target, typePages);
  const meta = [typeLine, ...limitParts({ len, range, def: hasDefault ? def : undefined, pattern: all[T('pattern')], unit })];
  if (extraMeta) meta.push(...extraMeta(m));
  const doc = withoutRepeats(oneLine(t[T('documentation')] ?? ''), { len, range, def: hasDefault ? def : undefined });
  const inner = nestedTarget(ast, m.target);
  const children = inner && depth < 3 && !seen.has(inner) ? memberTree(ast, members(ast, inner), typePages, { depth: depth + 1, seen: new Set([...seen, inner]), idPrefix: id, hideBeta }) : '';
  // On a page with the Stable | Beta switch, a member or value only the betas have is hidden on Stable ([data-beta-addition])
  return paramRow({ name: shown, chip: wire ? { text: wire, title: 'Sent as', sr: 'sent as' } : null, required: !ch.changed && !!t[T('required')], meta, doc, values: enumValues(ast, m), children, label: ch.label, id, beta: hideBeta && !!ch.label, hideBeta });
}

/** A row's lines (paramRow) with the Stable | Beta switch at the start of its muted line. */
function withSwitch(lines, names) {
  const at = lines.findIndex((l) => l.startsWith('<span class="caitlyn-param-meta">'));
  if (at < 0) return lines;
  return lines.map((l, i) => (i === at ? l.replace('<span class="caitlyn-param-meta">', `<span class="caitlyn-param-meta">${channelSwitch(names)} `) : l));
}

/** A member's limits for the muted line, each said once: length, range, default and pattern. Shared with the API
 * reference (scripts/docs-api.mjs), which reads them from the OpenAPI document. */
export function limitParts({ len, range, def, pattern, unit = 'characters' }) {
  const out = [];
  if (len && (len.min !== undefined || len.max !== undefined)) out.push(len.min !== undefined && len.max !== undefined ? `${len.min} to ${len.max} ${unit}` : len.max !== undefined ? `at most ${len.max} ${unit}` : `at least ${len.min} ${unit}`);
  if (range && (range.min !== undefined || range.max !== undefined)) out.push(range.min !== undefined && range.max !== undefined ? `${range.min} to ${range.max}` : range.max !== undefined ? `at most ${range.max}` : `at least ${range.min}`);
  if (def !== undefined) out.push(`default \`${JSON.stringify(def)}\``);
  if (pattern) out.push(`pattern \`${pattern}\``);
  return out;
}

/**
 * One stacked row, as Markdown inside HTML blocks: the name, a secondary name as a chip (the wire name on the SDK
 * reference, the SDK's name on the API reference), Required, the muted type and limits line, the description, an
 * enum's values as chips, and the row's own members, which it opens in place to show.
 */
export function paramRow({ name, chip = null, required = false, meta = [], doc = '', values = [], children = '', label = '', id = null, beta = false, hideBeta = false }) {
  const head = [`<span class="caitlyn-param-name">\`${name}\`</span>`];
  if (chip) head.push(`<span class="caitlyn-param-wire" title="${chip.title}"><span class="caitlyn-icon" data-icon="${chip.icon ?? 'wire'}" aria-hidden="true"></span><span class="sr-only">${chip.sr} </span>\`${chip.text}\`</span>`);
  if (required) head.push('<span class="caitlyn-param-required">Required</span>');
  // The Beta label (scripts/docs-releases.mjs betaLabel), as a Markdown link the site styles
  if (label) head.push(label);
  const lines = [head.join(' '), ''];
  if (meta.length) lines.push(`<span class="caitlyn-param-meta">${meta.join(' · ')}</span>`, '');
  if (doc) lines.push(`<span class="caitlyn-param-doc">${doc}</span>`, '');
  const removed = values.find((v) => v?.removed);
  const value = (v) => (typeof v === 'string' ? `\`${v}\`` : v.removed ? `${channelSpan('stable', `\`${v.value}\``)}${channelSpan('beta', `\`${v.value}\` ${v.removed.words.toLowerCase()}`, `Beta ${v.removed.names.beta}`)}` : v.label && hideBeta ? `<span data-beta-addition>\`${v.value}\` ${v.label}</span>` : `\`${v.value}\`${v.label ? ` ${v.label}` : ''}`);
  if (values.length) lines.push(`<span class="caitlyn-param-values">${removed ? `${channelSwitch(removed.removed.names)} ` : ''}${values.map(value).join(' ')}</span>`, '');
  const anchor = `${id ? ` id="${id}"` : ''}${beta ? ' data-beta-addition' : ''}`;
  if (children) return [`<details class="caitlyn-param"${anchor}>`, '<summary>', '', head.join(' '), '', '</summary>', '', ...lines.slice(2), children, '</details>', ''];
  return [`<div class="caitlyn-param"${anchor}>`, '', ...lines, '</div>', ''];
}

/** An error's problem details, as every error body has them: the shape a response pane shows for a status the model has
 * no example of. Its title is the code in words (NOT_FOUND, "Not found"), its detail what the code means. */
export function problemDetails(code, status) {
  const meaning = ERROR_CODES[code]?.meaning;
  return {
    type: `https://build.caitlyn.ai/errors/${code}`,
    title: code.charAt(0) + code.slice(1).toLowerCase().replace(/_/g, ' '),
    status,
    code,
    ...(meaning ? { detail: firstSentence(meaning) } : {}),
    requestId: '01JC9Q2W7R4M0H2T6N1S8V3B70',
  };
}

export const STATUS_TEXT = { 200: 'OK', 201: 'Created', 202: 'Accepted', 204: 'No content' };

/** A response status as a row that opens to what it carries: the status by its class (src/styles/components.css), its
 * name, then the body. Markdown inside HTML blocks. */
export function statusRow(status, label, body, { open = false, beta = false } = {}) {
  return [`<details class="caitlyn-param caitlyn-status-row"${open ? ' open' : ''}${beta ? ' data-beta-addition' : ''}>`, '<summary>', '', `<span class="caitlyn-status" data-status-class="${String(status).charAt(0)}">${status}</span> ${label}`, '', '</summary>', '', ...body, '</details>', ''].join('\n');
}

/** A number as the model's prose writes it: 32000 or 32,000. */
const numberText = (n) => `(?:${n}|${Number(n).toLocaleString('en-GB')})`;

/** The description without what the muted line already says: a "Defaults to 20." sentence, or a ", from 1 to 100" or
 * ", at most 32,000 characters" phrase, when the constraint is the same. */
export function withoutRepeats(doc, { len, range, def }) {
  let out = doc;
  if (def !== undefined) out = out.replace(new RegExp(`\\s*Defaults? to \`?${String(def).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\`?\\.`, 'i'), '');
  for (const c of [range, len]) {
    if (!c) continue;
    if (c.min !== undefined && c.max !== undefined) out = out.replace(new RegExp(`,?\\s*(?:from )?${numberText(c.min)} to ${numberText(c.max)}( characters| items)?(?=[.,;])`, 'i'), '');
    if (c.max !== undefined) out = out.replace(new RegExp(`,?\\s*at most ${numberText(c.max)}( characters| items| entries)?(?=[.,;])`, 'i'), '');
  }
  return out.replace(/\s+\./g, '.').trim();
}

/** An enum member's values (through a list), or none. */
function enumValues(ast, member) {
  let id = member.target;
  let s = ast.shapes[id];
  if (s?.type === 'list') s = ast.shapes[(id = s.member.target)];
  if (s?.type !== 'enum') return [];
  // A value the latest stable release lacks has the Beta label (scripts/docs-releases.mjs)
  const owner = local(id);
  const added = ast.channels?.enumValues;
  const values = Object.entries(s.members).map(([n, m]) => {
    const value = m.traits?.[T('enumValue')] ?? n;
    const a = added?.get(`${owner}$${value}`);
    return a ? { value, label: betaLabel(a, { stable: ast.channels.stable }) } : value;
  });
  // A value main dropped stays, as the stable release has it, with the beta's note behind the switch
  const gone = ast.channels?.removedValues.get(owner) ?? [];
  return [...values, ...gone.map((r) => ({ value: r.value, removed: { names: { stable: ast.channels.stable, beta: r.arrival.beta ?? `since ${ast.channels.stable}` }, words: removedWords(r.arrival, { stable: ast.channels.stable }) } }))];
}

/** The structure a member's members come from, through a list or a map, or null for a simple type. */
function nestedTarget(ast, target) {
  const s = ast.shapes[target];
  if (!s) return null;
  if (s.type === 'structure' || s.type === 'union') return target;
  if (s.type === 'list') return nestedTarget(ast, s.member.target);
  if (s.type === 'map') return nestedTarget(ast, s.value.target);
  return null;
}


/** An example's response as the SDK reader sees it: its status and the body's JSON, without the HTTP framing. A
 * stream's success has no body of its own (its events are the sample sequence). */
function responseBody(ast, op, example) {
  if (example.error) {
    const err = ast.shapes[example.error.shapeId];
    return { status: err.traits[T('httpError')], result: JSON.stringify(example.error.content, null, 2) };
  }
  const status = op.shape.traits?.[T('http')]?.code ?? 200;
  if (eventsUnion(ast, op)) return { status, result: null };
  return { status, result: JSON.stringify(wireBody(ast, op, example.output ?? {}), null, 2) };
}

/** A placeholder value for a shape, for sample event bodies: enums take their first value, structures their
 * required members (all of them when none is required), lists one item. */
function sampleValue(ast, target, name, depth = 0) {
  const S = ast.shapes;
  const s = S[target];
  const type = s?.type ?? local(target).toLowerCase();
  if (type === 'enum') {
    const values = Object.values(s.members).map((m) => m.traits?.[T('enumValue')]);
    return values.includes('assistant') ? 'assistant' : (values[0] ?? '');
  }
  if (type === 'string') return /id$/i.test(name) ? `${name.replace(/Id$/i, '').toLowerCase() || 'id'}-1` : `<${name}>`;
  if (['integer', 'long', 'short', 'byte'].includes(type)) return 1;
  if (['float', 'double', 'bigdecimal'].includes(type)) return 0.5;
  if (type === 'boolean') return false;
  if (type === 'timestamp') return '2026-01-01T00:00:00Z';
  if (type === 'document') return {};
  if (depth > 3) return null;
  if (type === 'list') return [sampleValue(ast, s.member.target, name, depth + 1)];
  if (type === 'map') return { key: sampleValue(ast, s.value.target, name, depth + 1) };
  if (type === 'structure' || type === 'union') {
    const mems = Object.entries(members(ast, target));
    const req = mems.filter(([, m]) => m.traits?.[T('required')]);
    const use = type === 'union' ? mems.slice(0, 1) : req.length ? req : mems;
    return Object.fromEntries(use.map(([k, m]) => [m.traits?.[T('jsonName')] ?? k, sampleValue(ast, m.target, k, depth + 1)]));
  }
  return null;
}

/** A typical sequence of a stream's events, as server-sent events: for an answer, it starts, writes two pieces of text,
 * cites a source and completes; for any other stream (a batch's, an operation's), its first few event types in the
 * model's order. Built from the event types, so its values are placeholders. */
function sampleEvents(ast, ev) {
  const chat = ['message.started', 'phase.changed', 'text.delta', 'text.delta', 'citation.added', 'message.completed'];
  const byName = new Map(Object.values(ev.shape.members).map((m) => [m.traits?.[T('jsonName')], m]));
  const order = chat.some((name) => byName.has(name)) ? chat : [...byName.keys()].filter(Boolean).slice(0, 4);
  return order
    .filter((name) => byName.has(name))
    .map((name, i) => `id: ${i + 1}\nevent: ${name}\ndata: ${JSON.stringify(sampleValue(ast, byName.get(name).target, name))}`)
    .join('\n\n');
}

const CALLERS = { person: 'people (signed in, or a personal access token)', api_client: 'API clients (machine sign-in)', guest: 'guests (a guest token)' };

function permissionText(op) {
  const p = op.shape.traits?.[C('permission')];
  if (!p) return null;
  // The permission, and any it needs as well (alsoActions: a paid job needs the ingestions permission beside the
  // knowledge base's own); a credential needs every one
  const actions = (q) => [q.action, ...(q.alsoActions ?? [])].map((x) => `\`${x}\``);
  const andList = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0]);
  const lines = [`- **Permission:** ${andList(actions(p))}${p.alsoActions?.length === 1 ? ', both' : p.alsoActions?.length ? ', all of them' : ''}.`];
  const checkedOn = (e) => {
    const what = singular(e.type).replace(/-/g, ' ');
    let entity = `the ${what} named by \`${e.from}\``;
    if (e.level) entity += `, which needs the \`${e.level}\` grant`;
    entity += '.';
    if (e.version) entity += ` The version in \`${e.version}\` is checked too: \`live\` needs only access to the agent; the draft and pinned versions also need the agent's version access grant.`;
    if (e.alsoVersion) entity += ` So is the version in \`${e.alsoVersion}\`, the same way.`;
    if (e.fixedVersion) entity += ` The ${e.fixedVersion} is checked too, so the caller also needs the agent's version access grant.`;
    const reach = [e.documentAccess, ...(e.alsoDocumentAccess ?? [])].filter(Boolean).map((m) => `\`${m}\``);
    if (reach.length) entity += ` The folder or document in ${andList(reach).replace(' and ', reach.length > 2 ? ', and ' : ' and ')} must be one the caller can reach, when given.`;
    return entity;
  };
  if (p.entity) lines.push(`- **Checked on:** ${checkedOn(p.entity)}`);
  // A check that replaces the operation's own when the input names something it does not cover (PutAccess on a folder
  // or a document changes only that record's readers)
  for (const v of p.whenPresent ?? []) {
    const named = andList(v.members.map((m) => `\`${m}\``)).replace(' and ', ' or ');
    lines.push(`- **With ${named}:** the permission is ${andList(actions(v))} instead${v.entity ? `, checked on ${checkedOn(v.entity)}` : '.'}`);
  }
  if (p.list) lines.push(`- **Listed:** only what the caller's ${singular(p.list.type).replace(/-/g, ' ')} grants allow.`);
  const callers = p.callers ?? ['person'];
  lines.push(`- **Who can call it:** ${callers.map((c) => CALLERS[c] ?? c).join(', ')}.`);
  if (p.workspace === 'primary') lines.push("- **Workspace:** only the organisation's primary workspace serves it; elsewhere it is refused with 403 [`PRIMARY_WORKSPACE_REQUIRED`](/errors/PRIMARY_WORKSPACE_REQUIRED/).");
  lines.push('', 'The checks run in this order: who is calling, the workspace and the permission (each refused with 403), then the record (404, which is also what a record the caller may not see returns). [Errors](/errors/) explains why.');
  return lines.join('\n');
}

/**
 * How each SDK calls the operation, for the summary table: through its place in the scope tree (docs-scopes.mjs), with
 * the identifiers the scopes take named as variables (`caitlyn.knowledgeBases(knowledgeBaseId).documents.create(file, { … })`).
 */
function sdkCalls(ast, op) {
  const mems = members(ast, op.shape.input.target);
  // Every identifier the request path takes, named by itself, so placement() finds the scope that fills it.
  const ids = Object.fromEntries(Object.entries(mems).filter(([, m]) => binding(m).in === 'path').map(([n]) => [n, `@@${n}@@`]));
  const p = placement(op.name, ids);
  const unwrap = (code, spell) => code.replace(/"?@@([A-Za-z]+)@@"?/g, (_, n) => spell(n));
  const upload = (op.shape.traits ?? {})[C('uploadTarget')]?.member;
  const jobUpload = p.estimate ? ast.shapes[`ai.caitlyn.v3#${p.method.operation}`]?.traits?.[C('uploadTarget')]?.member : upload;
  const takesFile = !!jobUpload && !jobUpload.includes('.');
  // What the call takes besides its scopes: the estimate's own members (never the file's description), less call options.
  const describes = (m) => /#UploadDescription$/.test(ast.shapes[m.target]?.type === 'list' ? ast.shapes[m.target].member.target : m.target);
  const rest = Object.entries(mems).filter(([n, m]) => !p.filled.has(n) && !callOption(n, m) && binding(m).in !== 'header' && n !== jobUpload && !describes(m) && !m.traits?.[C('fromScope')]);
  // A lone required member is taken first when at most three optional ones sit beside it (TypeScript's layout).
  const required = rest.filter(([, m]) => m.traits?.[T('required')] !== undefined);
  // With nothing required, an optional member primary-members.json names keeps the place: send(message?).
  const primary = required.length === 0 ? optionalPrimary(op.name) : undefined;
  const first = takesFile || rest.length > 4 ? undefined : required.length === 1 ? required[0][0] : rest.some(([n]) => n === primary) ? primary : undefined;
  const others = rest.filter(([n]) => n !== first);
  const leading = (spell) => (p.method.leading ?? []).map(spell);
  const argsOf = (spell, more) => [...leading(spell), ...(takesFile ? ['file'] : []), ...(first ? [spell(first)] : []), ...(others.length ? [more] : [])].join(', ');
  const rustWord = (n) => n.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase();
  const tsPath = p.steps.map((s) => `${s.name}${s.args ? `(${s.args.map((a) => unwrap(String(a), (n) => n)).join(', ')})` : ''}`).join('.');
  const ts = `caitlyn.${tsPath ? `${tsPath}.` : ''}${p.method.name}${p.estimate ? '.estimate' : ''}(${argsOf((n) => n, '{ … }')})`;
  const pyPath = p.steps.map((s) => `${names.python(s.name)}${s.args ? `(${s.args.map((a) => unwrap(String(a), (n) => names.python(n))).join(', ')})` : ''}`).join('.');
  const py = `caitlyn.${pyPath ? `${pyPath}.` : ''}${names.python(p.method.name)}${p.estimate ? '.estimate' : ''}(${argsOf((n) => names.python(n), '…')})`;
  const goName = p.estimate ? `Estimate${names.go(p.method.name)}` : names.go(p.method.name);
  const go = `client${unwrap(goChain(p.steps), (n) => names.goParam(n))}.${goName}(${['ctx', argsOf((n) => names.goParam(n), '…')].filter(Boolean).join(', ')})`;
  // A Rust accessor escapes only keywords: `client.core().uploads()`.
  const rsPath = p.steps.map((s) => (s.args ? `${rustWord(s.singular)}(${s.args.map((a) => unwrap(String(a), (n) => names.rust(n))).join(', ')})` : `${rustWord(s.name)}()`)).join('.');
  const rsName = p.estimate ? `estimate_${rustWord(p.method.name)}` : rustWord(p.method.name);
  const rs = `client.${rsPath ? `${rsPath}.` : ''}${rsName}(${argsOf((n) => names.rust(n), '…')})`;
  return { TypeScript: ts, Python: py, Go: go, Rust: rs };
}

/** Helpers the SDKs add for an operation (PROTOCOL.md section 10, "Uploads"). */
function helpers(ast, op) {
  const t = op.shape.traits ?? {};
  if (t[C('presignedUpload')]) {
    return 'The SDKs also have `core.uploads.send(file)` (Python `core.uploads.send(file)`, Go `Core.Uploads.Send`, Rust `core().uploads().send`), which computes the checksum, reserves the upload and sends the bytes to `uploadUrl` with `requiredHeaders`, returning the reserved upload. The calls that take a file use it for you.';
  }
  if (t[C('uploadTarget')]) {
    const member = t[C('uploadTarget')].member;
    const where = member.includes('.')
      ? `at \`${member}\` the SDKs take the file itself in place of the upload's ID`
      : `the SDKs take \`file\` in place of \`${member}\``;
    return `Give a file instead of an upload: ${where}. The SDK hashes and uploads the file first (as \`core.uploads.send\` does), then calls this operation with \`${member}\` set to the upload's ID. An upload's ID is still accepted.`;
  }
  return null;
}

function httpRequest(ast, op, input) {
  const http = op.http;
  const mems = members(ast, op.shape.input.target);
  let uri = http.uri;
  const query = [];
  const headers = [];
  const body = {};
  for (const [name, m] of Object.entries(mems)) {
    const v = input[name];
    if (v === undefined) continue;
    const b = binding(m);
    if (b.in === 'path') uri = uri.replace(`{${name}}`, encodeURIComponent(v));
    else if (b.in === 'query') query.push(`${encodeURIComponent(b.name).replace(/%5B/g, '[').replace(/%5D/g, ']')}=${encodeURIComponent(v)}`);
    else if (b.in === 'header') headers.push(`${b.name}: ${v}`);
    else body[b.name ?? name] = v;
  }
  const t = op.shape.traits ?? {};
  if (Object.values(mems).some((m) => m.traits?.[T('idempotencyToken')]) && !headers.some((h) => h.startsWith('Idempotency-Key'))) {
    headers.push('Idempotency-Key: <generated by the SDK>');
  }
  if (t[C('sseEvents')]) headers.unshift('Accept: text/event-stream');
  const hasBody = Object.values(mems).some((m) => binding(m).in === 'body');
  const lines = [`${http.method} /api${uri}${query.length ? `?${query.join('&')}` : ''} HTTP/1.1`, 'Host: your-company.caitlyn.ai', 'Authorization: Bearer <token>', ...headers];
  if (hasBody) lines.push('Content-Type: application/json', '', JSON.stringify(body, null, 2));
  return lines.join('\n');
}

/**
 * An example's output as the wire carries its body: the payload member's value itself (an operation whose output is a
 * thing sends the thing, `{"etag": …, "key": …}`, never `{"field": {…}}`), otherwise the body-bound members under
 * their JSON names. Header- and status-bound members are never in it.
 */
function wireBody(ast, op, output) {
  const mems = members(ast, op.shape.output.target);
  const body = {};
  for (const [name, v] of Object.entries(output)) {
    const b = mems[name] ? binding(mems[name]) : { in: 'body' };
    if (b.in === 'payload') return v;
    if (b.in === 'body') body[b.name ?? name] = v;
  }
  return body;
}

function httpResponse(ast, op, example) {
  if (example.error) {
    const err = ast.shapes[example.error.shapeId];
    const status = err.traits[T('httpError')];
    return `HTTP/1.1 ${status}\nContent-Type: application/problem+json\n\n${JSON.stringify(example.error.content, null, 2)}`;
  }
  const out = example.output ?? {};
  const mems = members(ast, op.shape.output.target);
  const headers = [];
  let status = op.shape.traits?.[T('http')]?.code ?? 200;
  for (const [name, v] of Object.entries(out)) {
    const m = mems[name];
    const b = m ? binding(m) : { in: 'body' };
    if (b.in === 'header') headers.push(`${b.name}: ${v}`);
    else if (b.in === 'status') status = v;
  }
  const body = wireBody(ast, op, out);
  if (eventsUnion(ast, op)) return `HTTP/1.1 200\nContent-Type: text/event-stream\n${headers.join('\n')}`.trim();
  return `HTTP/1.1 ${status}\n${headers.length ? `${headers.join('\n')}\n` : ''}Content-Type: application/json\n\n${JSON.stringify(body, null, 2)}`;
}

/** An example's command line from the CLI's description of itself ({ examples, commands }, scripts/docs-cli.mjs), or
 * null when the CLI has no command for the operation */
function cliLineFor(cli, opName, title) {
  return cli?.examples.get(opName)?.find((e) => e.title === title)?.line ?? null;
}

/**
 * An operation's release channel: { markdown, words, link } for the Beta label when the latest stable release lacks it
 * (ast.channels), or when it is experimental, which only the betas have; else null.
 */
export function operationChannel(ast, op) {
  const c = ast.channels;
  const a = c?.operations.get(op.name);
  if (!a && op.stability !== 'experimental') return null;
  const words = a ? betaWords(a, { stable: c.stable }) : 'In the SDK betas only';
  if (!words) return null;
  const markdown = a ? betaLabel(a, { stable: c.stable }) : `[${words}](/getting-started/#install-a-beta "${BETA_TITLE}")`;
  return { markdown, words, link: '/getting-started/#install-a-beta', title: BETA_TITLE };
}

/**
 * What the betas add to a stable operation (ast.channels): its request's and response's new members, at any depth the
 * page shows (memberTree), the new values of their enums, the errors it documents now, and the codes its errors gained.
 * Each { words, beta, md, hint, kind, key }: the addition's "New in" words (scripts/docs-releases.mjs betaWords), the
 * beta it is new in, how the page's line names it (linking its row) and how the Stable hint does (its row hidden), and
 * what the page hides on Stable. None for an operation the stable release lacks, whose whole page is the beta's.
 */
export function betaAdditions(ast, op) {
  const c = ast.channels;
  if (!c?.stable || !c.stableModel) return [];
  const out = [];
  const add = (a, entry) => {
    const words = betaWords(a, { stable: c.stable });
    if (words) out.push({ words, beta: a?.beta ?? null, ...entry });
  };
  // As memberTree walks them: three levels down, each structure once on a path
  const walk = (mems, where, path, depth, seen) => {
    for (const [name, m] of Object.entries(mems)) {
      const shown = depth ? (m.traits?.[T('jsonName')] ?? name) : name;
      const at = [...path, shown];
      const id = `${where}-${at.join('.')}`;
      const code = `\`${at.join('.')}\``;
      const a = m.owner && c.members.get(`${m.owner}$${name}`);
      if (a) {
        add(a, { kind: 'member', key: `${m.owner}$${name}`, md: `[${code}](#${id}) on the ${where}`, hint: `${code} to the ${where}` });
        continue;
      }
      const e = m.target && ast.shapes[m.target];
      if (e?.type === 'enum') {
        for (const [vn, v] of Object.entries(e.members ?? {})) {
          const value = v.traits?.[T('enumValue')] ?? vn;
          const va = c.enumValues.get(`${local(m.target)}$${value}`);
          if (va) add(va, { kind: 'value', key: `${local(m.target)}$${value}`, md: `the \`${value}\` value of [${code}](#${id})`, hint: `the \`${value}\` value to ${code}` });
        }
      }
      const inner = nestedTarget(ast, m.target);
      if (inner && depth < 3 && !seen.has(inner)) walk(members(ast, inner), where, at, depth + 1, new Set([...seen, inner]));
    }
  };
  for (const [target, where] of [[op.shape.input?.target, 'request'], [op.shape.output?.target, 'response']]) {
    if (target) walk(members(ast, target), where, [], 0, new Set());
  }
  // An error the operation documents now (its row in Errors), else the codes an error it already had gained
  for (const err of operationErrors(ast, op)) {
    const added = err.own && c.errors?.get(`${op.name}$${err.name}`);
    if (added) {
      add(added, { kind: 'error', key: err.name, md: `the ${err.status} [\`${err.name}\`](#errors) error`, hint: `the ${err.status} \`${err.name}\` error` });
      continue;
    }
    for (const code of err.codes) {
      const ca = c.errorCodes?.get(`${err.name}$${code}`);
      if (ca) add(ca, { kind: 'code', key: `${err.name}$${code}`, md: `the [\`${code}\`](/errors/${code}/) error code`, hint: `the \`${code}\` error code` });
    }
  }
  return out;
}

const listed = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
const grouped = (additions, by, field) => {
  const groups = new Map();
  for (const a of additions) groups.set(by(a), [...(groups.get(by(a)) ?? []), a[field]]);
  return [...groups];
};

/** The beta line: "New in 0.12.0-beta.1: `idempotencyKey` on the request.", its words linking Install a beta; '' for none */
export function betaAdditionsLine(additions) {
  return grouped(additions, (a) => a.words, 'md').map(([words, mds]) => `[${words}](${INSTALL_BETA}): ${listed(mds)}.`).join(' ');
}

/**
 * The hint the Stable view shows in the line's place, the rows it names being hidden: "0.12.0-beta.1 adds
 * `idempotencyKey` to the request. Switch to Beta to see it." The Markdown copy, which is the stable release's, ends
 * with a link to Install a beta instead. '' for none.
 */
export function betaAdditionsHint(additions, { stable, site = true }) {
  if (!additions.length) return '';
  const said = grouped(additions, (a) => a.beta ?? '', 'hint').map(([beta, hints]) => `${beta || `The betas after ${stable}`} ${beta ? 'adds' : 'add'} ${listed(hints)}.`);
  const them = additions.length > 1 ? 'them' : 'it';
  return `${said.join(' ')} ${site ? `Switch to Beta to see ${them}.` : `[Install a beta](${INSTALL_BETA}) to use ${them}.`}`;
}

/**
 * The site's block under a stable operation's header when a beta adds to it: the Stable | Beta switch, the hint on
 * Stable, and the line on Beta and without the site's script (which shows everything, labelled). Each is a callout,
 * the site's note (a blockquote, as Getting started's "A beta can still change before its stable release.").
 */
function betaAdditionsBlock(additions, { stable }) {
  const beta = additions.find((a) => a.beta)?.beta ?? `since ${stable}`;
  return [
    '<div class="caitlyn-beta-adds">',
    '',
    channelSwitch({ stable, beta }),
    '',
    '<div data-beta-hint>',
    '',
    `> ${betaAdditionsHint(additions, { stable })}`,
    '',
    '</div>',
    '<div data-beta-line>',
    '',
    `> ${betaAdditionsLine(additions)}`,
    '',
    '</div>',
    '',
    '</div>',
  ].join('\n');
}

/**
 * A stable operation's examples that set a member only the betas have: the Stable view shows them as written, so the
 * build warns (the panel has one form of each example)
 */
export function examplesWithBetaMembers(ast, op, exs) {
  const c = ast.channels;
  if (!c?.members?.size) return [];
  const found = [];
  const check = (value, target, where, title, depth = 0) => {
    if (!value || typeof value !== 'object' || Array.isArray(value) || depth > 3) return;
    const mems = members(ast, target);
    for (const [name, v] of Object.entries(value)) {
      const m = mems[name] ?? Object.entries(mems).find(([, x]) => x.traits?.[T('jsonName')] === name)?.[1];
      if (!m) continue;
      if (m.owner && c.members.has(`${m.owner}$${name}`)) found.push(`${op.name}'s example "${title}" sets \`${name}\` on the ${where}, which only the betas have`);
      const inner = nestedTarget(ast, m.target);
      if (inner) check(v, inner, where, title, depth + 1);
    }
  };
  for (const s of exs) {
    check(s.example.input, op.shape.input?.target, 'request', s.example.title);
    check(s.example.output, op.shape.output?.target, 'response', s.example.title);
  }
  return found;
}

/**
 * An operation's Since cell: the Caitlyn release that serves it, and the SDK release it arrived in
 * (scripts/docs-sdk-since.mjs), a beta marked as one, linking the install-a-beta commands. No SDK release named when
 * no tag has the operation yet, or the build could not read the tags. The site puts the SDK release on a line of its
 * own (`site`); the Markdown copy, whose table cells are one line, separates them with " · ".
 */
export function sinceCell(op, sdkSince = new Map(), { site = false } = {}) {
  const sdk = sdkSince.get(op.name);
  return `Caitlyn ${op.since}${sdk ? `${site ? '<br>' : ' · '}SDKs ${sdk.version}${sdk.beta ? `${site ? ' ' : ' · '}[Beta](${INSTALL_BETA} "${BETA_TITLE}")` : ''}` : ''}`;
}

/**
 * The line under a request's members about its filters (PROTOCOL.md 18), from its @filterable: the structure
 * ({fields, custom}) or the old map of fixed filters. The fixed filters are members, listed above it; an operation with
 * custom filters says they are listed by its rules read, and links to that operation's page.
 */
export function filterNote(filterable) {
  if (!filterable) return null;
  const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const custom = isObject(filterable.fields) || isObject(filterable.custom) ? filterable.custom : undefined;
  const unknown = '400 [`UNKNOWN_FILTER`](/errors/UNKNOWN_FILTER/)';
  if (!custom) return `Filters combine with AND. A filter or operator not listed here is refused with ${unknown}.`;
  const rules = local(custom.rules);
  return `Filters combine with AND. Custom filters, \`filter[${custom.path}.<key>][<operator>]\`, are on fields each resource defines: [${rules}](/reference/${kebab(rules)}/) lists them with their operators and values, and the SDKs check them against it before sending. A filter or operator not listed here or there is refused with ${unknown}, and a custom filter's value that does not fit with 400 [\`INVALID_FILTER_VALUE\`](/errors/INVALID_FILTER_VALUE/).`;
}

function operationPage(ast, op, typePages, examples, opsUsingError) {
  const t = op.shape.traits ?? {};
  // An operation no release serves yet (scripts/docs-model.mjs: the pre-release case) says so, with the release it
  // arrives in; every other operation shows the release it arrived in
  const released = !opsUsingError.unreleased.has(op.name);
  const resourceName = op.resource ? local(op.resource).replace(/Resource$/, '') : null;
  const resources = [...new Set([resourceName && kebab(resourceName), op.namespace && kebab(singular(op.namespace.split('.').pop()))].filter(Boolean))].filter((k) => OPTIONS.resources.includes(k));
  const metadata = { pageType: 'reference', sinceVersion: sinceVersion(op.since), resources, integrations: [], operations: [op.name] };
  const out = [];
  // The site's page swaps some Markdown blocks for richer ones (memberTree); the Markdown copy keeps them as written
  const siteParts = new Map();
  out.push(op.doc, '');
  if (!released) out.push(notYetNote(opsUsingError.next), '');
  // The release channel (scripts/docs-releases.mjs): an operation the latest stable release lacks has the Beta label,
  // beside its stability badge in the page's header (src/components/PageTitle.astro); the Markdown copy has it under
  // the description. An experimental operation is only ever in the betas.
  const channel = operationChannel(ast, op);
  if (channel) {
    out.push(channel.markdown, '');
    siteParts.set(channel.markdown, '');
  }
  // A stable operation that a beta adds to has the Stable | Beta switch under its header: Stable (the default) hides
  // what the betas add and says what it is in one line; Beta shows it, labelled; without the site's script, everything
  // shows, as on Beta. The Markdown copy is the stable release's, with the hint. A beta-only operation has none of this.
  const adds = channel ? [] : betaAdditions(ast, op);
  const hideBeta = adds.length > 0;
  const addedErrors = new Set(adds.filter((a) => a.kind === 'error').map((a) => a.key));
  const addedCodes = new Set(adds.filter((a) => a.kind === 'code').map((a) => a.key));
  if (hideBeta) {
    // The Markdown copy's callout: the hint, ending with a link to Install a beta
    const hint = `> ${betaAdditionsHint(adds, { stable: ast.channels.stable, site: false })}`;
    out.push(hint, '');
    siteParts.set(hint, betaAdditionsBlock(adds, { stable: ast.channels.stable }));
    for (const w of examplesWithBetaMembers(ast, op, examples.filter((s) => s.op.id === op.id))) console.warn(`docs-reference: ${w}; the Stable view shows it as written`);
  }
  const calls = sdkCalls(ast, op);
  out.push('| | |', '| --- | --- |');
  out.push(`| HTTP | \`${op.http.method} /api${op.http.uri}\` |`);
  for (const [lang, call] of Object.entries(calls)) out.push(`| ${lang} | \`${call}\` |`);
  // An operation no workspace serves cannot be generally available, whatever the model says.
  const stability = released && STABILITY[op.stability] ? op.stability : 'preview';
  // An operation no release serves yet says so here too, with the release it arrives in
  const meaning = `${STABILITY[stability].text}${released ? '' : `. ${notYetWords(opsUsingError.next)}`}`;
  // A generally available operation has no badge: the badge marks what may still change
  const stabilityRow = stability === 'ga' ? `| Stability | ${meaning} |` : `| Stability | ${STABILITY[stability].badge}: ${meaning} |`;
  out.push(stabilityRow);
  // The site's row shows the level as its badge, its meaning beside it
  if (stability !== 'ga') siteParts.set(stabilityRow, `| Stability | ${stabilityBadge(stability)} ${meaning} |`);
  if (released) {
    const sinceRow = `| Since | ${sinceCell(op, opsUsingError.sdkSince)} |`;
    out.push(sinceRow);
    siteParts.set(sinceRow, `| Since | ${sinceCell(op, opsUsingError.sdkSince, { site: true })} |`);
  }
  out.push(`| Retries | ${retrySafe(op, ast) ? 'Yes, on 429, 503 and connection failures ([Retries](/retries/))' : 'No: it is not safe to repeat ([Retries](/retries/))'} |`);
  if (t[C('audit')]) out.push(`| Audited | As a write: ${cell(t[C('audit')].reason ?? '')} The call is refused with 503 when its audit event cannot be recorded. |`);
  out.push('');
  const helper = helpers(ast, op);
  if (helper) out.push(helper, '');

  // Request
  const inMembers = members(ast, op.shape.input.target);
  const requestAt = out.length;
  out.push('## Request', '');
  const namesLine = `Member names are shown as they are in TypeScript and on the wire. Python and Rust use snake case (\`${names.python('knowledgeBaseId')}\`) and Go uses exported names (\`${names.go('knowledgeBaseId')}\`).`;
  // Each note is { text, beta }: a note on a member only the betas have is left out of the Markdown copy, and hidden on
  // the site's Stable view
  const notes = [];
  const note = (text, m = null, name = '') => notes.push({ text, beta: hideBeta && !!m && !!memberChannel(ast, m, name).label });
  if (op.positional) note(`\`${op.positional}\` is the method's first argument rather than an input field.`);
  for (const [name, m] of Object.entries(inMembers)) {
    const opt = callOption(name, m);
    if (opt === 'ifMatch') note(`\`${name}\` is a call option (TypeScript \`{ ifMatch }\`, Go \`caitlyn.WithIfMatch\`, Rust \`.if_match(…)\`; Python takes \`if_match=\`). \`*\` (any version) is accepted, and sent only when you pass it yourself: no helper fills it in.`, m, name);
    if (opt === 'idempotencyKey') note(`\`${name}\` is optional: the SDKs generate one per call and reuse it on every retry. Pass your own as a call option (TypeScript \`{ idempotencyKey }\`, Python \`idempotency_key=\`, Go \`caitlyn.WithIdempotencyKey\`, Rust \`.idempotency_key(…)\`) to make a retry of your own safe.`, m, name);
  }
  const mdNames = [namesLine, ...notes.filter((n) => !n.beta).map((n) => n.text)].join(' ');
  out.push(mdNames, '');
  if (notes.some((n) => n.beta)) siteParts.set(mdNames, [namesLine, ...notes.map((n) => (n.beta ? `<span data-beta-addition>${n.text}</span>` : n.text))].join(' '));
  const reqTable = memberTable(ast, inMembers, typePages, { showWhere: true, stableOnly: hideBeta });
  out.push(reqTable || 'No members.', '');
  if (reqTable) siteParts.set(reqTable, memberTree(ast, inMembers, typePages, { grouped: true, idPrefix: 'request', hideBeta }));
  const filterable = t[C('filterable')];
  const sortable = t[C('sortable')];
  const filters = filterNote(filterable);
  if (filters) out.push(filters, '');
  if (sortable) out.push(`Sortable by ${sortable.fields.map((f) => `\`${f}\``).join(', ')}${sortable.default ? `; the default order is \`${sortable.default}\`` : ''}. Any other field is refused with 400 [\`UNKNOWN_SORT\`](/errors/UNKNOWN_SORT/).`, '');
  if (t[T('paginated')]) out.push('The SDKs page through the list for you: iterate the result and each page is fetched as it is needed ([Pagination](/pagination/)).', '');

  // Response
  const ev = eventsUnion(ast, op);
  const responseAt = out.length;
  let siteResponse = '';
  out.push('## Response', '');
  // An operation whose output is a thing (its @httpPayload member, under one type per thing) returns that thing
  const payload = Object.values(members(ast, op.shape.output.target)).find((m) => m.traits?.[T('httpPayload')] !== undefined);
  // and a list returns those things, a page at a time
  const listOf = t[T('paginated')] && ast.shapes[members(ast, op.shape.output.target).items?.target]?.member?.target;
  const returnsLine = payload && typePages.has(payload.target)
    ? `Returns: [${local(payload.target)}](/${typeSlug(payload.target)}/), with its \`etag\` and the response metadata on it.`
    : listOf && typePages.has(listOf)
      ? `Returns: [${local(listOf)}](/${typeSlug(listOf)}/) items, a page at a time.`
      : null;
  if (returnsLine) out.push(returnsLine, '');
  if (ev) {
    out.push(`A \`text/event-stream\` of [ConversationEvent](/${typeSlug(ev.id)}/) events. The stream ends after \`${ev.shape.members[ev.final]?.traits?.[T('jsonName')] ?? ev.final}\`, which the SDKs' \`finalMessage()\` (Python \`final_message()\`, Go \`FinalMessage()\`, Rust \`final_message()\`) returns; a failure ends it with \`message.failed\`, which the SDKs raise as the typed error. ${ev.resumeWith ? `A dropped connection is resumed with [${local(ev.resumeWith)}](/reference/${kebab(local(ev.resumeWith))}/) and \`Last-Event-ID\`, so no event is lost or repeated.` : ''} See [Streaming](/streaming/).`, '');
    const rows = Object.entries(ev.shape.members).map(([, m]) => `| \`${m.traits?.[T('jsonName')]}\` | [${local(m.target)}](/${typeSlug(m.target)}/) | ${cell(m.traits?.[T('documentation')])} |`);
    const eventTable = ['| Event | Data | Description |', '| --- | --- | --- |', ...rows].join('\n');
    out.push(eventTable, '');
    // On the site each event is a row that opens to show its data's members
    const outMembers = Object.fromEntries(Object.entries(members(ast, op.shape.output.target)).filter(([, m]) => binding(m).in === 'header'));
    if (Object.keys(outMembers).length) out.push('Response headers:', '', memberTable(ast, outMembers, typePages, { showWhere: true, stableOnly: hideBeta }), '');
    // The site: one status row, open, with the stream's events (each opening to its data) and the headers
    siteResponse = statusRow(200, 'Event stream', [
      out[responseAt + 2],
      '',
      `<p class="caitlyn-param-group"><span class="caitlyn-icon" data-icon="events" aria-hidden="true"></span>Events</p>`,
      '',
      memberTree(ast, Object.fromEntries(Object.values(ev.shape.members).map((m) => [m.traits?.[T('jsonName')], m])), typePages, { wireNames: true, hideBeta }),
      Object.keys(outMembers).length ? memberTree(ast, outMembers, typePages, { grouped: true, idPrefix: 'response', hideBeta }) : '',
    ], { open: true });
  } else {
    const status = t[T('http')]?.code ?? 200;
    out.push(`Status ${status}.${t[T('paginated')] ? ' One page of results; the SDKs return the items across every page.' : ''}`, '');
    const resTable = memberTable(ast, members(ast, op.shape.output.target), typePages, { showWhere: true, stableOnly: hideBeta });
    out.push(resTable, '');
    out.push('Every result also keeps the JSON it was read from, unknown fields included, as `raw`, and the response metadata (HTTP status, request ID, ETag).', '');
    // The site: one status row, open, with the result's fields grouped (headers, then the response fields)
    siteResponse = statusRow(status, STATUS_TEXT[status] ?? '', [
      ...(t[T('paginated')] ? ['One page of results; the SDKs return the items across every page.', ''] : []),
      memberTree(ast, members(ast, op.shape.output.target), typePages, { grouped: true, bodyLabel: 'Response fields', idPrefix: 'response', hideBeta }),
      'Every result also keeps the JSON it was read from, unknown fields included, as `raw`, and the response metadata (HTTP status, request ID, ETag).',
      '',
    ], { open: true });
  }

  // Permissions
  const perm = permissionText(op);
  if (perm) out.push('## Permissions', '', perm, '');

  // Errors
  const errorsAt = out.length;
  out.push('## Errors', '');
  out.push('The SDKs raise the error class for the response\'s HTTP status, whether or not the operation lists it ([Errors](/errors/)). The statuses this operation returns:', '');
  out.push('| Status | Error | Codes | When |', '| --- | --- | --- | --- |');
  const siteErrors = [];
  for (const e of opsUsingError.errorsOf(op)) {
    // An error or code only the betas give this operation: out of the Markdown copy, hidden on the site's Stable view
    const betaError = addedErrors.has(e.name);
    const betaCode = (code) => addedCodes.has(`${e.name}$${code}`);
    if (!betaError) out.push(`| ${e.status} | \`${e.name}\` | ${e.codes.filter((c) => !betaCode(c)).map((c) => `[\`${c}\`](/errors/${c}/)`).join(', ')} | ${cell(e.doc)}${e.retryable ? ' Retried by the SDKs.' : ''} |`);
    // The site: a status row per error class, opening to its codes (each linking to its page) and when it happens
    siteErrors.push(statusRow(e.status, `\`${e.name}\``, [
      `<span class="caitlyn-param-values">${e.codes.map((c) => (betaCode(c) ? `<span data-beta-addition>[\`${c}\`](/errors/${c}/)</span>` : `[\`${c}\`](/errors/${c}/)`)).join(' ')}</span>`,
      '',
      `<span class="caitlyn-param-doc">${oneLine(e.doc ?? '')}${e.retryable ? ' Retried by the SDKs.' : ''}</span>`,
      '',
    ], { beta: betaError }));
  }
  out.push('');
  const errorsEnd = out.length;

  // Examples
  let examplesAt = -1;
  const exs = examples.filter((s) => s.op.id === op.id);
  if (exs.length) {
    examplesAt = out.length;
    out.push('## Examples', '');
    for (const s of exs) {
      out.push(`### ${s.example.title}`, '');
      if (s.example.documentation) out.push(s.example.documentation, '');
      for (const l of LANGUAGES) out.push(`\`\`\`${l.fence} tab="${l.label}"`, s.code[l.key].trimEnd(), '```');
      // The same example on the command line, when the CLI has a command for it (scripts/docs-cli.mjs cliExamples)
      const cliLine = cliLineFor(opsUsingError.cli, op.name, s.example.title);
      if (cliLine) out.push('```sh tab="CLI"', cliLine, '```');
      out.push('');
      out.push('The HTTP exchange:', '');
      out.push('```http', httpRequest(ast, op, s.example.input), '```', '');
      out.push('```http', httpResponse(ast, op, s.example), '```', '');
      if (ev && !s.example.error && s.example.output) {
        // The model's examples of a stream have no event bodies; say what arrives rather than invent them.
        out.push(`Then the events, each as \`event: <name>\` and \`data: <JSON>\` lines with an \`id:\`, ending with \`${ev.shape.members[ev.final]?.traits?.[T('jsonName')]}\`.`, '');
      }
    }
  }
  const body = out.join('\n');
  // The site's page (docs/site/src/components/OperationHeader.astro) shows the HTTP call and each SDK's call in a strip
  // under the title, so its body leaves those rows out of the summary table; the Markdown copy keeps them.
  const stripRows = new Set([`| HTTP | \`${op.http.method} /api${op.http.uri}\` |`, ...Object.entries(calls).map(([lang, call]) => `| ${lang} | \`${call}\` |`)]);
  // The site's page shows each example's code and exchange in its code panel (src/components/OperationPanel.astro), so its
  // Examples section keeps each example's heading and words (their anchors stay) and leaves the code out. A slot after
  // the opening is where the panel sits when the page is one column.
  const permissionsAt = out.indexOf('## Permissions', responseAt);
  const siteLines = [
    ...out.slice(0, requestAt),
    '<div class="caitlyn-panel-slot" data-operation-panel-slot></div>',
    '',
    ...out.slice(requestAt, responseAt),
    '## Response',
    '',
    ...(returnsLine ? [returnsLine, ''] : []),
    `<div class="caitlyn-statuses">\n\n${siteResponse}\n</div>`,
    '',
    ...out.slice(permissionsAt < 0 ? errorsAt : permissionsAt, errorsAt),
    ...out.slice(errorsAt, errorsAt + 3),
    `<div class="caitlyn-statuses">\n\n${siteErrors.join('\n')}\n</div>`,
    '',
    ...out.slice(errorsEnd, examplesAt < 0 ? out.length : examplesAt),
  ];
  if (examplesAt >= 0) {
    // Each example's title is a link to its own heading, which shows that example in the code panel
    // (src/scripts/operation-panel.ts marks the one shown); its heading and anchor stay as the Markdown copy has them.
    siteLines.push('## Examples', '', 'Each example\'s code, request and response are in the code panel, in the site\'s code language. Choose an example to show it there.', '', '<div class="caitlyn-example-list">', '');
    for (const ex of exs) {
      siteLines.push(`### [${ex.example.title}](#${headingId(ex.example.title)})`, '');
      if (ex.example.documentation) siteLines.push(ex.example.documentation, '');
    }
    siteLines.push('</div>', '');
  }
  const siteBody = siteLines.filter((line) => !stripRows.has(line)).map((line) => siteParts.get(line) ?? line).join('\n');
  const events = eventsUnion(ast, op);
  const panel = exs.map((ex) => ({
    title: ex.example.title,
    code: { ...Object.fromEntries(Object.entries(ex.code).map(([k, v]) => [k, v.trimEnd()])), ...(cliLineFor(opsUsingError.cli, op.name, ex.example.title) ? { cli: cliLineFor(opsUsingError.cli, op.name, ex.example.title) } : {}) },
    // What the SDK hands back: the result's JSON (the response body), or the error's problem details
    ...responseBody(ast, op, ex.example),
    // A stream's examples in the model carry no event bodies, so the sequence is built from the event types and
    // labelled as a sample
    events: events && !ex.example.error ? sampleEvents(ast, events) : null,
  }));
  // Every status the operation documents, each with a body to show in the panel's response pane: an example's own when
  // the model has one with that status, otherwise the problem details every error carries, with the status's first code
  // (marked as an illustration)
  const success = t[T('http')]?.code ?? 200;
  const errorClasses = opsUsingError.errorsOf(op);
  const statuses = [...new Set([success, ...errorClasses.map((e) => e.status)])].sort((a, b) => a - b);
  const responses = statuses.map((status) => {
    const own = panel.find((p) => p.status === status);
    // A status only an error the betas added returns: its tab hidden on Stable
    const beta = errorClasses.some((e) => e.status === status && addedErrors.has(e.name)) && !errorClasses.some((e) => e.status === status && !addedErrors.has(e.name));
    if (own) return { status, result: own.result, events: own.events, sample: false, ...(beta ? { beta } : {}) };
    const err = errorClasses.find((e) => e.status === status);
    const code = err?.codes.find((c) => !addedCodes.has(`${err.name}$${c}`)) ?? err?.codes[0];
    if (!code) return { status, result: null, events: null, sample: true, ...(beta ? { beta } : {}) };
    return { status, result: JSON.stringify(problemDetails(code, status), null, 2), events: null, sample: true, code, ...(beta ? { beta } : {}) };
  });
  // The same operation on the command line: its command and that command's reference (21.3)
  const cliCommand = opsUsingError.cli?.commands.get(op.name)?.[0];
  const operation = {
    name: op.name,
    stability,
    // The Beta label beside the badge (src/components/PageTitle.astro)
    ...(channel ? { channel: { text: channel.words, link: channel.link, title: channel.title } } : {}),
    ...(cliCommand ? { cli: { command: `caitlyn ${cliCommand.name}`, link: cliCommand.docs } } : {}),
    responses,
    method: opsUsingError.tree.callOf.get(op.name),
    calls: Object.fromEntries(Object.entries(calls).map(([lang, call]) => [lang.toLowerCase(), call])),
    http: { method: op.http.method, path: `/api${op.http.uri}` },
    panel,
  };
  // Titled by the job (@title), with the operation's name under it; in the sidebars' group (scripts/docs-api.mjs)
  return { slug: `reference/${kebab(op.name)}`, title: operationTitle(op), subtitle: op.name, metadata, body, siteBody, operation, group: opsUsingError.tree.groupOf.get(op.name), label: operationTitle(op) };
}

function typePage(ast, id, typePages, usedBy) {
  const S = ast.shapes;
  const s = S[id];
  const name = local(id);
  const out = [];
  const doc = s.traits?.[T('documentation')];
  if (doc) out.push(doc.trim(), '');
  const ops = usedBy.get(id) ?? [];
  // The site's page shows the members, values or events as the operation pages' stacked rows; the Markdown copy keeps
  // the tables
  const site = [...out];
  if (s.type === 'enum') {
    const open = /Open: new values may be added/.test(doc ?? '');
    const lead = `A string. ${open ? '' : ''}The SDKs keep a value they do not know yet as the string itself (Python: an unknown member carrying it), so a newer server never breaks an older SDK.`;
    out.push(lead, '');
    out.push('| Value | Description |', '| --- | --- |');
    // A value the latest stable release lacks has the Beta label (scripts/docs-releases.mjs)
    const label = (m) => {
      const a = ast.channels?.enumValues.get(`${name}$${m.traits?.[T('enumValue')]}`);
      return a ? ` ${betaLabel(a, { stable: ast.channels.stable })}` : '';
    };
    for (const [, m] of Object.entries(s.members)) out.push(`| \`${m.traits?.[T('enumValue')]}\`${label(m)} | ${cell(m.traits?.[T('documentation')])} |`);
    // A value main dropped stays, as the stable release has it, with the beta's note (scripts/docs-releases.mjs)
    const gone = ast.channels?.removedValues.get(name) ?? [];
    const goneNames = (r) => ({ stable: ast.channels.stable, beta: r.arrival.beta ?? `since ${ast.channels.stable}` });
    for (const r of gone) out.push(`| \`${r.value}\` (${removedWords(r.arrival, { stable: ast.channels.stable }).toLowerCase()}) | ${cell(r.doc)} |`);
    out.push('');
    site.push(lead, '', groupLabel('values', 'Values'), '', '<div class="caitlyn-params">', '');
    for (const [, m] of Object.entries(s.members)) {
      const d = oneLine(m.traits?.[T('documentation')] ?? '');
      site.push('<div class="caitlyn-param">', '', `<span class="caitlyn-param-name">\`${m.traits?.[T('enumValue')]}\`</span>${label(m)}`, '', ...(d ? [`<span class="caitlyn-param-doc">${d}</span>`, ''] : []), '</div>', '');
    }
    for (const r of gone) {
      const d = oneLine(r.doc);
      const head = `<span class="caitlyn-param-name">\`${r.value}\`</span>`;
      site.push('<div class="caitlyn-param">', '', head, '', `<span class="caitlyn-param-meta">${channelSwitch(goneNames(r))} ${channelSpan('beta', removedWords(r.arrival, { stable: ast.channels.stable }), `Beta ${goneNames(r).beta}`)}</span>`, '', ...(d ? [`<span class="caitlyn-param-doc" data-channel-only="stable">${d}</span>`, ''] : []), '</div>', '');
    }
    site.push('</div>', '');
  } else if (s.type === 'union') {
    const lead = 'Exactly one of these, named by the SSE `event:` line. The SDKs skip an event name they do not know.';
    out.push(lead, '');
    out.push('| Event | Data | Visibility | Description |', '| --- | --- | --- | --- |');
    for (const [, m] of Object.entries(s.members)) out.push(`| \`${m.traits?.[T('jsonName')]}\` | [${local(m.target)}](/${typeSlug(m.target)}/) | ${m.traits?.[C('eventClass')] ?? 'public'} | ${cell(m.traits?.[T('documentation')])} |`);
    out.push('');
    site.push(lead, '', groupLabel('events', 'Events'), '', memberTree(ast, Object.fromEntries(Object.values(s.members).map((m) => [m.traits?.[T('jsonName')], m])), typePages, { wireNames: true, extraMeta: (m) => [`${m.traits?.[C('eventClass')] ?? 'public'} event`] }));
  } else {
    const table = memberTable(ast, members(ast, id), typePages, { wireNames: true });
    out.push(table || 'No members.', '');
    out.push('Unknown members a newer server sends are kept in the object\'s `raw`.', '');
    site.push(...(table ? [groupLabel('body', 'Members'), '', memberTree(ast, members(ast, id), typePages, { wireNames: true })] : ['No members.']), '');
    site.push('Unknown members a newer server sends are kept in the object\'s `raw`.', '');
  }
  if (ops.length) {
    const line = `Used by ${ops.map((o) => `[${o.name}](/reference/${kebab(o.name)}/)`).join(', ')}.`;
    out.push(line, '');
    site.push(line, '');
  }
  const resources = [...new Set(ops.flatMap((o) => [o.resource && kebab(local(o.resource).replace(/Resource$/, '')), o.namespace && kebab(singular(o.namespace.split('.').pop()))]).filter(Boolean))].filter((k) => OPTIONS.resources.includes(k));
  const since = ops.map((o) => sinceVersion(o.since)).sort((a, b) => a - b)[0] ?? 0;
  return {
    slug: typeSlug(id),
    title: name,
    metadata: { pageType: 'reference', sinceVersion: since, resources, integrations: [], operations: ops.map((o) => o.name) },
    body: out.join('\n'),
    siteBody: site.join('\n'),
    group: 'types',
    label: name,
    // What its meta description is made of (scripts/docs-descriptions.mjs)
    about: { kind: s.type, doc: doc ?? '' },
    // A type the latest stable release's model lacks: its page is the beta's alone (the sidebar marks it)
    ...(ast.channels?.stableModel && !Object.keys(ast.channels.stableModel.shapes).some((k) => local(k) === name) ? { betaOnly: true } : {}),
  };
}

function errorPage(ast, code, err, ops) {
  const text = ERROR_CODES[code];
  if (!text) throw new Error(`docs-reference: docs/error-codes.mjs has no text for ${code}; add it`);
  const out = [];
  out.push(text.meaning.trim(), '');
  out.push('| | |', '| --- | --- |');
  out.push(`| HTTP status | ${err.status} |`);
  out.push(`| Error class | \`${err.name}\` in TypeScript and Python, \`*caitlyn.${err.name}\` in Go, \`Error::${err.name.replace(/Error$/, '')}\` in Rust |`);
  out.push(`| Retries | ${err.retryable ? 'Yes, for operations that are safe to repeat ([Retries](/retries/))' : 'No'} |`);
  out.push('');
  out.push('## What to do', '', text.action.trim(), '');
  // Each code the model lists has a constant in every SDK (scripts/check-error-codes.mjs); the plain string compares the same.
  // The Go constant as the generator writes it (Names.exported, with its initialisms): ErrorCodeRBACNotGuestSafe.
  const pascal = names.go(code);
  out.push('## Check for it', '');
  out.push(`Each SDK has a constant for this code. It is the code itself, so comparing with \`"${code}"\` works the same.`, '');
  out.push('```ts tab="TypeScript"', `import { CaitlynError, ErrorCode } from '@caitlyn-ai/sdk';`, '', `if (err instanceof CaitlynError && err.code === ErrorCode.${code}) {`, '  // …', '}', '```');
  out.push('```python tab="Python"', 'from caitlyn import CaitlynError, ErrorCode', '', 'try:', '    ...', 'except CaitlynError as err:', `    if err.code == ErrorCode.${code}:`, '        ...', '```');
  out.push('```go tab="Go"', 'var apiErr *caitlyn.Error', `if errors.As(err, &apiErr) && apiErr.Code == caitlyn.ErrorCode${pascal} {`, '\t// …', '}', '```');
  out.push('```rust tab="Rust"', 'use caitlyn_sdk::ErrorCode;', '', `if err.code() == Some(ErrorCode::${code}) {`, '    // …', '}', '```', '');
  out.push('## The error body', '');
  out.push(`Every error is an RFC 9457 problem details object with \`code\` set to \`${code}\` and \`type\` set to this page's address. \`requestId\` identifies the request; quote it to Caitlyn support. [Errors](/errors/) lists every field.`, '');
  if (ops.length) out.push(`Operations that document this error: ${ops.map((o) => `[${o.name}](/reference/${kebab(o.name)}/)`).join(', ')}. Any operation can return it, though: the SDKs choose the class by HTTP status.`, '');
  return {
    slug: `errors/${code}`,
    title: code,
    metadata: { pageType: 'error', sinceVersion: Math.min(...(ops.length ? ops : operations(ast)).map((o) => sinceVersion(o.since))), resources: [], integrations: [], operations: ops.map((o) => o.name) },
    body: out.join('\n'),
    group: 'errors',
    label: code,
    // A code no error of the latest stable release's model has: its page is the beta's alone (the sidebar marks it)
    ...(ast.channels?.stableModel && !allErrors(ast.channels.stableModel).some((e) => e.codes.includes(code)) ? { betaOnly: true } : {}),
  };
}

/**
 * Every generated page: { slug, title, metadata, body, group, label }. `unreleased` (the operations no release serves
 * yet) and `next` (the release they arrive in) default to the snapshot's and the lock's; a test passes its own.
 */
export function referencePages(ast, { unreleased = unreleasedOperations(), next = nextRelease(), cli = null, sdkSince = new Map() } = {}) {
  // The SDK reference has a page for each operation with a client method; the HTTP API's has the rest too (apiOnly).
  const all = operations(ast);
  const ops = all.filter((o) => !o.noClientMethod);
  const apiOnly = all.filter((o) => o.noClientMethod);
  const types = typeShapes(ast, ops);
  const typePages = new Set(types);
  // The types only what main dropped reaches, from the stable model, each with a page of its own; what is drawn from
  // the stable model links to them (ast.channels.typePages)
  const stableTypes = stableOnlyTypes(ast, typePages);
  if (ast.channels) ast.channels.typePages = new Set([...typePages, ...stableTypes.keys()]);
  const usedBy = new Map();
  const note = (typeId, op) => {
    const list = usedBy.get(typeId) ?? [];
    if (!list.includes(op)) list.push(op);
    usedBy.set(typeId, list);
  };
  for (const op of ops) {
    const seen = new Set();
    const walk = (id) => {
      const s = ast.shapes[id];
      if (!s || seen.has(id)) return;
      seen.add(id);
      if (typePages.has(id)) note(id, op);
      if (s.type === 'list') return walk(s.member.target);
      if (s.type === 'map') return walk(s.value.target);
      for (const m of Object.values(members(ast, id))) walk(m.target);
    };
    walk(op.shape.input.target);
    walk(op.shape.output.target);
    const ev = eventsUnion(ast, op);
    if (ev) walk(ev.id);
  }
  const errors = allErrors(ast);
  const service = Object.values(ast.shapes).find((s) => s.type === 'service');
  const serviceErrors = new Set((service.errors ?? []).map((e) => e.target));
  const errorsOf = (op) => {
    const own = new Set((op.shape.errors ?? []).map((e) => e.target));
    return errors.filter((e) => own.has(e.id) || serviceErrors.has(e.id));
  };
  const examples = snippets(ast);
  const helpers = loadHelpers();
  const tree = namespaceTree(ops, { ast, helpers });
  const pages = [];
  for (const op of ops) pages.push(operationPage(ast, op, typePages, examples, { errorsOf, tree, unreleased, next, cli, sdkSince }));
  for (const h of helpers) pages.push(helperPage(h, ops, tree));
  for (const id of types) pages.push(typePage(ast, id, typePages, usedBy));
  for (const err of errors) {
    for (const code of err.codes) {
      const listing = ops.filter((o) => (o.shape.errors ?? []).some((e) => e.target === err.id));
      pages.push(errorPage(ast, code, err, listing));
    }
  }
  for (const [code, text] of Object.entries(ROUTING_CODES)) {
    if (errors.some((e) => e.codes.includes(code))) throw new Error(`docs-reference: ${code} is a model code; take it out of ROUTING_CODES`);
    pages.push(routingErrorPage(ast, code, text));
  }
  pages.push(...removedOperationPages(ast, pages, ast.channels?.typePages ?? typePages));
  pages.push(...stableTypePages(ast, stableTypes));
  return { pages, ops, apiOnly, examples, typePages, tree, helpers, unreleased, next };
}

/**
 * The pages of the operations main dropped since the latest stable release (ast.channels.removedOperations): the site
 * describes that release, so each keeps its page, from the stable release's model, saying the betas no longer have
 * it: its description, its HTTP call and stability, and its request and response members. It is built here, not as a
 * full operation page, because main's examples and scope tree no longer know the operation. A link to a page main
 * does not have is left as its text. Each is marked `removed`, with the note as its `channel` (beside its title,
 * src/components/PageTitle.astro), and scripts/docs-build.mjs lists them in the SDK reference's sidebar.
 */
function removedOperationPages(ast, pages, typePages) {
  const c = ast.channels;
  if (!c?.removedOperations.size || !c.stableModel) return [];
  const old = c.stableModel;
  // The pages that are built: main's, and the stable-only types' (stableTypePages)
  const slugs = new Set([...pages.map((p) => p.slug), ...[...typePages].map(typeSlug)]);
  const unlink = (md) => md.replace(/\[([^\]]+)\]\(\/(reference\/[^)#\s]+?)\/(#[^)\s]*)?\)/g, (all, text, slug) => (slugs.has(slug) ? all : text));
  const ops = operations(old);
  return [...c.removedOperations].flatMap(([name, a]) => {
    const op = ops.find((o) => o.name === name);
    // An operation the stable release's SDK reference could not have documented is no page here either
    if (!op || op.stability === 'experimental' || op.noClientMethod) return [];
    const words = removedWords(a, { stable: c.stable });
    const stability = STABILITY[op.stability] ? op.stability : 'preview';
    const out = [op.doc, '', `[${words}](/changelog/ "${REMOVED_TITLE}")`, '', `The betas no longer have this operation; the latest stable release, ${c.stable}, still does.`, ''];
    out.push('| | |', '| --- | --- |', `| HTTP | \`${op.http.method} /api${op.http.uri}\` |`);
    out.push(stability === 'ga' ? `| Stability | ${STABILITY.ga.text} |` : `| Stability | ${STABILITY[stability].badge}: ${STABILITY[stability].text} |`, '');
    const request = memberTable(old, members(old, op.shape.input.target), typePages, { showWhere: true });
    const response = memberTable(old, members(old, op.shape.output.target), typePages, { showWhere: true });
    if (request) out.push('## Request', '', request, '');
    if (response) out.push('## Response', '', response, '');
    const body = unlink(out.join('\n'));
    const since = /^\d+\.\d+\.\d+$/.test(op.since ?? '') ? sinceVersion(op.since) : 0;
    return [{ slug: `reference/${kebab(name)}`, title: operationTitle(op), subtitle: name, label: operationTitle(op), metadata: { pageType: 'reference', sinceVersion: since, resources: [], integrations: [], operations: [name] }, body, channel: { text: words, link: '/changelog/', title: REMOVED_TITLE }, removed: true }];
  });
}

/**
 * The types only what main dropped reaches (an operation, a member, or a member's old type), from the stable model:
 * structures, enums and unions with no page in main (typePages), as typeShapes picks them, mapped to { arrival,
 * ops }, the first dropped thing that reaches each and the dropped operations that use it.
 */
function stableOnlyTypes(ast, typePages) {
  const c = ast.channels;
  const found = new Map();
  if (!c?.stableModel) return found;
  const old = c.stableModel;
  const S = old.shapes;
  const ops = c.removedOperations.size ? operations(old).filter((o) => c.removedOperations.has(o.name) && o.stability !== 'experimental' && !o.noClientMethod) : [];
  const skip = new Set(ops.flatMap((o) => [o.shape.input.target, o.shape.output.target]));
  const walk = (id, arrival, op, seen = new Set()) => {
    const s = S[id];
    if (!s || seen.has(id) || !id.startsWith('ai.caitlyn.v3#') || s.traits?.[T('error')]) return;
    seen.add(id);
    if (['structure', 'union', 'enum', 'intEnum'].includes(s.type) && !skip.has(id) && !s.traits?.[T('mixin')] && !typePages.has(id)) {
      const entry = found.get(id) ?? found.set(id, { arrival, ops: [] }).get(id);
      if (op && !entry.ops.includes(op)) entry.ops.push(op);
    }
    if (s.type === 'list') return walk(s.member.target, arrival, op, seen);
    if (s.type === 'map') return walk(s.value.target, arrival, op, seen);
    for (const m of Object.values(members(old, id))) walk(m.target, arrival, op, seen);
  };
  for (const op of ops) {
    const arrival = c.removedOperations.get(op.name);
    for (const io of [op.shape.input.target, op.shape.output.target]) for (const m of Object.values(members(old, io))) walk(m.target, arrival, op);
  }
  for (const list of c.removedMembers.values()) for (const r of list) if (r.member) walk(r.member.target, r.arrival, null);
  for (const ch of c.changed.values()) walk(ch.from.target, ch.arrival, null);
  return found;
}

/**
 * The pages of the types only the stable release has (stableOnlyTypes), from its model, each saying the betas no
 * longer have it. Their operations' since stamps may be unreleased in that model ("next"): those count as none.
 */
function stableTypePages(ast, stableTypes) {
  const c = ast.channels;
  if (!stableTypes.size) return [];
  const usedBy = new Map([...stableTypes].map(([id, t]) => [id, t.ops.map((o) => ({ ...o, since: /^\d+\.\d+\.\d+$/.test(o.since ?? '') ? o.since : '0.0.0' }))]));
  return [...stableTypes].map(([id, t]) => {
    const page = typePage(c.stableModel, id, c.typePages, usedBy);
    const words = removedWords(t.arrival, { stable: c.stable });
    const note = `[${words}](/changelog/ "${REMOVED_TITLE}")\n\nThe betas no longer have this type; the latest stable release, ${c.stable}, still does.\n\n`;
    return { ...page, body: `${note}${page.body}`, siteBody: page.siteBody ? `${note}${page.siteBody}` : undefined, channel: { text: words, link: '/changelog/', title: REMOVED_TITLE }, removed: true };
  });
}

/** A page for a code the server's routing sends (docs/error-codes.mjs ROUTING_CODES): no operation declares it. */
function routingErrorPage(ast, code, text) {
  const out = [];
  out.push(text.meaning.trim(), '');
  out.push('| | |', '| --- | --- |');
  out.push(`| HTTP status | ${text.status} |`);
  out.push('| Raised by the SDKs as | `NotSupportedByServer` in TypeScript and Python, `*caitlyn.NotSupportedByServerError` in Go, `Error::NotSupportedByServer` in Rust |');
  out.push('| Retries | No |');
  out.push('');
  out.push('## What to do', '', text.action.trim(), '');
  out.push('## The error body', '');
  out.push(`An RFC 9457 problem details object with \`code\` set to \`${code}\` and \`type\` set to this page's address, from the server's routing rather than an operation, so no operation lists it. \`requestId\` identifies the request; quote it to Caitlyn support. [Errors](/errors/) lists every field.`, '');
  return {
    slug: `errors/${code}`,
    title: code,
    metadata: { pageType: 'error', sinceVersion: Math.min(...operations(ast).map((o) => sinceVersion(o.since))), resources: [], integrations: [], operations: [] },
    body: out.join('\n'),
    group: 'errors',
    label: code,
  };
}

// ------------------------------------------------------------------------------------------------ the helpers

/** The SDK helpers the reference has a page for (docs/helpers.json): written in each SDK's runtime core, not generated
 * from an operation */
export function loadHelpers() {
  return JSON.parse(fs.readFileSync(path.join(root, 'docs/helpers.json'), 'utf8')).helpers;
}

/** The lines of an example's region (`// #region name` to `// #endregion`, `#` in Python), less their shared indent,
 * as scripts/docs-guides.mjs reads them */
function exampleRegion(ref) {
  const [file, name] = ref.split('#');
  const lines = fs.readFileSync(path.join(root, file), 'utf8').split('\n');
  const marker = (l, text) => ['//', '#'].some((c) => l.trim() === `${c} ${text}`);
  const start = lines.findIndex((l) => marker(l, `#region ${name}`));
  const end = lines.findIndex((l, i) => i > start && marker(l, '#endregion'));
  if (start < 0 || end < 0) throw new Error(`docs/helpers.json: ${ref} is no example region`);
  const body = lines.slice(start + 1, end);
  const shared = Math.min(...body.filter((l) => l.trim()).map((l) => /^[\t ]*/.exec(l)[0].length));
  return body.map((l) => l.slice(shared)).join('\n');
}

export const helperSlug = (h) => `reference/helpers/${kebab(h.id.replace(/\./g, '-'))}`;

/** A helper's page: what it does, its call in each SDK, its options, the operations it makes and an example in each
 * language, from the tested examples */
/**
 * A scope method's call in each language, through the scope tree (docs-scopes.mjs placement), as sdkCalls spells an
 * operation's: `kb.ingestion.batches(ingestionBatchId).watch()`. `call` is { operation (one the scope's watch or
 * method reaches), input (the identifiers, each named by the variable it shows), method (watch or wait) }.
 */
export function scopeCalls({ operation, input, method }) {
  const p = placement(operation, Object.fromEntries(Object.entries(input).map(([k, v]) => [k, `@@${v}@@`])));
  const unwrap = (code, spell) => String(code).replace(/"?@@([A-Za-z]+)@@"?/g, (_, n) => spell(n));
  const rustWord = (n) => n.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase();
  const tsPath = p.steps.map((s) => `${s.name}${s.args ? `(${s.args.map((a) => unwrap(a, (n) => n)).join(', ')})` : ''}`).join('.');
  const pyPath = p.steps.map((s) => `${names.python(s.name)}${s.args ? `(${s.args.map((a) => unwrap(a, (n) => names.python(n))).join(', ')})` : ''}`).join('.');
  const rsPath = p.steps.map((s) => (s.args ? `${rustWord(s.singular)}(${s.args.map((a) => unwrap(a, (n) => names.rust(n))).join(', ')})` : `${rustWord(s.name)}()`)).join('.');
  return {
    typescript: `caitlyn.${tsPath}.${method}()`,
    python: `caitlyn.${pyPath}.${names.python(method)}()`,
    go: `client${unwrap(goChain(p.steps), (n) => names.goParam(n))}.${names.go(method)}(ctx)`,
    rust: `client.${rsPath}.${rustWord(method)}()`,
  };
}

function helperPage(h, ops, tree) {
  const byName = new Map(ops.map((o) => [o.name, o]));
  for (const name of h.calls) if (!byName.has(name)) throw new Error(`docs/helpers.json: ${h.id} calls ${name}, which is no public operation`);
  const out = [...h.description.flatMap((p) => [p, ''])];
  out.push('| | |', '| --- | --- |');
  // A scope's watch() and wait() are spelled from the scope tree; the other helpers' calls are their runtime cores'
  const spellings = h.call ? scopeCalls(h.call) : h.spellings;
  for (const l of LANGUAGES) out.push(`| ${l.label} | \`${spellings[l.key].replace(/\|/g, '\\|')}\` |`);
  out.push('');
  if (h.options?.length) {
    out.push('## Options', '');
    // Options spelled in each language (a wait's) are a row per option with each language's spelling; the others are
    // named as in TypeScript
    if (h.options[0].spellings) {
      // What each option does, then how each language spells them: a row per language
      for (const o of h.options) out.push(`- **${o.option}.** ${o.doc}`);
      out.push('', `| Language | ${h.options.map((o) => o.option).join(' | ')} |`, `| --- | ${h.options.map(() => '---').join(' | ')} |`);
      for (const l of LANGUAGES) out.push(`| ${l.label} | ${h.options.map((o) => `\`${o.spellings[l.key].replace(/\|/g, '\\|')}\``).join(' | ')} |`);
    } else {
      out.push('Named as in TypeScript; each SDK spells them its own way (Python `remove_missing`, Go `RemoveMissing`, Rust `.remove_missing(…)`).', '');
      out.push('| Option | What it does |', '| --- | --- |');
      for (const [name, doc] of h.options) out.push(`| ${name.split(', ').map((n) => `\`${n}\``).join(', ')} | ${cell(doc)} |`);
    }
    out.push('');
  }
  for (const section of h.sections ?? []) out.push(`## ${section.heading}`, '', ...section.body.flatMap((p) => [p, '']));
  if (h.example) {
    out.push('## Example', '');
    for (const l of LANGUAGES) out.push(`\`\`\`${l.fence} tab="${l.label}"`, exampleRegion(h.example[l.key]).trimEnd(), '```');
    out.push('');
  }
  out.push('## The operations it makes', '', h.calls.map((n) => `[${operationTitle(byName.get(n))}](/reference/${kebab(n)}/) (${n})`).join(', ') + '.', '');
  const since = Math.min(...h.calls.map((n) => sinceVersion(byName.get(n).since)));
  return {
    slug: helperSlug(h),
    title: h.title,
    subtitle: h.call ? scopeCalls(h.call).typescript.replace(/^caitlyn\.knowledgeBases\(knowledgeBaseId\)/, 'kb') : h.name,
    calls: h.call ? scopeCalls(h.call) : h.spellings,
    metadata: { pageType: 'sdk', sinceVersion: since, resources: h.resources, integrations: [], operations: h.calls },
    body: out.join('\n'),
    group: tree.groupOf.get(h.id),
    label: h.title,
    helper: h.id,
    about: { summary: h.summary },
  };
}

/**
 * The SDK reference's overview at /sdk/: installing each SDK and creating a client (both from Getting started, as its
 * readers already know them), the server and workspace (the page's Workspace box), the sign-in modes (Authentication's
 * table), every group of the client with its operations and helpers by their call, the waiters, and how errors and retries behave. The site's
 * page lists the operations as rows; the Markdown copy as a list. `pages` are the SDK reference's operation pages.
 * ctx: { install, firstCall, modes } (Markdown taken from the hand-written pages), tree (scripts/docs-api.mjs
 * namespaceTree: the groups as the sidebars nest them)
 */
export function sdkOverview(ast, ops, pages, { install, firstCall, modes, tree }) {
  const head = [
    'The SDKs for TypeScript, Python, Go and Rust call the Caitlyn v3 API for you: they sign in, retry what is safe to repeat, page through lists, follow streams and raise a typed error for each failure. Each operation is a method on a client, grouped by what it acts on.',
    '',
    '## Install',
    '',
    install.trim(),
    '',
    '## Create a client',
    '',
    'A client is for one workspace and one way of signing in. This program creates one and makes a first call; [Getting started](/getting-started/) walks through it.',
    '',
    firstCall.trim(),
    '',
    '## Server and workspace',
    '',
    "The client sends every request to its workspace's own hostname, `https://{workspace}/api`. Give your workspace in the Workspace box and every example on this site uses it. [The workspace](/getting-started/#the-workspace) explains what it decides.",
    '',
    '## Sign-in modes',
    '',
    'The `auth` option chooses how the client signs in; [Authentication](/authentication/) has each mode in full.',
    '',
    modes.trim(),
    '',
    '## Groups and operations',
    '',
  ];
  const md = [...head];
  const site = [...head];
  const W = 'smithy.waiters#waitable';
  const waiters = [];
  // Each group under a heading a level below its parent's, its operations and helpers as rows by their call
  const pageOf = (e) => (e.op ? pages.find((p) => p.operation?.name === e.op.name) : pages.find((p) => p.helper === e.helper.id));
  walkTree(tree, (n, depth) => {
    const level = '#'.repeat(Math.min(3 + depth, 6));
    md.push(`${level} ${n.label}`, '');
    site.push(`${level} ${n.label}`, '');
    if (!n.entries.length) return;
    site.push(`<div class="caitlyn-api-ops">`, '');
    for (const e of n.entries) {
      const page = pageOf(e);
      const call = e.op ? `${tree.callOf.get(e.op.name)}()` : e.helper.call ? page.calls.typescript : page.calls.typescript.replace(/\(.*$/s, '()');
      const summary = e.op ? firstSentence(e.op.doc ?? '') : e.helper.summary;
      md.push(`- [\`${call}\`](/${page.slug}/) (${page.title}): ${summary}`);
      site.push('<div class="caitlyn-api-op">', '', `[${page.title}](/${page.slug}/) <code class="caitlyn-api-op-path">${call}</code>`, '', `<span class="caitlyn-param-doc">${summary}</span>`, '', '</div>', '');
      if (e.op) for (const [wname, w] of Object.entries(e.op.shape.traits?.[W] ?? {})) waiters.push({ ns: e.op.namespace, op: e.op, page, name: wname, doc: oneLine(w.documentation ?? '') });
    }
    md.push('');
    site.push('</div>', '');
  });
  const tail = [];
  if (waiters.length) {
    tail.push('## Waiters', '', 'A waiter reads a resource until it reaches the state you are waiting for, backing off between reads, and returns it; it raises a `WaiterError` when the resource reaches a state it can never leave, or the wait runs out of time.', '');
    tail.push('| Waiter | Reads | Waits until |', '| --- | --- | --- |');
    for (const w of waiters) {
      const m = `waitUntil${w.name}`;
      tail.push(`| \`caitlyn.${namespacePath('typescript', w.ns)}.${m}\` (Python \`${namespacePath('python', w.ns)}.${names.python(m)}\`, Go \`${namespacePath('go', w.ns)}.${names.go(m)}\`, Rust \`${namespacePath('rust', w.ns)}.${names.rust(m)}\`) | [${w.op.name}](/${w.page.slug}/) | ${cell(w.doc)} |`);
    }
    tail.push('');
  }
  tail.push(
    '## Errors and retries',
    '',
    'A failed call raises the error class for its HTTP status, carrying the error\'s `code`, `detail` and `requestId` ([Errors](/errors/)); each code has its own page under Error codes. A call that is safe to repeat is retried on 429, 503 and connection failures, with backoff ([Retries](/retries/)). A stream resumes from the last event it received ([Streaming](/streaming/)), and a list is paged through for you ([Pagination](/pagination/)).',
    '',
  );
  return { body: [...md, ...tail].join('\n'), siteBody: [...site, ...tail].join('\n') };
}

export { plural };
