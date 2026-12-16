// Each page's meta description: the snippet a search result shows under the page's title. Every one is
// DESCRIPTION_MIN to DESCRIPTION_MAX characters (110 to 160; docs/kit/src/seo/sitemap.mjs), and scripts/docs-build.mjs
// fails on any other, but for the pages in SHORT_DESCRIPTIONS.
//
// - A hand-written page's is its front matter's `description`, written for the page: what it helps someone do. It is
//   the page's own, not its first paragraph, and stays out of the Markdown copy, whose front matter is the
//   knowledge-base fields alone (scripts/docs-guides.mjs readPages).
// - A generated page's is a template around the one line the model, the CLI or the build says the thing does: the
//   operation's summary, the type's, the error code's meaning. A template shortens by its own shorter forms (the
//   languages, then its closing phrase, then a shorter lead such as the operation's name for a long path), and never
//   pads from the page's next sentences, which are boilerplate on most pages. Every form with the whole line is tried
//   before any with a cut one: only when no form fits the line whole is it cut, at a clause (cuts), longest first, and
//   the model's summary is then one to tighten.
// - The few generated pages with no line of their own to build on (the overviews, the Changelog, the CLI's indexes)
//   have theirs written here, in GENERATED_DESCRIPTIONS.
import { DESCRIPTION_MAX, DESCRIPTION_MIN, descriptionProblem, fitDescription, sentences } from '../docs/kit/src/seo/sitemap.mjs';
import { lineProblems } from './docs-wording.mjs';
import { ERROR_CODES, ROUTING_CODES } from '../docs/error-codes.mjs';

const LANGUAGES = 'TypeScript, Python, Go and Rust';

/** Markdown as the plain text a search result shows: links as their text, no emphasis marks, one line. Code keeps
 * its own characters (a bare `*`, `partially_indexed`). Code that starts with a lower-case letter (a value, a member,
 * an event: `published`, `snapshot`, `detail`) or ends in a colon (`event:`) keeps quotes, because without them it
 * reads as a word of the sentence and can say the opposite ("it is published again" for "its status is `published`
 * again") or not read at all ("the data of snapshot"). A name with a capital (If-Match, NotSupportedByServer) reads
 * as a name without them. */
export const plain = (md) => {
  const code = [];
  return String(md ?? '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/`([^`]*)`/g, (_, c) => `\u0000${code.push(/^[a-z]|:$/.test(c) ? `"${c}"` : c) - 1}\u0000`)
    .replace(/\*/g, '')
    .replace(/(^|[^\w])_([^_]+)_(?!\w)/g, '$1$2')
    .replace(/\u0000(\d+)\u0000/g, (_, i) => code[Number(i)])
    .replace(/\\</g, '<')
    .replace(/\s+/g, ' ')
    .trim();
};

/** Markdown's sentences as plain text. They are found in the Markdown, where a sentence that starts with code still
 * starts with its backtick ("… and its ETag. `version` is …"). */
export const plainSentences = (md) => sentences(String(md ?? '')).map(plain).filter(Boolean);

/** The first sentence of `text`, as plain text. */
export const firstSentence = (text) => plainSentences(text)[0] ?? '';

/** The sentences at the start of `list` that come to at most `max` characters, joined; '' when the first is longer. */
const within = (list, max) => {
  let out = '';
  for (const s of list) {
    const next = out ? `${out} ${s}` : s;
    if ([...next].length > max) break;
    out = next;
  }
  return out;
};

/**
 * A summary as a description carries it: its first sentence, without the procedural notes the reference rows already
 * give ("; If-Match is required.", "Open: new values may be added.", "(preview)"), ending with a full stop.
 */
export function summaryLine(doc) {
  const text = String(doc ?? '').replace(/\s*Open: new values may be added\./g, '');
  const s = firstSentence(text)
    .replace(/;\s*"?If-Match"? is (?:required|optional)(?=\.$)/, '')
    .replace(/\s*\((?:preview|experimental)\)\.?$/i, '')
    .trim();
  if (!s) return '';
  // A sentence that opens with code keeps the code as written: `unattended_run.progress_changed`, never "Unattended_run…"
  const capital = /^\s*`/.test(text) ? s : s.charAt(0).toUpperCase() + s.slice(1);
  return /[.!?]$/.test(capital) ? capital : `${capital}.`;
}

/**
 * A line made shorter, for a line too long for any form: first without its asides in brackets ("says both what its
 * content is (its checksum, size and type) and where …"), then cut at each clause, longest first ("Gets the organisation
 * the workspace belongs to: its name, …" gives "Gets the organisation the workspace belongs to."). A clause ends before
 * a colon, a semicolon, or ", such as", ", for example", ", so" or ", not"; never at a plain comma, which in these
 * lines usually starts a list. It may end before a bracket ("The SDKs raise NotSupportedByServer for it (Go …),
 * naming …"), unless what follows the bracket offers other choices, which the cut would hide ("set its runAs (…), make
 * the version able to run unattended, or publish a live version"). A cut is kept only when it is still a whole
 * sentence: one that does not end on a word that needs more after it ("its", "and", "the" …).
 */
const DANGLING = /\b(?:a|an|and|but|its|nor|of|or|the|their)\.$/i;
// A bracket at the end of a sentence may complete the word before it ("a webhook trigger's signing secret now (an email
// trigger's address, when there are email triggers)"): without it, that word dangles
const NEEDS_BRACKET = /\b(?:now|then|yet|also|too|only|still|as|with|for|to|by|from|in|on|at)$/i;
const afterBracket = (l, at) => {
  let depth = 0;
  for (let i = at + 1; i < l.length; i += 1) {
    if (l[i] === '(') depth += 1;
    if (l[i] === ')' && --depth === 0) return l.slice(i + 1);
  }
  return '';
};
/** Whether every bracket `text` opens, it also closes: a cut never leaves one open. */
const balanced = (text) => {
  let depth = 0;
  for (const ch of text) {
    if (ch === '(') depth += 1;
    if (ch === ')' && --depth < 0) return false;
  }
  return depth === 0;
};

/** Every place `line` can be cut to a shorter whole sentence (clauses and asideCuts), longest first. */
let cutting = true;
/** `fn`'s result with every template's line kept whole (cuts gives none): what the template gives when no cut is
 * allowed. The tests compare it with the real one, so a cut is never chosen while a whole form fits. */
export const withoutCuts = (fn) => {
  cutting = false;
  try {
    return fn();
  } finally {
    cutting = true;
  }
};
export const cuts = (line) => (!cutting ? [] : [...new Set([...clauses(line), ...asideCuts(line)])].filter(balanced).sort((x, y) => [...y].length - [...x].length));

export function clauses(line) {
  // Only an aside's bracket, after a space: the brackets of code (send(), caitlyn.list()) are the code's own
  // A bracket may go when the word before it does not need it; a cut there also may not hide an "or" after it
  const strippable = (l, at) => !(/^\s*\.?\s*$/.test(afterBracket(l, at)) && NEEDS_BRACKET.test(l.slice(0, at)));
  // An aside (", not the triggers,") that closes with a comma and goes on is mid-sentence: cutting at it would drop
  // the rest of the sentence ("Lists the runs, not the triggers, that the caller may see." is not "Lists the runs.")
  const midSentence = (l, m) => /^, (?:such as|for example|so|not) $/.test(m[0]) && /, \S/.test(l.slice(m.index + m[0].length));
  const cut = (l) =>
    [...l.matchAll(/: |; | \(|, (?:such as|for example|so|not) /g)]
      .filter((m) => !midSentence(l, m))
      .filter((m) => m[0] !== ' (' || (strippable(l, m.index) && !/\bor\b/.test(afterBracket(l, m.index))))
      .map((m) => m.index)
      .reverse()
      .filter((at) => at > 0)
      .map((at) => `${l.slice(0, at).replace(/,$/, '')}.`);
  let bare = line;
  for (let m = / \([^()]*\)/.exec(bare); m; m = / \([^()]*\)/.exec(bare)) {
    if (!strippable(bare, m.index)) break;
    bare = bare.slice(0, m.index) + bare.slice(m.index + m[0].length);
  }
  return [...new Set([...(bare !== line && !/ \([^()]*\)/.test(bare) ? [bare] : []), ...cut(line), ...cut(bare)])]
    .filter((c) => c.split(' ').length > 2 && !DANGLING.test(c))
    .sort((x, y) => y.length - x.length);
}

/** `line` as a description on its own, when it is one: a summary already 110 to 160 characters long that names the
 * page's subject (its operation, code, type or command, what people search for) stands as it is rather than being
 * cut to fit a template. One that does not name it never stands alone: the name-as-subject form and a clean cut come
 * first. */
const alone = (line, name) => (line && line.includes(name) && !descriptionProblem(line) ? [line] : []);

// The verbs a CLI command's own line opens with ("List knowledge bases", "Sign in"), which thirdPerson turns into its
// command's ("caitlyn kb list lists …"). A closed list: a line that opens with anything else ("Low-level building
// blocks", "Work with documents") has no such form.
const IRREGULAR = { be: 'is', do: 'does', echo: 'echoes', go: 'goes', have: 'has', undo: 'undoes' };
const VERBS = new Set([
  'add', 'archive', 'call', 'cancel', 'change', 'check', 'clear', 'close', 'compare', 'configure', 'copy', 'create',
  'delete', 'disable', 'download', 'edit', 'enable', 'estimate', 'fill', 'follow', 'generate', 'get', 'help', 'install',
  'keep', 'link', 'list', 'log', 'make', 'move', 'open', 'pause', 'print', 'process', 'publish', 'read', 'remove',
  'rename', 'replace', 'report', 'reprocess', 'reserve', 'reset', 'resolve', 'restore', 'resume', 'retry', 'rotate',
  'run', 'save', 'say', 'search', 'send', 'set', 'show', 'sign', 'start', 'stop', 'switch', 'take', 'talk', 'try',
  'turn', 'update', 'upload', 'wait', 'watch', 'write', ...Object.keys(IRREGULAR),
]);
/** A CLI command's imperative line as the command's own, lower-cased to follow it: "Add Caitlyn to …" gives "adds
 * Caitlyn to …", "Undo the …" "undoes the …". undefined when the line does not open with a verb VERBS knows. */
export function thirdPerson(line) {
  const m = /^([A-Z][a-z]+)\b(.*)$/s.exec(line ?? '');
  const verb = m?.[1].toLowerCase();
  if (!verb || !VERBS.has(verb)) return undefined;
  const said = IRREGULAR[verb] ?? (/(?:s|sh|ch|x|z)$/.test(verb) ? `${verb}es` : /[^aeiou]y$/.test(verb) ? `${verb.slice(0, -1)}ies` : `${verb}s`);
  return said + m[2];
}

// The words a summary may open with that are lower-cased to follow a name or a colon ("ListModels lists …", "the
// ALREADY_EXISTS error in the Caitlyn API: a name …"). A closed list, of the openers the model, the error texts and the
// helpers use: articles, question words and the like, the verbs an operation's summary opens with, and the common
// nouns a type's opens with. Anything else, a product or a name (Mixpanel, Slack, SharePoint, Caitlyn), stays as written.
const OPENERS = new Set(
  `A An The One How What Why Whether Where Who Whose Which When Each Every Some Any No None This That These Those Its
  Their All Only Something Nothing Too Many Most More Both Either Another Other Such If Longer Free Existing Named
  Untyped Native Structured Spoken Field-level Low-level Cancelling Pausing
  Adds Annotates Archives Cancels Changes Checks Compares Configures Contains Counts Creates Defines Deletes Delivers
  Describes Designates Edits Estimates Fills Follows Gets Gives Indicates Keeps Lists Makes Marks Points Processes
  Provides Publishes Redirects Removes Renames Renews Replaces Reports Represents Reserves Resets Resolves Restores
  Returns Rotates Saves Sends Sets Specifies Starts Stops Streams Switches Watches Works
  Adjustments Agent Agents Agents' Artefacts Background Capabilities Chat Citations Cloud Conversations Document
  Documents Documents' Email Enrichments Event Files File Filter Folders Form Groups Guardrails Guidance Headers Images
  Ingestion Items Jobs Knowledge Lines Memory Messages Metadata Models Operations Origins People's Phase Policy Problem
  Reasoning Role Roles' Search Seconds Set Signature Start Structure Text Tool Transcripts Triggers Unattended Values
  Voice Web Work Workspace`.split(/\s+/),
);
/** `text` with its first word lower-cased to follow a name or a colon, when that word is one of OPENERS. */
export const lowerFirst = (text) => {
  const word = /^[^\s,.:;]+/.exec(text ?? '')?.[0];
  return word && OPENERS.has(word) ? text.charAt(0).toLowerCase() + text.slice(1) : text;
};

// ---------------------------------------------------------------------------------------------------- templates

/** The first form that fits and that the build would take: no dash, one colon at most, the public wording. */
const fitting = (forms) => fitDescription(forms, { accept: (t) => !styleProblems(t).length });

/**
 * An operation in the SDK reference: "ListModels in the Caitlyn SDKs for TypeScript, Python, Go and Rust. Lists the
 * models an agent can use, with the settings each one accepts." It leads with the operation's name, which each SDK's
 * method is named after and a developer searches for (the method itself is spelt four ways).
 *   - Too short, it adds what else the page has.
 *   - Too long, it says "the Caitlyn SDKs" without the languages; then the name becomes the summary's subject
 *     ("ArchiveAgentVersion archives a published version: …"); only when no form fits the summary whole is it made
 *     shorter (cuts).
 */
export function sdkOperationDescription(name, summary) {
  const line = summaryLine(summary);
  const branded = (l) => [
    `${name} in the Caitlyn SDKs for ${LANGUAGES}. ${l}`,
    `${name} in the Caitlyn SDKs for ${LANGUAGES}. ${l} Parameters, response and errors.`,
    `${name} in the Caitlyn SDKs. ${l}`,
  ];
  // The whole summary in any form before a cut one: Caitlyn named first, then the operation as the summary's subject
  return fitting([
    ...branded(line),
    `${name} ${lowerFirst(line)}`,
    ...alone(line, name),
    ...cuts(line).flatMap(branded),
  ]);
}

/**
 * An operation in the HTTP API's reference: "PATCH /api/v3/agents/{agentId} in the Caitlyn HTTP API. Changes an agent's
 * name, description or avatar. Request, response and errors." It leads with the method and path, which a developer
 * calling the API over HTTP searches for, and which sets it apart from the SDK reference's page.
 *   - Too long, it leaves out the closing phrase, then names the operation in place of a long path; only when no form
 *     fits the summary whole is it made shorter (cuts). (The SDK reference's "ListModels lists …" form would give both pages one description.)
 */
export function apiOperationDescription({ method, path, name }, summary) {
  const line = summaryLine(summary);
  const forms = (l) => [
    `${method} ${path} in the Caitlyn HTTP API. ${l} Request, response and errors.`,
    `${method} ${path} in the Caitlyn HTTP API. ${l}`,
    `${name} in the Caitlyn HTTP API. ${l} Request, response and errors.`,
    `${name} in the Caitlyn HTTP API. ${l}`,
  ];
  // The method and path lead wherever they can, the operation's name only where nothing with them fits (a long
  // path); the operation's name as the summary's subject is the SDK reference's form, so never here
  const withPath = (l) => forms(l).slice(0, 2);
  const withName = (l) => forms(l).slice(2);
  // The whole summary beside the method and path, then beside the operation's name, before any cut one
  return fitting([
    ...withPath(line),
    ...withName(line),
    `${method} ${path} ${lowerFirst(line)}`,
    ...cuts(line).flatMap((c) => [...withPath(c), ...withName(c)]),
  ]);
}

/**
 * An error code's page: what it means and what to do, from docs/error-codes.mjs, in one of two forms: "The
 * ALREADY_EXISTS error in the Caitlyn API: <what it means> <what to do>", or, only when that cannot fit with what to
 * do (or what it means has a colon of its own), "ALREADY_EXISTS means <what it means> <what to do>".
 *   - Every one says what to do when it can: a shorter meaning (its first sentences, then its first clause) with the
 *     first sentence of what to do comes before the whole meaning without it.
 *   - What to do is whole sentences, or its first sentence cut at a clause.
 */
export function errorDescription(code, { meaning, action }) {
  const means = plainSentences(meaning).map((s, i) => (i ? s : lowerFirst(s)));
  const fix = plainSentences(action);
  const meanings = [...new Set([...means.map((_, i) => means.slice(0, means.length - i).join(' ')), ...clauses(means[0] ?? '')])];
  const branded = (m) => `The ${code} error in the Caitlyn API: ${m}`;
  const plainLead = (m) => `${code} means ${m}`;
  // What to do in whole sentences, or else its first sentence cut at a clause
  const wholeFix = (lead) => {
    const f = within(fix, DESCRIPTION_MAX - [...lead].length - 1);
    return f ? [`${lead} ${f}`] : [];
  };
  const cutFix = (lead) => {
    const left = DESCRIPTION_MAX - [...lead].length - 1;
    const f = cuts(fix[0] ?? '').find((c) => [...c].length <= left);
    return f ? [`${lead} ${f}`] : [];
  };
  // By meaning: the whole of it with what to do, under either lead, before a shorter one, which can leave out the
  // point ("the request names an agent", without "that does not exist"); and for each meaning, what to do whole
  // before cut
  return fitting([
    ...meanings.flatMap((m) => [...wholeFix(branded(m)), ...wholeFix(plainLead(m)), ...cutFix(branded(m)), ...cutFix(plainLead(m))]),
    ...meanings.flatMap((m) => [branded(m), plainLead(m)]),
  ]);
}

const TYPE_PARTS = { enum: 'values', intEnum: 'values', union: 'events' };
// What the page says of each, for a type whose summary is short
const TYPE_PARTS_LONG = { members: 'members and their types', values: 'values and what each means', events: 'events and the data each carries' };
/**
 * A type's page in the SDK reference: "The Citation type in the Caitlyn SDKs and HTTP API: a passage the answer cites.
 * Its members, and the operations that use it." A type is the same in both, so it names both.
 *   - Too short, it says more of what the page lists.
 *   - Too long, it leaves out what the page lists, then takes the name as the line's subject ("Job, a type in …, is
 *     …"); only when no form fits the line whole is it made shorter (cuts).
 */
/** A type's line cut at a comma that opens an aside (", which …", ", each …", ", on …"), for a line with no other clause
 * to cut at: "the data of "unattended_run.status_changed", on the run's stream and the workspace stream alike." gives
 * "the data of "unattended_run.status_changed"." Longest first; never at a comma of a list ("A, B and C"). */
const asideCuts = (line) =>
  [...line.matchAll(/, (?=(?:which|who|whose|where|when|each|on|in|for|with|from|by|as|including)\b)/g)]
    .filter((m) => balanced(line.slice(0, m.index)))
    .map((m) => `${line.slice(0, m.index)}.`)
    .filter((c) => c.split(' ').length > 2 && !DANGLING.test(c))
    .reverse();

/** Whether a type's line reads oddly after "X, a type …, is" ("is whose access …"): one with a colon that opens with
 * why, whose, how and the like. Such a line takes the lead form with a cut before the subject form with it whole. */
export const readsOddAsSubject = (line) => /: /.test(line) && /^(?:why|whose|how|where|when|whether|which|the data of)\b/i.test(lowerFirst(line));

export function typeDescription(name, { kind, doc, used }) {
  const own = summaryLine(doc);
  const line = lowerFirst(own);
  const parts = TYPE_PARTS[kind] ?? 'members';
  const tail = (what) => (used ? `Its ${what}, and the operations that use it.` : `Its ${what}.`);
  // "The Job type in the Caitlyn SDKs and HTTP API: work running …"; a line with a colon of its own takes the name as
  // its subject instead, so the description has one colon: "IngestionBatch, a type in the Caitlyn SDKs and HTTP API,
  // is an ingestion batch: a planned set …". A model type is the same in the SDKs and the HTTP API, so it names both.
  const where = 'the Caitlyn SDKs and HTTP API';
  const subject = (l) => `${name}, a type in ${where}, is ${l}`;
  const lead = (l) => (/: /.test(l) ? subject(l) : `The ${name} type in ${where}: ${l}`);
  const withTails = (l) => [`${lead(l)} ${tail(parts)}`, `${lead(l)} ${tail(TYPE_PARTS_LONG[parts])}`, lead(l)];
  // The lead with a line cut at a clause before the name as the line's subject, which reads oddly after "is" for a
  // line that opens with "why", "whose" or "the data of"
  const odd = readsOddAsSubject(line);
  // The whole line in every form (the lead, then the name as its subject) before a cut one
  const subjects = (l) => [`${subject(l)} ${tail(parts)}`, `${subject(l)} ${tail(TYPE_PARTS_LONG[parts])}`, subject(l)];
  // and for such a line, a cut without its colon before one with it, which takes the name as its subject too
  const lineCuts = odd ? [...cuts(line).filter((c) => !/: /.test(c)), ...cuts(line).filter((c) => /: /.test(c))] : cuts(line);
  return fitting([
    ...(odd ? [] : [...withTails(line), ...(/: /.test(line) ? [] : subjects(line))]),
    ...lineCuts.flatMap(withTails),
    ...(odd ? withTails(line) : []),
    subject(line),
  ]);
}

/**
 * A helper's page (a call the SDKs make for you, such as syncing a folder): "Sync a folder in the Caitlyn SDKs for
 * TypeScript, Python, Go and Rust. Keeps a folder of a knowledge base in step with …", led by its title, which names the
 * job; its call is spelt differently in each SDK. Shortened as an operation's is.
 */
export function helperDescription(title, summary) {
  const line = summaryLine(summary);
  return fitting([
    `${title} in the Caitlyn SDKs for ${LANGUAGES}. ${line}`,
    `${title} in the Caitlyn SDKs for ${LANGUAGES}. ${line} Its calls in each language, and the operations it makes.`,
    `${title} in the Caitlyn SDKs. ${line}`,
    ...alone(line, title),
    // A line too long for the whole closing phrase and too short without it takes its first part
    `${title} in the Caitlyn SDKs for ${LANGUAGES}. ${line} Its calls in each language.`,
  ]);
}

/** An SDK types page (Handles, Scopes, Streams…): its title and the first sentence of its lead. */
export function sdkTypesDescription(title, lead) {
  const line = summaryLine(lead);
  return fitting([
    `${title} in the Caitlyn SDKs for ${LANGUAGES}. ${line}`,
    `${title} in the Caitlyn SDKs for ${LANGUAGES}. ${line} Each type in each language, and the calls that return it.`,
    `${title} in the Caitlyn SDKs. ${line}`,
    ...alone(line, title),
    `${title} in the Caitlyn SDKs for ${LANGUAGES}. ${line} Each type in each language.`,
  ]);
}

/**
 * A page of the CLI's command reference: "caitlyn agents draft save in the Caitlyn CLI. Saves the draft as a new named
 * version, without changing live. Its arguments, flags, examples and exit codes." It leads with the command, which is
 * what someone at a terminal searches for. `sections` are the page's ## headings.
 *   - A command says what it does in its operation's words (`operationSummary`) first when it is that operation's one
 *     command (`shared` false). An operation several commands make (CompareAgentVersions, for the draft's, live's and
 *     a saved version's compare) may say more than any one of them does, so there the CLI's own line comes first,
 *     and the operation's only when the CLI's is too thin to fit ("Compare versions").
 *   - A command group never borrows an operation's line: it says what the group is, and what its commands are
 *     (`commands`, each { name, summary }).
 *   - Too long, it leaves out what the page has; then a command (never a group) becomes the line's subject ("caitlyn kb
 *     list lists …"); only when no form fits a line whole is it cut at a clause.
 */
// Under this many characters, a shared command's own line says less than its operation's
const THIN_CLI_LINE = 30;

export function cliCommandDescription({ command, summary, operationSummary, shared = false, sections = [], group = false, commands = [] }) {
  const subs = commands.length ? commands.map((c) => c.name) : sections.filter((s) => /^[a-z][\w-]*$/.test(s));
  const list = subs.length > 1 ? `${subs.slice(0, -1).join(', ')} and ${subs.at(-1)}` : subs[0];
  const has = [['Arguments', 'arguments'], ['Flags', 'flags'], ['Examples', 'examples'], ['Exit codes', 'exit codes']].filter(([h]) => sections.includes(h)).map(([, w]) => w);
  // A group of one command says what that command does: "Its one command, content, links to a document's bytes."
  const only = subs.length === 1 && thirdPerson(summaryLine(commands[0]?.summary ?? '').replace(/\.$/, ''));
  const tails = group
    ? subs.length
      ? [
          ...(only ? [`Its one command, ${list}, ${only}.`] : []),
          subs.length === 1 ? `Its one command is ${list}.` : `Its commands are ${list}.`,
          subs.length === 1 ? `Its one command, ${list}, with its flags and examples.` : `Its commands, ${list}, each with its flags and examples.`,
          `Its ${subs.length === 1 ? 'command' : `${subs.length} commands`}, each with its flags and examples.`,
        ]
      : []
    : has.length
      ? [`Its ${has.length > 1 ? `${has.slice(0, -1).join(', ')} and ${has.at(-1)}` : has[0]}.`]
      : [];
  const forms = (line) => [...tails.map((t) => `${command} in the Caitlyn CLI. ${line} ${t}`), `${command} in the Caitlyn CLI. ${line}`];
  const opLine = group ? '' : summaryLine(operationSummary);
  const cliLine = summaryLine(summary);
  const said = thirdPerson(cliLine);
  // The command as its line's subject, with the line whole, before a cut one. A group is never the subject of
  // one command's verb ("caitlyn mcp adds …"): it is a group of commands
  const subject = (l) => (group ? [] : [l]);
  // A line's forms: whole, then the command as its subject (the line whole), then cut
  const op = opLine ? [...forms(opLine), ...subject(`${command} ${lowerFirst(opLine)}`), ...cuts(opLine).flatMap(forms)] : [];
  const own = [...forms(cliLine), ...(said ? subject(`${command} ${said}`) : []), ...cuts(cliLine).flatMap(forms)];
  // A command that shares its operation says what it does in its own line, unless that line is too thin to say more
  // than the operation's ("Publish a version", "Compare versions"). A thin line still comes first when the operation
  // covers several things and the command one of them: "Watch a document", of "Watches a knowledge base, or one
  // document, folder or batch in it".
  const general = /\bor\b/.test((opLine ?? '').split(': ')[0]);
  const ownFirst = shared && ([...cliLine].length >= THIN_CLI_LINE || general);
  // The first line's forms, then the other's, which is a fallback like a cut: withoutCuts leaves it out
  const [first, other] = ownFirst || !opLine ? [own, op] : [op, own];
  return fitting([...first, ...(cutting ? other : []), ...alone(cliLine, command)]);
}

/**
 * The generated pages that have no one line of their own to build a description on, by address: the references'
 * overviews, the Changelog and the CLI's indexes. Each is written for the page, as a hand-written page's is.
 */
export const GENERATED_DESCRIPTIONS = {
  sdk: 'Install the Caitlyn SDKs for TypeScript, Python, Go and Rust, create a client, and find every operation and helper by what it acts on.',
  api: 'Every operation of the Caitlyn v3 HTTP API by resource, with its method and path, how to authenticate, and the OpenAPI document to download.',
  changelog: 'Every release of the Caitlyn SDKs and the v3 API, newest first: what changed, what broke and which pages each change touches, with Atom feeds to follow.',
  'cli/reference': 'Every command in the Caitlyn CLI, grouped as the CLI groups them: what each one does, its arguments and flags, its examples and its exit codes.',
  'cli/exit-codes': 'The exit codes every Caitlyn CLI command ends with and what each means. They never change meaning, so a script, CI job or AI agent can branch on them.',
  'cli/errors': 'Every error code a Caitlyn CLI command can return, with the exit code it ends with and the command the CLI suggests you run next.',
};

/**
 * The pages whose description may be shorter than DESCRIPTION_MIN, by address, each with the reason. Only a generated
 * page whose own line is genuinely one short line belongs here; a hand-written page's description is written to
 * length. Keep this list as short as it can be.
 */
export const SHORT_DESCRIPTIONS = {};

/**
 * The problems with a page's description (empty when there are none): its length, unless SHORT_DESCRIPTIONS lists the
 * page (and then only past the maximum), em dashes, and the public-wording check.
 */
export function descriptionProblems(slug, text) {
  const short = Object.hasOwn(SHORT_DESCRIPTIONS, slug);
  const length = descriptionProblem(text, short ? { min: 1 } : {});
  return [...(length ? [length] : []), ...styleProblems(text)];
}

/** What is wrong with a description apart from its length: a dash, two colons, or the public wording. */
function styleProblems(text) {
  const problems = [];
  if (/[—–]/.test(text ?? '')) problems.push(`its meta description has a dash; use a colon, a comma or a full stop: "${text}"`);
  if ((text ?? '').split(': ').length > 2) problems.push(`its meta description has more than one colon; make one of them a full stop or a comma: "${text}"`);
  for (const p of lineProblems(text ?? '', { prose: true })) problems.push(`its meta description: ${p}`);
  return problems;
}

/**
 * A hand-written page's own `description` (its front matter): it must have one, written to length, and as YAML reads it:
 * a description with ": " or " #" in it is in double quotes. `markdown` is the page's file, to read the line as written.
 */
export function handWrittenDescriptionProblems(description, markdown) {
  if (description === undefined || (Array.isArray(description) && !description.length)) return [`no description in the front matter: write one of ${DESCRIPTION_MIN} to ${DESCRIPTION_MAX} characters saying what the page helps someone do`];
  if (typeof description !== 'string') return ['the description in the front matter is not text'];
  const raw = /^description:\s*(.*)$/m.exec(markdown)?.[1] ?? '';
  if (!/^".*"$/.test(raw) && /: | #|^["'[{>|&*!%@`#?-]/.test(raw)) return ['the description has ": " or " #" in it, or starts with a YAML indicator (such as "#", "-" or "?"): put it in double quotes'];
  return descriptionProblems(null, description);
}

/** The command rows of a CLI group's page ("| [`caitlyn core documents content`](…) | Link to a document's bytes |"), as
 * { name, summary }: each command's last word and its own line. */
const headings = (body) => [...String(body ?? '').matchAll(/^## (.+)$/gm)].map((m) => m[1].trim());
/** Whether a CLI page is a command group's: its page has a section per command (## list); a command's has Arguments,
 * Flags and the rest. */
export const isCliGroup = (p) => headings(p.body).some((s) => /^[a-z][\w-]*$/.test(s));
const commandRows = (body) => [...String(body ?? '').matchAll(/^\| \[`caitlyn ([^`]+)`\]\([^)]*\) \| (.+?) \|$/gm)].map((m) => ({ name: m[1].split(' ').at(-1), summary: m[2] }));

/**
 * A page's meta description, as scripts/docs-build.mjs assembles its pages: a hand-written page's own; a generated
 * page's from its template; undefined for a page this knows no way to describe (which the build's check names).
 * `opDocs` maps each operation's name to the model's documentation of it; `cliHomes` each operation to the number of
 * CLI commands that make it (describePages counts them).
 */
export function pageDescription(p, { opDocs, cliHomes = new Map() }) {
  if (p.handWritten) return p.description;
  if (Object.hasOwn(GENERATED_DESCRIPTIONS, p.slug)) return GENERATED_DESCRIPTIONS[p.slug];
  const opName = p.operation?.name ?? (p.removed ? p.subtitle : undefined);
  const code = ERROR_CODES[p.title] ?? ROUTING_CODES[p.title];
  if (p.kind === 'errors' && code) return errorDescription(p.title, code);
  if (p.kind === 'types' && p.about) return typeDescription(p.title, { kind: p.about.kind, doc: p.about.doc, used: (p.metadata.operations ?? []).length > 0 });
  if (p.kind === 'api' && p.operation?.http) return apiOperationDescription({ ...p.operation.http, name: p.operation.name }, opDocs.get(p.operation.name));
  if (p.kind === 'reference' && opName) return sdkOperationDescription(opName, opDocs.get(opName));
  if (p.kind === 'reference' && p.helper) return helperDescription(p.title, p.about?.summary);
  if (p.kind === 'reference' && p.group === 'sdk-types') return sdkTypesDescription(p.title, p.about?.lead);
  if (p.kind === 'cli' && p.cliPath) {
    const sections = headings(p.body);
    const group = isCliGroup(p);
    const ops = p.metadata.operations ?? [];
    const one = !group && ops.length === 1;
    return cliCommandDescription({
      command: p.title,
      summary: p.about?.summary,
      operationSummary: one ? opDocs.get(ops[0]) : undefined,
      shared: one && (cliHomes.get(ops[0]) ?? 1) > 1,
      sections,
      group,
      commands: group ? commandRows(p.body) : [],
    });
  }
  return undefined;
}

/**
 * Gives every page its description (`p.description`) and returns what is wrong, as [{ where, problem }]: a generated
 * page's description that breaks descriptionProblems, and a description another page already has (a search engine
 * shows such pages as duplicates). A hand-written page's own was checked as it was read (scripts/docs-guides.mjs).
 */
export function describePages(pages, { opDocs }) {
  const cliHomes = new Map();
  for (const p of pages) {
    if (p.kind !== 'cli' || !p.cliPath || isCliGroup(p)) continue;
    for (const op of p.metadata?.operations ?? []) cliHomes.set(op, (cliHomes.get(op) ?? 0) + 1);
  }
  const problems = [];
  const seen = new Map();
  for (const p of pages) {
    p.description = pageDescription(p, { opDocs, cliHomes });
    const where = p.handWritten ? p.source : `${p.slug || 'index'} (generated)`;
    if (p.description && seen.has(p.description)) problems.push({ where, problem: `its meta description is also ${seen.get(p.description)}'s: "${p.description}"` });
    if (p.description) seen.set(p.description, where);
    if (p.handWritten) continue;
    for (const problem of descriptionProblems(p.slug, p.description)) problems.push({ where, problem });
  }
  return problems;
}
