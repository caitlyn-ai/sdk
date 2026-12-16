// Each page's meta description (scripts/docs-descriptions.mjs): a hand-written page's own, from its front matter, and a
// generated page's template around the thing's one line, 110 to 160 characters. scripts/docs-build.mjs checks every
// page's. Run: npm test (in docs/site).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ERROR_CODES, ROUTING_CODES } from '../../error-codes.mjs';
import { frontMatter } from '../../../scripts/docs-metadata.mjs';
import { readPages } from '../../../scripts/docs-guides.mjs';
import { loadCli } from '../../../scripts/docs-cli.mjs';
import { loadModel, operations } from '../../../scripts/docs-model.mjs';
import { modelDescriptionProblems, modelPages, report } from '../../../scripts/model-descriptions.mjs';
import {
  GENERATED_DESCRIPTIONS,
  SHORT_DESCRIPTIONS,
  apiOperationDescription,
  clauses,
  cliCommandDescription,
  cuts,
  readsOddAsSubject,
  withoutCuts,
  describePages,
  descriptionProblems,
  errorDescription,
  handWrittenDescriptionProblems,
  helperDescription,
  lowerFirst,
  pageDescription,
  plainSentences,
  sdkOperationDescription,
  summaryLine,
  thirdPerson,
  typeDescription,
} from '../../../scripts/docs-descriptions.mjs';

const length = (s) => [...s].length;
const fits = (s) => length(s) >= 110 && length(s) <= 160;

test('an SDK reference page leads with the operation, names the four SDKs, and carries the summary whole', () => {
  assert.equal(
    sdkOperationDescription('ListModels', 'Lists the models an agent can use, with the settings each one accepts.\n\nEach model lists its settings.'),
    'ListModels in the Caitlyn SDKs for TypeScript, Python, Go and Rust. Lists the models an agent can use, with the settings each one accepts.',
  );
  // Too short: it says what else the page has, never the page's next sentences
  assert.equal(sdkOperationDescription('CancelOperation', "Cancels an Operation's work. Cancelling is asynchronous."), "CancelOperation in the Caitlyn SDKs for TypeScript, Python, Go and Rust. Cancels an Operation's work. Parameters, response and errors.");
  // Too long: "the Caitlyn SDKs" without the languages, then the summary cut at a clause, still naming Caitlyn
  const docVersion = 'Adds new bytes to a document as a new version; ingestion continues after the response.';
  assert.equal(sdkOperationDescription('CreateDocumentVersion', docVersion), `CreateDocumentVersion in the Caitlyn SDKs. ${docVersion}`);
  // Too long for any form naming Caitlyn, the operation becomes the summary's subject, so the summary stays whole: a
  // summary is cut only when no form fits it whole
  const archive = 'Archives a published version: it is left out of ListAgentVersions unless asked for, and cannot be published until it is restored.';
  assert.equal(sdkOperationDescription('ArchiveAgentVersion', archive), `ArchiveAgentVersion a${archive.slice(1)}`);
  // Too long even then, it is cut at a clause, under the first form naming Caitlyn that fits
  const archiveLonger = `${archive.slice(0, -1)}, and its runs are kept for as long as the workspace keeps runs.`;
  assert.equal(sdkOperationDescription('ArchiveAgentVersion', archiveLonger), 'ArchiveAgentVersion in the Caitlyn SDKs for TypeScript, Python, Go and Rust. Archives a published version. Parameters, response and errors.');
  // The operation as its summary's subject, with the summary whole, comes before a cut one
  const long = 'Gets the organisation the workspace belongs to and every one of its settings and its whole register of initiatives in very full detail now';
  assert.equal(sdkOperationDescription('GetOrg', long), `GetOrg g${long.slice(1)}.`);
});

const opDoc = (name) => operations(loadModel()).find((o) => o.name === name).doc;

test('model:main stops a model whose summary is too short for its docs page, naming it, its summary and its length', () => {
  // model:main commits straight to main, so a summary of a few words would otherwise fail docs:build there
  // (scripts/model-descriptions.mjs, run by scripts/model-main.sh before its suites)
  const cli = loadCli();
  const ast = loadModel();
  const doc = (name, text) => {
    ast.shapes[`ai.caitlyn.v3#${name}`].traits['smithy.api#documentation'] = text;
  };
  doc('GetUpload', 'Gets it.');
  const problems = modelDescriptionProblems(ast, cli);
  assert.deepEqual(problems.map((p) => [p.page, p.name, p.summary, p.from]), [
    ['sdk/get-upload', 'GetUpload', 'Gets it.', "the app's Smithy model"],
    ['api/get-upload', 'GetUpload', 'Gets it.', "the app's Smithy model"],
  ]);
  for (const p of problems) assert.match(p.problem, /under 110/);
  const message = report(problems);
  assert.match(message, /^model-descriptions: 2 docs pages would get a meta description the docs build refuses/);
  assert.match(message, /\n  GetUpload \(\/sdk\/get-upload\/\): its summary is 8 characters, "Gets it\."\. Its meta description is \d+ characters, under 110: .*Lengthen the summary in the app's Smithy model\./);
  // Too long with no place to cut it, or with a dash: each named, with what to do about it. Never cut or padded to fit.
  const failing = (name, text) => {
    const a = loadModel();
    a.shapes[`ai.caitlyn.v3#${name}`].traits['smithy.api#documentation'] = text;
    return modelDescriptionProblems(a, cli);
  };
  const long = failing('UnattendedRunProgressChangedEvent', 'The progress of an unattended run that changed while it worked through every step of its task.');
  assert.deepEqual(long.map((p) => [p.page, p.name]), [['sdk/types/unattended-run-progress-changed-event', 'UnattendedRunProgressChangedEvent']]);
  assert.match(long[0].problem, /171 characters, over 160/);
  assert.match(report(long), /Shorten the summary, or end its first clause with a full stop, a colon or a semicolon/);
  const dash = failing('Job', 'Work running on a knowledge base \u2014 ingesting documents or filling in fields.');
  assert.deepEqual(dash.map((p) => p.name), ['Job']);
  assert.match(report(dash), /has a dash.*Use a colon, a comma or a full stop for the dash in the summary in the app's Smithy model\./);
  // A CLI command its operation makes reports the operation's summary, which its description is built on, so the
  // advice is about that line: a long DeleteAgent summary says to shorten it, not to lengthen the CLI's short line
  const longOp = failing('DeleteAgent', 'Deletes an agent with every version and every conversation it ever had and every share link and domain and live avatar that answers with it now');
  const cliDelete = longOp.find((p) => p.page.startsWith('cli/'));
  assert.ok(cliDelete, longOp.map((p) => p.page).join(', '));
  assert.match(cliDelete.name, /\(DeleteAgent\)$/);
  assert.match(cliDelete.summary, /^Deletes an agent with every version/);
  assert.match(report([cliDelete]), /\. Shorten the summary/);
  assert.doesNotMatch(report([cliDelete]), /Lengthen/);
  // A summary with two colons is cut at one, so the build takes it
  assert.deepEqual(failing('GetField', 'Gets a field: its name, its type: and its options.'), []);
  // A type's template names the four SDKs and the HTTP API, so even a line of two words reaches 110 and is no problem
  const typeAst = loadModel();
  typeAst.shapes['ai.caitlyn.v3#UploadStatus'].traits['smithy.api#documentation'] = 'A status.';
  assert.deepEqual(modelDescriptionProblems(typeAst, cli), []);
});

test('the model on main gives every generated page a description the build takes', () => {
  const { pages, problems } = modelPages(loadModel(), loadCli());
  assert.deepEqual(problems, []);
  // It lists every kind of generated page. That it lists the build's own pages, with the build's descriptions, is
  // checked by scripts/docs-build.mjs, which has both
  assert.deepEqual([...new Set(pages.map((p) => p.kind))].sort(), ['api', 'cli', 'errors', 'reference', 'types']);
  assert.ok(pages.some((p) => p.slug === 'api/list-knowledge-bases') && pages.some((p) => p.slug === 'sdk/list-knowledge-bases'));
});

test('no template cuts its line while a form with the line whole fits', () => {
  // Each generated page's description, from main's model and the CLI, against the one its template gives when no
  // cut is allowed: where that one fits, it is the page's. Error pages are left out: a shorter meaning with what to do
  // comes before the whole meaning without it, by design. A type line that reads oddly as the subject ("is whose
  // access …") takes the lead form with a cut first, also by design.
  const ast = loadModel();
  const opDocs = new Map(operations(ast).map((o) => [o.name, o.doc ?? '']));
  const { pages } = modelPages(ast, loadCli());
  const whole = withoutCuts(() => {
    const copies = pages.map((p) => ({ ...p }));
    describePages(copies, { opDocs });
    return new Map(copies.map((p) => [p.slug, p.description]));
  });
  let compared = 0;
  for (const p of pages) {
    if (p.kind === 'errors') continue;
    if (p.kind === 'types' && readsOddAsSubject(summaryLine(p.about?.doc ?? ''))) continue;
    const w = whole.get(p.slug);
    if (!w || descriptionProblems(p.slug, w).length) continue;
    compared += 1;
    assert.equal(p.description, w, `/${p.slug}/ is cut while a whole form fits`);
  }
  assert.ok(compared > 600, `${compared} pages compared`);
  // Each template on its own: a line that fits whole only with the name as its subject (or alone) is kept whole
  const sdkLine = 'Archives a published version: it is left out of ListAgentVersions unless asked for, and cannot be published until it is restored.';
  assert.equal(sdkOperationDescription('ArchiveAgentVersion', sdkLine), `ArchiveAgentVersion a${sdkLine.slice(1)}`);
  const typeLine = "A trigger's owner: the person whose access the trigger's runs start with, by their user ID.";
  assert.match(typeDescription('TriggerOwner', { kind: 'structure', doc: typeLine, used: true }), /, by their user ID\./);
  const cliLine = 'Lists the knowledge bases the caller may see, in every state, in a stable order that does not change between pages of the list';
  const cli = cliCommandDescription({ command: 'caitlyn knowledge-bases list', summary: 'List knowledge bases', operationSummary: cliLine, shared: false, sections: [], group: false, commands: [] });
  assert.ok(cli.includes('in a stable order that does not change between pages of the list'), cli);
  // An SDK summary that names its operation, too long with the name as its subject, stands alone before it is cut
  const named = 'Lists the knowledge bases the caller may see; ListKnowledgeBases pages through every one of them in a stable order, newest first, until none are left.';
  assert.equal(sdkOperationDescription('ListKnowledgeBases', named), named);
  // A shared command's own line (30 characters or more), too long after "in the Caitlyn CLI.", is kept whole with the
  // command as its subject before it is cut at its colon
  const ownLine = 'Watch one document in a knowledge base: a snapshot first, then each change to it as it happens, until stopped';
  const shared = cliCommandDescription({ command: 'caitlyn knowledge-bases documents watch', summary: ownLine, operationSummary: 'Watches a knowledge base, or one document, folder or batch in it.', shared: true, sections: ['Arguments', 'Flags', 'Examples', 'Exit codes'], group: false, commands: [] });
  assert.equal(shared, `caitlyn knowledge-bases documents watch w${ownLine.slice(1).replace(/^atch/, 'atches')}.`);
});

test('a cut never leaves a bracket open, and the longest cut comes first', () => {
  // ", which" inside the brackets is no place to cut: the cut would end inside them
  const line = 'An upload policy (one signature for the batch, which the caller keeps) that lets the caller upload every item, each as a form POST.';
  const cut = cuts(line);
  assert.equal(cut[0], 'An upload policy (one signature for the batch, which the caller keeps) that lets the caller upload every item.');
  assert.ok(!cut.some((c) => c.includes('(') && !c.includes(')')), cut.join(' | '));
  assert.deepEqual(cut.map((c) => c.length), cut.map((c) => c.length).sort((x, y) => y - x));
  // No generated page's description, from the model on main, leaves one open
  for (const p of modelPages(loadModel(), loadCli()).pages) {
    const opens = [...p.description].filter((c) => c === '(').length;
    assert.equal(opens, [...p.description].filter((c) => c === ')').length, `/${p.slug}/: ${p.description}`);
  }
});

test('a clause cut never drops the rest of a sentence an aside sits inside', () => {
  // ", not the triggers," closes and the sentence goes on: cutting there would say something else
  assert.deepEqual(clauses('Lists the runs, not the triggers, that the caller may see.'), []);
  assert.deepEqual(clauses("The request names an agent, such as the workspace's default agent, that is not in this workspace."), []);
  // At the end of a sentence it is a cut like any other
  assert.deepEqual(clauses('Lists the runs the caller may see, not the triggers that start them.'), ['Lists the runs the caller may see.']);
});

test('an HTTP API page leads with its method and path, and leaves the procedural notes to the page', () => {
  assert.equal(
    apiOperationDescription({ method: 'PATCH', path: '/api/v3/agents/{agentId}', name: 'UpdateAgent' }, "Changes an agent's name, description or avatar; `If-Match` is required."),
    "PATCH /api/v3/agents/{agentId} in the Caitlyn HTTP API. Changes an agent's name, description or avatar. Request, response and errors.",
  );
  // A long path gives way to the operation's name before the summary is touched; a value keeps its quotes
  const long = apiOperationDescription({ method: 'POST', path: '/api/v3/knowledge-bases/{knowledgeBaseId}/ingestion-batches/{batchId}/items:batchCreate', name: 'BatchCreateIngestionBatchItems' }, 'Adds up to 10,000 more items to a batch that is still `draft`, with a result for each.');
  assert.equal(long, 'BatchCreateIngestionBatchItems in the Caitlyn HTTP API. Adds up to 10,000 more items to a batch that is still "draft", with a result for each.');
  // Caitlyn named before the method and path become the summary's subject; never the name as the subject, which is
  // the SDK page's form
  const watch = 'Watches a conversation: the answer being written, if any, then every answer after it, until the caller closes the stream.';
  assert.equal(
    apiOperationDescription({ method: 'GET', path: '/api/v3/conversations/{conversationId}/stream', name: 'WatchConversation' }, watch),
    'GET /api/v3/conversations/{conversationId}/stream in the Caitlyn HTTP API. Watches a conversation. Request, response and errors.',
  );
});

test('a summary too long for any form is cut at a clause, never mid-phrase', () => {
  const org = 'Gets the organisation the workspace belongs to: its name, its primary workspace and, for a caller who can change the workspace, a summary of its Initiatives register.';
  assert.equal(sdkOperationDescription('GetOrganisation', org), 'GetOrganisation in the Caitlyn SDKs for TypeScript, Python, Go and Rust. Gets the organisation the workspace belongs to.');
  // An aside in brackets goes before a clause does; a cut at the bracket would hide "or neither", so there is none
  assert.deepEqual(clauses('An item says both what its content is (its checksum, size and type) and where to fetch it from, or neither.'), [
    'An item says both what its content is and where to fetch it from, or neither.',
  ]);
  assert.ok(!clauses('Fix what detail names: set its runAs (a role that can start runs), make it able to run unattended, or publish one.').includes('Fix what detail names: set its runAs.'));
  // A cut at a bracket that hides no other choice is a whole sentence
  assert.ok(clauses('The SDKs raise NotSupportedByServer for it (Go NotSupportedByServerError), naming the operation.').includes('The SDKs raise NotSupportedByServer for it.'));
  // A plain comma usually starts a list, so it is no place to cut; nor is a cut kept that ends on "its" or "and"
  assert.deepEqual(clauses('Gets one agent, its name, description and avatar.'), []);
  assert.deepEqual(clauses('Lists the agents and: their names; their versions.'), ['Lists the agents and: their names.']);
  // A bracket of code is the code's own, never an aside to strip
  assert.deepEqual(clauses('Returns what send() gives (a stream), for reading.'), ['Returns what send() gives, for reading.', 'Returns what send() gives.']);
  // A bracket that completes the word before it stays, so the word does not dangle ("… signing secret now.")
  const rotate = "Rotates what a trigger is reached with: a webhook trigger's signing secret now (an email trigger's address, when there are email triggers).";
  assert.deepEqual(clauses(rotate), ['Rotates what a trigger is reached with.']);
});

test('a word is lower-cased to follow a name only when it is a common opener, and a verb only when it is one', () => {
  assert.equal(lowerFirst('The data of a run.'), 'the data of a run.');
  assert.equal(lowerFirst('Lists the models.'), 'lists the models.');
  assert.equal(lowerFirst('Whether a field is kept.'), 'whether a field is kept.');
  // A name stays as written
  assert.equal(lowerFirst('Mixpanel settings, as read.'), 'Mixpanel settings, as read.');
  assert.equal(lowerFirst('Caitlyn support.'), 'Caitlyn support.');
  assert.equal(lowerFirst('SharePoint sites.'), 'SharePoint sites.');
  // Irregular verbs, and lines that open with no verb
  assert.equal(thirdPerson('Watch a batch'), 'watches a batch');
  assert.equal(thirdPerson('Copy a file'), 'copies a file');
  assert.equal(thirdPerson('Do the thing'), 'does the thing');
  assert.equal(thirdPerson('Go to the app'), 'goes to the app');
  assert.equal(thirdPerson('Undo the change'), 'undoes the change');
  assert.equal(thirdPerson('Echo the input'), 'echoes the input');
  assert.equal(thirdPerson('Have a look'), 'has a look');
  assert.equal(thirdPerson('Be quiet'), 'is quiet');
  for (const line of ['Work with documents', 'Low-level building blocks', 'Knowledge bases', 'The folders', 'An agent\'s conversations', 'Who may read it']) assert.equal(thirdPerson(line), undefined, line);
});

test('a summary drops its procedural notes and its stability, and ends with a full stop', () => {
  assert.equal(summaryLine('Changes the workspace\'s settings; `If-Match` is required.'), "Changes the workspace's settings.");
  assert.equal(summaryLine('Where an upload is in its lifecycle. Open: new values may be added.'), 'Where an upload is in its lifecycle.');
  assert.equal(summaryLine('Save the draft as a version (preview)'), 'Save the draft as a version.');
  // A value or an event keeps its quotes: without them "the data of snapshot" reads wrongly, and "it is published
  // again" says the opposite of "its status is `published` again"
  assert.equal(summaryLine('The data of `unattended_run.progress_changed`.'), 'The data of "unattended_run.progress_changed".');
  assert.equal(summaryLine('Restores an archived version: it is `published` again.'), 'Restores an archived version: it is "published" again.');
  assert.equal(summaryLine('Gets one version. `version` is draft or live.'), 'Gets one version.');
  // A sentence that opens with code keeps the code as written
  assert.equal(summaryLine('`unattended_run.progress_changed`, as data.'), '"unattended_run.progress_changed", as data.');
  assert.equal(summaryLine('`If-Match` is required.'), 'If-Match is required.');
});

test('an error page says what the code means and, as far as it fits, what to do', () => {
  assert.equal(
    errorDescription('ALREADY_EXISTS', ERROR_CODES.ALREADY_EXISTS),
    'The ALREADY_EXISTS error in the Caitlyn API: a name that must be unique is already taken. Choose another name, or fetch and use the record that already has it.',
  );
  // What to do is whole sentences; when not even its first fits after the template, the code is the subject
  assert.equal(
    errorDescription('UNKNOWN_FIELD', ERROR_CODES.UNKNOWN_FIELD),
    "UNKNOWN_FIELD means the request has a member the operation does not define. Check the member names against the operation's reference page.",
  );
  // A shorter meaning with what to do comes before the whole meaning without it; a header keeps its capital
  assert.equal(
    errorDescription('PRECONDITION_FAILED', ERROR_CODES.PRECONDITION_FAILED),
    "PRECONDITION_FAILED means If-Match does not match the resource's current ETag. Read the resource again, redo your change on it, and send it with the new ETag.",
  );
  // The code always leads: a meaning too long for the template takes the code as its subject, then a clean cut, and
  // never stands alone without it
  const own = 'The agent version has been published, so it cannot be edited or deleted: a published version is the record of what live served, and never changes.';
  assert.equal(
    errorDescription('VERSION_PUBLISHED', { meaning: own, action: 'Save the draft as a new version.' }),
    'The VERSION_PUBLISHED error in the Caitlyn API: the agent version has been published, so it cannot be edited or deleted. Save the draft as a new version.',
  );
  const subject = 'The agent version is archived, so it cannot be published: an archived version is kept as a record, and only a restored one goes live.';
  assert.equal(errorDescription('VERSION_ARCHIVED', { meaning: subject, action: 'Restore it first.' }), 'The VERSION_ARCHIVED error in the Caitlyn API: the agent version is archived, so it cannot be published. Restore it first.');
  // With nothing to do that fits, the whole meaning, with the code as its subject when it has a colon
  assert.equal(errorDescription('VERSION_ARCHIVED', { meaning: subject, action: `${'Restore it '.repeat(12)}first.` }), `VERSION_ARCHIVED means t${subject.slice(1)}`);
  // The five meanings tightened at the source need no cut
  for (const code of ['ORIGIN_NOT_VALID', 'PERMISSION_DENIED', 'CONFLICT', 'FIELD_VALUE_INVALID']) {
    const first = summaryLine(ERROR_CODES[code].meaning).slice(1, -1);
    assert.ok(errorDescription(code, ERROR_CODES[code]).includes(first), code);
  }
  // TRIGGER_CANNOT_START's first sentence, also the sample `detail` in the reference panes, names what can stop the
  // trigger, with no count of reasons that can drift and no frequency (there is no data for one)
  const triggerFirst = summaryLine(ERROR_CODES.TRIGGER_CANNOT_START.meaning);
  for (const cause of ['run-as role', 'client', 'version', "agent's live version"]) assert.ok(triggerFirst.includes(cause), cause);
  assert.doesNotMatch(triggerFirst, /\b(?:one|two|three|four|five|six)\b/);
  assert.doesNotMatch(ERROR_CODES.TRIGGER_CANNOT_START.meaning, /\b(?:most often|usually|commonly|mostly|typically)\b/);
  const trigger = errorDescription('TRIGGER_CANNOT_START', ERROR_CODES.TRIGGER_CANNOT_START);
  assert.ok(trigger.includes(plainSentences(ERROR_CODES.TRIGGER_CANNOT_START.action)[0].replace(/\.$/, '')), trigger);
  // A meaning is tried whole under both leads before a shorter one, which can leave out the point: AGENT_NOT_FOUND
  // says the agent is not in the workspace, not only that the request names one
  const agent = errorDescription('AGENT_NOT_FOUND', ERROR_CODES.AGENT_NOT_FOUND);
  assert.match(agent, /that is not in this workspace\. Check the agent's ID/);
  for (const code of ['VERSION_PUBLISHED', 'DOCUMENT_INGESTION_IN_PROGRESS', 'NOT_AVAILABLE_TO_CREDENTIALS']) {
    // its first sentence up to any colon: the point ("…, so it cannot be edited or deleted") stays
    const first = summaryLine(ERROR_CODES[code].meaning).slice(1).split(': ')[0].replace(/\.$/, '');
    assert.ok(errorDescription(code, ERROR_CODES[code]).includes(first), code);
  }
});

test('every error page gives the code, what it means and what to do, in one of two leads', () => {
  for (const [code, text] of Object.entries({ ...ERROR_CODES, ...ROUTING_CODES })) {
    const d = errorDescription(code, text);
    assert.ok(fits(d), `${code}: ${length(d)}: ${d}`);
    assert.ok(d.startsWith(`The ${code} error in the Caitlyn API: `) || d.startsWith(`${code} means `), `${code}: ${d}`);
    const fix = plainSentences(text.action);
    const said = [fix[0], ...clauses(fix[0])].some((f) => d.includes(f.replace(/\.$/, '')));
    assert.ok(said, `${code} says nothing of what to do: ${d}`);
    // What to do opens with the thing to do: not with what the SDKs do about it, or where to read
    assert.doesNotMatch(fix[0], /^(?:The SDKs|The error's|The operation's|The limit|See )/, `${code}: ${fix[0]}`);
    // Caitlyn is named unless that leaves no room for what to do
    if (d.startsWith(`${code} means `)) {
      const branded = errorDescription(code, text).replace(`${code} means `, `The ${code} error in the Caitlyn API: `);
      assert.ok(length(branded) > 160 || /: .*: /.test(branded), `${code} could name Caitlyn: ${d}`);
    }
  }
});

test('a type page names the type, says what it is, and says what the page lists', () => {
  assert.equal(typeDescription('Citation', { kind: 'structure', doc: 'A passage the answer cites.', used: true }), 'The Citation type in the Caitlyn SDKs and HTTP API: a passage the answer cites. Its members, and the operations that use it.');
  // A summary too short for that says more of what the page lists
  assert.equal(typeDescription('Eta', { kind: 'structure', doc: 'An estimate.', used: true }), 'The Eta type in the Caitlyn SDKs and HTTP API: an estimate. Its members and their types, and the operations that use it.');
  assert.equal(
    typeDescription('IngestionItemReason', { kind: 'enum', doc: 'Why an item is a conflict, or why its fetch failed. Open: new values may be added.', used: true }),
    'The IngestionItemReason type in the Caitlyn SDKs and HTTP API: why an item is a conflict, or why its fetch failed. Its values, and the operations that use it.',
  );
  // A summary with a colon of its own takes the name as its subject, so the description has one colon
  assert.equal(
    typeDescription('Agent', { kind: 'structure', doc: 'An agent: its name, description, avatar and which version is live.', used: true }),
    'Agent, a type in the Caitlyn SDKs and HTTP API, is an agent: its name, description, avatar and which version is live.',
  );
  // A line that opens with a name keeps its capital
  assert.equal(
    typeDescription('MixpanelSettings', { kind: 'structure', doc: 'Mixpanel settings, as read.', used: true }),
    'The MixpanelSettings type in the Caitlyn SDKs and HTTP API: Mixpanel settings, as read. Its members, and the operations that use it.',
  );
  // Too long with no clause to cut, it is cut at an aside's comma, never at a list's
  assert.equal(
    typeDescription('UnattendedRunStatusChanged', { kind: 'structure', doc: "The data of `unattended_run.status_changed`, on the run's stream and the workspace stream alike.", used: true }),
    'The UnattendedRunStatusChanged type in the Caitlyn SDKs and HTTP API: the data of "unattended_run.status_changed". Its members, and the operations that use it.',
  );
});

test('a CLI page leads with the command, in the words of the operation it makes, and lists a group\'s commands', () => {
  assert.equal(
    cliCommandDescription({ command: 'caitlyn agents draft save', summary: 'Save the draft as a version (preview)', operationSummary: 'Saves the draft as a new named version, without changing live.', sections: ['Arguments', 'Flags', 'Examples', 'Exit codes'] }),
    'caitlyn agents draft save in the Caitlyn CLI. Saves the draft as a new named version, without changing live. Its arguments, flags, examples and exit codes.',
  );
  assert.equal(
    cliCommandDescription({ command: 'caitlyn workspace', summary: 'Work with workspace', sections: ['get', 'update'], group: true }),
    'caitlyn workspace in the Caitlyn CLI. Work with workspace. Its commands, get and update, each with its flags and examples.',
  );
  // A command's own line too long for the template takes the command as its subject, rather than be cut at a clause
  // A group is never the subject of one command's verb: its line is cut at a clause instead
  const mcp = "Add Caitlyn to Claude Code, Cursor or VS Code as an MCP server, so you can use your workspace's agents and knowledge bases from that tool's chat";
  assert.equal(cliCommandDescription({ command: 'caitlyn mcp', summary: mcp, sections: ['add'], group: true }), 'caitlyn mcp in the Caitlyn CLI. Add Caitlyn to Claude Code, Cursor or VS Code as an MCP server. Its one command is add.');
  // A command is, when nothing naming Caitlyn fits
  assert.match(cliCommandDescription({ command: 'caitlyn mcp add', summary: mcp, sections: [] }), /^caitlyn mcp add in the Caitlyn CLI\. Add Caitlyn/);
  const sections = ['Arguments', 'Flags', 'Examples', 'Exit codes'];
  // An operation several commands make says more than one of them does: the command's own line comes first
  const watchKb = 'Watches a knowledge base, or one document, folder or batch in it: a snapshot, then each change.';
  assert.equal(
    cliCommandDescription({ command: 'caitlyn knowledge-bases documents watch', summary: 'Watch a document (preview)', operationSummary: watchKb, shared: true, sections }),
    'caitlyn knowledge-bases documents watch in the Caitlyn CLI. Watch a document. Its arguments, flags, examples and exit codes.',
  );
  // … and the operation's when the command's own is too thin to say more than it, even where the thin one would fit
  const compare = 'Compares two versions of an agent, member by member, as a list of changes.';
  assert.ok(fits(`caitlyn agents versions compare in the Caitlyn CLI. Compare versions. Its arguments, flags, examples and exit codes.`));
  assert.equal(
    cliCommandDescription({ command: 'caitlyn agents versions compare', summary: 'Compare versions (preview)', operationSummary: compare, shared: true, sections }),
    `caitlyn agents versions compare in the Caitlyn CLI. ${compare}`,
  );
  assert.equal(
    cliCommandDescription({ command: 'caitlyn agents draft publish', summary: 'Publish a version', operationSummary: 'Publishes a saved version as the live one, so people talk to it.', shared: true, sections }),
    'caitlyn agents draft publish in the Caitlyn CLI. Publishes a saved version as the live one, so people talk to it. Its arguments, flags, examples and exit codes.',
  );
  // An operation's own command tries the operation's words, then a clause of them, before its own line
  const longOp = 'Gets the organisation the workspace belongs to: its name, its primary workspace and, for a caller who can change the workspace, a summary of its Initiatives register.';
  assert.equal(
    cliCommandDescription({ command: 'caitlyn organisation get', summary: 'Get the organisation', operationSummary: longOp, sections }),
    'caitlyn organisation get in the Caitlyn CLI. Gets the organisation the workspace belongs to. Its arguments, flags, examples and exit codes.',
  );
  // A group says what it is and what its commands do, never in the words of one command's operation
  assert.equal(
    cliCommandDescription({ command: 'caitlyn core documents', summary: 'Work with documents', operationSummary: 'Gets a short-lived link to a document.', group: true, commands: [{ name: 'content', summary: "Link to a document's bytes" }] }),
    "caitlyn core documents in the Caitlyn CLI. Work with documents. Its one command, content, links to a document's bytes.",
  );
});

test('a helper page leads with the job it does', () => {
  assert.equal(
    helperDescription('Sync a folder', 'Keeps a folder of a knowledge base in step with a folder of files, or a list of items, through one ingestion batch.'),
    'Sync a folder in the Caitlyn SDKs. Keeps a folder of a knowledge base in step with a folder of files, or a list of items, through one ingestion batch.',
  );
});

test('every hand-written page has its own description, and the Markdown copy keeps only the knowledge-base fields', () => {
  const pages = readPages();
  assert.ok(pages.length > 30);
  const seen = new Map();
  for (const p of pages) {
    assert.deepEqual(p.problems.filter((x) => /description/.test(x)), [], p.file);
    assert.ok(fits(p.description), `${p.file}: ${p.description}`);
    assert.doesNotMatch(p.description, /[—–]/, p.file);
    assert.ok(!seen.has(p.description), `${p.file} has ${seen.get(p.description)}'s description`);
    seen.set(p.description, p.file);
    assert.equal(p.metadata.description, undefined, p.file);
    assert.doesNotMatch(frontMatter(p.metadata), /^description:/m, p.file);
    // Its own, because readPages marks it hand-written; the same page unmarked has no template, so nothing
    assert.equal(p.handWritten, true, p.file);
    assert.equal(pageDescription({ ...p, kind: 'pages', body: '' }, { opDocs: new Map() }), p.description);
    assert.equal(pageDescription({ ...p, handWritten: false, kind: 'pages', body: '' }, { opDocs: new Map() }), undefined, p.file);
  }
});

test('each kind of page takes its own template', () => {
  const opDocs = new Map([
    ['ListModels', 'Lists the models an agent can use, with the settings each one accepts.'],
    ['GetDocumentContent', "Gets a short-lived link to a document's bytes, for the caller to download them from."],
    ['WatchKnowledgeBase', 'Watches a knowledge base, or one document, folder or batch in it: a snapshot, then each change.'],
  ]);
  const metadata = { operations: [] };
  const sections = '## Arguments\n\n## Flags\n\n## Examples\n\n## Exit codes\n';
  const is = (page, expected) => assert.equal(pageDescription({ metadata, ...page }, { opDocs, cliHomes: new Map([['WatchKnowledgeBase', 4], ['GetDocumentContent', 1]]) }), expected, page.slug);
  is({ slug: 'cli/exit-codes', kind: 'cli' }, GENERATED_DESCRIPTIONS['cli/exit-codes']);
  is({ slug: 'errors/NOT_FOUND', kind: 'errors', title: 'NOT_FOUND' }, errorDescription('NOT_FOUND', ERROR_CODES.NOT_FOUND));
  is({ slug: 'sdk/types/citation', kind: 'types', title: 'Citation', about: { kind: 'structure', doc: 'A passage the answer cites.' }, metadata: { operations: ['SendMessage'] } }, typeDescription('Citation', { kind: 'structure', doc: 'A passage the answer cites.', used: true }));
  is({ slug: 'api/list-models', kind: 'api', operation: { name: 'ListModels', http: { method: 'GET', path: '/api/v3/models' } } }, apiOperationDescription({ method: 'GET', path: '/api/v3/models', name: 'ListModels' }, opDocs.get('ListModels')));
  is({ slug: 'sdk/list-models', kind: 'reference', operation: { name: 'ListModels' } }, sdkOperationDescription('ListModels', opDocs.get('ListModels')));
  is({ slug: 'sdk/helpers/ingestion-sync', kind: 'reference', helper: {}, title: 'Sync a folder', about: { summary: 'Keeps a folder in step with a folder of files, through one ingestion batch.' } }, helperDescription('Sync a folder', 'Keeps a folder in step with a folder of files, through one ingestion batch.'));
  // A command that is its operation's one home says what it does in the operation's words
  is(
    { slug: 'cli/reference/core/documents/content', kind: 'cli', cliPath: ['core', 'documents', 'content'], title: 'caitlyn core documents content', about: { summary: "Link to a document's bytes (preview)" }, body: sections, metadata: { operations: ['GetDocumentContent'] } },
    cliCommandDescription({ command: 'caitlyn core documents content', summary: "Link to a document's bytes (preview)", operationSummary: opDocs.get('GetDocumentContent'), sections: ['Arguments', 'Flags', 'Examples', 'Exit codes'] }),
  );
  // One of four homes: its own line first
  is(
    { slug: 'cli/reference/knowledge-bases/folders/watch', kind: 'cli', cliPath: ['knowledge-bases', 'folders', 'watch'], title: 'caitlyn knowledge-bases folders watch', about: { summary: 'Watch a folder (preview)' }, body: sections, metadata: { operations: ['WatchKnowledgeBase'] } },
    'caitlyn knowledge-bases folders watch in the Caitlyn CLI. Watch a folder. Its arguments, flags, examples and exit codes.',
  );
  // A group, from its command rows, whatever operations its commands make
  const group = "| Command | Description |\n| --- | --- |\n| [`caitlyn core documents content`](https://build.caitlyn.ai/cli/reference/core/documents/#content) | Link to a document's bytes |\n\n## content\n";
  is(
    { slug: 'cli/reference/core/documents', kind: 'cli', cliPath: ['core', 'documents'], title: 'caitlyn core documents', about: { summary: 'Work with documents' }, body: group, metadata: { operations: ['GetDocumentContent'] } },
    "caitlyn core documents in the Caitlyn CLI. Work with documents. Its one command, content, links to a document's bytes.",
  );
  // A hand-written page's own; a page with no template has none, for the build to name
  is({ slug: 'pagination', kind: 'pages', handWritten: true, description: 'Its own.' }, 'Its own.');
  is({ slug: 'somewhere', kind: 'pages', description: 'Not marked hand-written.' }, undefined);
});

test('the build is told of a description two pages share, and of a generated one with a problem', () => {
  const opDocs = new Map();
  const own = 'Load files into a Caitlyn knowledge base with the SDKs, wait until they are indexed, replace and delete them, and keep a folder in step.';
  const pages = [
    { slug: 'guides/a', kind: 'guides', handWritten: true, source: 'docs/guides/a.md', description: own, metadata: {} },
    { slug: 'guides/b', kind: 'guides', handWritten: true, source: 'docs/guides/b.md', description: own, metadata: {} },
    { slug: 'errors/NOT_FOUND', kind: 'errors', title: 'NOT_FOUND', metadata: {} },
    { slug: 'nowhere', kind: 'pages', metadata: {} },
  ];
  const problems = describePages(pages, { opDocs });
  assert.equal(pages[2].description, errorDescription('NOT_FOUND', ERROR_CODES.NOT_FOUND));
  assert.deepEqual(problems.map((p) => p.where), ['docs/guides/b.md', 'nowhere (generated)']);
  assert.match(problems[0].problem, /also docs\/guides\/a\.md's/);
  assert.match(problems[1].problem, /meta description/);
});

test('a hand-written description must exist, fit, and be YAML a parser reads as written', () => {
  const md = (line) => `---\n${line}\npageType: guide\n---\n# Title\n`;
  const ok = 'Load files into a Caitlyn knowledge base with the SDKs, wait until they are indexed, replace and delete them, and keep a folder in step.';
  assert.deepEqual(handWrittenDescriptionProblems(ok, md(`description: ${ok}`)), []);
  assert.match(handWrittenDescriptionProblems(undefined, md(''))[0], /no description in the front matter/);
  assert.match(handWrittenDescriptionProblems('Too short.', md('description: Too short.'))[0], /under 110/);
  const colon = `Sign-in: ${ok}`.slice(0, 150);
  assert.match(handWrittenDescriptionProblems(colon, md(`description: ${colon}`))[0], /double quotes/);
  assert.deepEqual(handWrittenDescriptionProblems(colon, md(`description: ${JSON.stringify(colon)}`)), []);
  // A value that opens with "#", "-" or "?" is a comment, a list or a key to YAML, unless it is quoted
  for (const start of ['# ', '- ', '? ']) {
    const d = `${start}${ok}`.slice(0, 150);
    assert.match(handWrittenDescriptionProblems(d, md(`description: ${d}`))[0], /double quotes/, start);
    assert.deepEqual(handWrittenDescriptionProblems(d, md(`description: ${JSON.stringify(d)}`)), [], start);
  }
  assert.match(descriptionProblems('x', `${ok.slice(0, 120)} — and more.`).join('\n'), /a dash/);
  assert.match(descriptionProblems('x', `Job: ${ok.slice(0, 60)}: ${ok.slice(60, 120)}.`).join('\n'), /more than one colon/);
});

test('the generated pages with no line of their own have a description written to length, and the allow-list is short', () => {
  for (const [slug, d] of Object.entries(GENERATED_DESCRIPTIONS)) assert.ok(fits(d), `${slug}: ${length(d)}`);
  assert.ok(Object.keys(SHORT_DESCRIPTIONS).length <= 2, 'keep SHORT_DESCRIPTIONS as short as it can be');
  // No error page is in it: every one fits with what to do
  assert.ok(!Object.keys(SHORT_DESCRIPTIONS).some((slug) => slug.startsWith('errors/')));
  for (const [slug, reason] of Object.entries(SHORT_DESCRIPTIONS)) assert.ok(reason.length > 20, `${slug} needs its reason`);
});
