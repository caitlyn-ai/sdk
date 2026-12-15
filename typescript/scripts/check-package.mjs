// Checks the npm packages as a user receives them: packs @caitlyn-ai/sdk-core and @caitlyn-ai/sdk, installs the
// tarballs in an empty project, then
//   1. imports the SDK from Node as an ECMAScript module and from CommonJS;
//   2. type-checks an ESM and a CommonJS file with module "nodenext", and one with moduleResolution "bundler", all
//      with skipLibCheck false; then, in a second empty project with no @types/node, a browser-only file (lib dom);
//   3. checks no @aws-sdk package was installed;
//   4. checks error classes keep their names: constructor.name in the built ESM and CommonJS output and in an
//      application's unminified browser bundle, err.name in a minified one;
//   5. bundles realistic imports for a browser, as an application bundler would, and checks each against its budget;
//   6. checks which build each export condition gives a bundler: the browser build for `browser` and for the explicit
//      `@caitlyn-ai/sdk/browser` under any conditions, the edge build for `worker` (and the other edge runtimes);
//      that no bundle has any of the Smithy code sdk-core's runtime replaces (AWS retry strategies, event streams,
//      checksums, the endpoint rules engine, the restJson protocol and codec, the date and number parsers, the Smithy
//      HTTP handlers), Node bundles included; and that unbundled Node loads none of it either.
// Run after scripts/build-packages.mjs. Writes build/package/report.json.
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

// Size budgets, per realistic import, for what a web app ships: each entry below is bundled for a browser the way
// an application bundler does it (ESM, minified, tree-shaken, code splitting on), and the budget applies to what
// loads up front, the entry chunk plus the chunks it imports statically, gzipped. Code behind a dynamic import is
// reported as lazy and is not counted: in the browser build that is only @smithy/core's AWS event-stream support,
// which @smithy/core/protocols (imported by the fetch handler) loads on demand and the SDK never asks for. Budgets are in bytes; set from the
// sizes measured on 13 November 2026, with the browser build (dist-browser) on sdk-core's own runtime, plus a margin,
// so growth is a decision rather than an accident. In 0.1.1, on the Smithy runtime, they were 43 126, 43 207,
// 44 230 and 44 902 bytes. Raised on 14 November 2026 for the model with ten operations, which added 300 to 500
// bytes even to a bundle that imports one of them (24 736, 24 812, 25 880, 26 598, 27 487 and 24 736 bytes).
// Raised on 15 November 2026 for the final v3 model (agent versions and production history, documents and uploads,
// and waitUntilIndexed), which added 870 to 1 550 bytes (25 607, 25 698, 26 955, 28 358, 28 495 and 25 607 bytes),
// with a margin of about 1%.
// Raised on 16 November 2026 for 0.9.0's model of 76 operations, by 9 to 10 KB for a bundle of one operation
// (35 350, 35 449, 36 742, 38 419 and 35 350 bytes): every Command and its schema is kept whichever operations are
// imported, because each Command class extends a call (`class extends command(…)`) that a bundler cannot drop. The
// Caitlyn class (44 774 bytes) also carries the file helpers and the ingest helper, about 6 KB of the 16 KB.
// Raised on 17 November 2026 for 0.9.0's DX redesign (85 operations: access, fields, estimates, conversation reads,
// the knowledge base's watch), by 1.1 to 1.2 KB for a bundle of one operation (36 814, 36 933, 38 258, 39 922 and
// 36 814 bytes), all of it the model's added Commands and schemas; and by 4.3 KB for the Caitlyn class (49 726
// bytes): the scope tree, WorkPromise, wait() over the watch, and kb.ingestion.sync in place of the ingest helper.
// Raised again by 600 bytes for the Caitlyn class (50 381 bytes): wait({onProgress}), the watch's processing
// accessors, WAIT_TIMEOUT, EXPIRED and REDIRECT_UNREADABLE.
// 0.10.1 raised every entry that makes a call by 400 bytes (37 657 for one operation): the fetch handler's request
// timeout, the forwarding of the caller's signal removed once a response's body is read, the renewal margin, and the
// model's new members (CancelIngestionBatchItem, the upload windows); the Caitlyn class by 500 (55 631).
// The Caitlyn class by 200 more (55 873) for NotSupportedByServer on the server's routing codes (UNKNOWN_OPERATION,
// METHOD_NOT_ALLOWED).
// The @range check (PROTOCOL.md 3) raised every entry by 2 200 bytes (39 763 for one operation): its 212 rules, one
// for each value with a range in each operation's request (1.5 KB gzipped, most of them the agent configuration's,
// in the four operations that send one), and the check itself.
// Since 2026-11-25 each budget keeps about 1 KB (1 000 to 1 100 bytes) above its size, measured against the app's
// deprecations model (caitlyn!2113: one operation 39 949, the Caitlyn class 58 132, bundled for Node 43 102): model:main
// regenerates on every app model change and runs these, so a budget set a few bytes above today's size would fail it on
// the next operation or member the app adds. Raise a budget, again with about 1 KB to spare, when a change leaves less
// than 300 bytes.
// Since 2026-12-01 a budget also grows with the model: it is set at BUDGET_OPERATIONS operations, and each operation
// the built model has above (or below) that adds (or takes away) the entry's `perOperation` bytes, so model:main passes
// for a model that only adds operations while a change to the runtime or the generator still spends the 1 KB. Every
// Command and its schema is kept whichever operations a bundle imports, so every entry grows with the operation count:
// the app's unattended runs (87 to 108 operations, the generator and runtime unchanged) added 144 to 147 bytes an
// operation to the bundles of one operation (40 092 to 43 178 for one operation; 45 349 to 48 374 with streaming chat;
// 43 265 to 46 300 for Node) and 186 to the Caitlyn class (58 332 to 62 237). The allowance is about 10% above that.
// The budgets are the ones set on 2026-11-25, at the 87 operations of the model locked then. A runtime change still
// raises `budget` by hand, with about 1 KB to spare at BUDGET_OPERATIONS.
// On 2026-12-15, at 116 operations, the five bundles of one operation or of streaming chat had 134 to 244 bytes left
// (45 487 for one operation and in a web worker, 45 606 with oauth sign-in, 50 616 with streaming chat, 48 596 for
// Node): each budget rose by 1 000 to keep about 1 KB spare. The Caitlyn class, with 1 219 left, kept its budget.
const BUDGET_OPERATIONS = 87;
const ENTRIES = {
  'client + one operation': {
    budget: 42_000,
    perOperation: 160,
    code: `import { createCaitlynClient, getAgentVersion } from '@caitlyn-ai/sdk';
export const run = (token) => getAgentVersion(createCaitlynClient({ workspace: 'your-company.caitlyn.ai', auth: { mode: 'token', token } }), { agentId: 'A', version: 'draft' });`,
  },
  'client + one operation + oauth sign-in': {
    budget: 42_100,
    perOperation: 160,
    code: `import { createAuth, createCaitlynClient, getAgentVersion } from '@caitlyn-ai/sdk';
const options = { workspace: 'your-company.caitlyn.ai', auth: { mode: 'oauth', clientId: 'app', redirectUri: location.origin + '/callback' } };
const auth = createAuth(options);
const client = createCaitlynClient(options, auth);
export const signIn = () => auth.authorizationUrl();
export const finish = (p) => auth.handleCallback(p);
export const run = () => getAgentVersion(client, { agentId: 'A', version: 'draft' });`,
  },
  'client + streaming chat': {
    budget: 47_200, // 0.10.1: a message's attachments are sent with the storage stall timer (files.ts); the stream runtime's resume from a
    // watch's own Last-Event-ID (45 109)
    perOperation: 160,
    code: `import { createCaitlynClient, sendMessage } from '@caitlyn-ai/sdk';
const client = createCaitlynClient({ workspace: 'your-company.caitlyn.ai', auth: { mode: 'session' } });
export const ask = async (conversationId, message, onText) => { for await (const e of sendMessage(client, { conversationId, message })) if (e.type === 'text.delta') onText(e.delta); };`,
  },
  'Caitlyn class (every operation)': {
    budget: 60_200, // 0.13: caitlyn.serverVersion. Grows with every operation the model gains (perOperation), and with the stream runtime: raise it with the runtime change that needs it
    perOperation: 200,
    code: `import { Caitlyn } from '@caitlyn-ai/sdk';
export const caitlyn = new Caitlyn({ workspace: 'your-company.caitlyn.ai', auth: { mode: 'token', token: 't' } });`,
  },
  // A web worker bundled by webpack gets the edge build from '@caitlyn-ai/sdk' (the `worker` condition comes first),
  // and the browser build when it imports '@caitlyn-ai/sdk/browser'.
  // A Node bundle (a Lambda, say): the Node build, on fetch, with nothing from the Smithy HTTP handlers.
  'client + one operation, bundled for Node': {
    budget: 45_200,
    perOperation: 160,
    platform: 'node',
    code: `import { createCaitlynClient, getAgentVersion } from '@caitlyn-ai/sdk';
export const run = (token) => getAgentVersion(createCaitlynClient({ workspace: 'your-company.caitlyn.ai', auth: { mode: 'token', token } }), { agentId: 'A', version: 'draft' });`,
  },
  'client + one operation, @caitlyn-ai/sdk/browser in a web worker': {
    budget: 42_000,
    perOperation: 160,
    conditions: ['worker'],
    code: `import { createCaitlynClient, getAgentVersion } from '@caitlyn-ai/sdk/browser';
export const run = (token) => getAgentVersion(createCaitlynClient({ workspace: 'your-company.caitlyn.ai', auth: { mode: 'token', token } }), { agentId: 'A', version: 'draft' });`,
  },
};

const root = path.resolve(import.meta.dirname, '..');
const work = path.resolve(root, '../build/package');
fs.rmSync(work, { recursive: true, force: true });
fs.mkdirSync(work, { recursive: true });
const run = (cmd, args, cwd = work) => execFileSync(cmd, args, { cwd, stdio: ['ignore', 'pipe', 'inherit'] }).toString();

const tarballs = ['sdk-core', 'sdk'].map((p) => path.join(work, run('npm', ['pack', '--silent', '--pack-destination', work], path.join(root, 'packages', p)).trim().split('\n').pop()));
fs.writeFileSync(path.join(work, 'package.json'), JSON.stringify({ name: 'caitlyn-package-check', private: true }));
run('npm', ['install', '--no-audit', '--no-fund', '--silent', ...tarballs, `typescript@${JSON.parse(fs.readFileSync(path.join(root, 'node_modules/typescript/package.json'))).version}`, '@types/node@24']);

// 1. Runtime imports
fs.writeFileSync(path.join(work, 'esm.mjs'), `import { Caitlyn, NotFoundError, CaitlynError } from '@caitlyn-ai/sdk';
const c = new Caitlyn({ workspace: 'example.caitlyn.ai', auth: { mode: 'token', token: 't' } });
if (typeof c.knowledgeBases('KB').documents.list !== 'function' || typeof c.knowledgeBases('KB').documents('D').wait !== 'function' || !(new NotFoundError({ $metadata: {}, message: 'x' }) instanceof CaitlynError)) process.exit(1);
if (new NotFoundError({ $metadata: {}, message: 'x' }).constructor.name !== 'NotFoundError') { console.error('esm: NotFoundError is named', new NotFoundError({ $metadata: {}, message: 'x' }).constructor.name); process.exit(1); }
console.log('esm ok');`);
fs.writeFileSync(path.join(work, 'cjs.cjs'), `const { Caitlyn, createCaitlynClient, ConflictError } = require('@caitlyn-ai/sdk');
if (new ConflictError({ $metadata: {}, message: 'x' }).constructor.name !== 'ConflictError') process.exit(1);
const c = new Caitlyn({ workspace: 'example.caitlyn.ai', auth: { mode: 'clientCredentials', clientId: 'a', clientSecret: 'b' } });
if (typeof c.auth.token !== 'function' || typeof createCaitlynClient !== 'function') process.exit(1);
console.log('cjs ok');`);
process.stdout.write(run('node', ['esm.mjs']) + run('node', ['cjs.cjs']));

// 2. Types
const typed = `import { Caitlyn, CaitlynError, ValidationError, type ConversationEvent } from '@caitlyn-ai/sdk';
const c = new Caitlyn({ workspace: 'w', auth: { mode: 'workloadIdentity', token: () => 'jwt' } });
export async function f(): Promise<string | undefined> {
  for await (const e of c.conversations('C1').send('hi')) { const x: ConversationEvent = e; void x; }
  try {
    const v = await c.agents('A').draft.get();
    const status: number | undefined = v.$metadata.httpStatusCode; // a single call's output carries its response metadata
    const requestId: string | undefined = v.$metadata.requestId;
    void [status, requestId, v.raw];
  } catch (e) {
    if (e instanceof ValidationError) return e.code;
    // Generic handling reads every error's fields without a cast.
    if (e instanceof CaitlynError) { const s: number = e.status; const r: string | undefined = e.requestId; void [s, r, e.rawBody]; return e.code; }
  }
  return undefined;
}
`;
fs.writeFileSync(path.join(work, 'typed.mts'), typed);
fs.writeFileSync(path.join(work, 'typed.cts'), typed);
fs.writeFileSync(path.join(work, 'bundler.ts'), typed);
const tsc = path.join(work, 'node_modules/.bin/tsc');
const tscBase = ['--noEmit', '--strict', '--skipLibCheck', 'false', '--target', 'es2022', '--types', 'node'];
run(tsc, [...tscBase, '--module', 'nodenext', '--moduleResolution', 'nodenext', 'typed.mts', 'typed.cts']);
run(tsc, [...tscBase, '--module', 'esnext', '--moduleResolution', 'bundler', '--lib', 'es2022,dom', 'bundler.ts']);
// A browser-only project: its own install with no @types/node, lib dom, skipLibCheck false.
const browserDir = path.join(work, 'browser');
fs.mkdirSync(browserDir);
fs.writeFileSync(path.join(browserDir, 'package.json'), JSON.stringify({ name: 'caitlyn-browser-check', private: true, type: 'module' }));
run('npm', ['install', '--no-audit', '--no-fund', '--silent', ...tarballs, `typescript@${JSON.parse(fs.readFileSync(path.join(root, 'node_modules/typescript/package.json'))).version}`], browserDir);
if (fs.existsSync(path.join(browserDir, 'node_modules/@types/node'))) throw new Error('the browser check installed @types/node');
fs.writeFileSync(path.join(browserDir, 'app.ts'), typed);
fs.writeFileSync(path.join(browserDir, 'explicit.ts'), typed.replace("from '@caitlyn-ai/sdk'", "from '@caitlyn-ai/sdk/browser'"));
fs.writeFileSync(path.join(browserDir, 'tsconfig.json'), JSON.stringify({ compilerOptions: { noEmit: true, strict: true, skipLibCheck: false, target: 'es2022', module: 'esnext', moduleResolution: 'bundler', lib: ['es2022', 'dom', 'dom.iterable'], types: [] }, files: ['app.ts', 'explicit.ts'] }));
run(path.join(browserDir, 'node_modules/.bin/tsc'), ['-p', 'tsconfig.json'], browserDir);
console.log('types ok (nodenext ESM and CommonJS, bundler, and a browser-only project without @types/node, for @caitlyn-ai/sdk and @caitlyn-ai/sdk/browser)');

// 3. No AWS runtime
if (fs.existsSync(path.join(work, 'node_modules/@aws-sdk'))) throw new Error('an @aws-sdk package was installed');
console.log('no @aws-sdk packages installed');

// 4. Class names after an application bundles the browser build. Unminified, constructor.name is the class name;
// minified, a minifier renames classes in any library, and err.name (an instance property) stays right.
const namesFile = path.join(work, 'names.mjs');
fs.writeFileSync(namesFile, `import { NotFoundError, ValidationError, CaitlynError } from '@caitlyn-ai/sdk';
const errors = [NotFoundError, ValidationError, CaitlynError].map((C) => new C({ $metadata: {}, message: 'x' }));
const check = (what, got, want) => { if (got.join() !== want) throw new Error(what + ': ' + got.join()); };
check('err.name', errors.slice(0, 2).map((e) => e.name), 'NotFoundError,ValidationError'); // the generic error's name is its code
if (process.env.EXPECT_CONSTRUCTOR_NAMES) check('constructor.name', errors.map((e) => e.constructor.name), 'NotFoundError,ValidationError,CaitlynServiceException');`);
for (const minify of [false, true]) {
  await build({ entryPoints: [namesFile], bundle: true, minify, format: 'esm', platform: 'browser', outfile: path.join(work, 'names-out.mjs'), logLevel: 'error', absWorkingDir: work });
  execFileSync('node', ['names-out.mjs'], { cwd: work, stdio: 'inherit', env: { ...process.env, EXPECT_CONSTRUCTOR_NAMES: minify ? '' : '1' } });
}
console.log('error class names survive bundling (constructor.name unminified, err.name minified)');

// 5. Size
// The operations of the model the SDK was built from (scripts/prepare-model.mjs writes it), for each budget's allowance
const builtModel = path.resolve(root, '..', 'build/model/model.json');
if (!fs.existsSync(builtModel)) throw new Error(`${builtModel} is missing: run scripts/prepare-model.mjs (as make generate does) first`);
const operationCount = Object.values(JSON.parse(fs.readFileSync(builtModel, 'utf8')).shapes).filter((s) => s.type === 'operation').length;
console.log(`size budgets for ${operationCount} operations (set at ${BUDGET_OPERATIONS})`);
const sizes = {};
for (const [name, { code, budget: atBudgetOperations, perOperation, conditions, platform = 'browser' }] of Object.entries(ENTRIES)) {
  const budget = atBudgetOperations + perOperation * (operationCount - BUDGET_OPERATIONS);
  const file = path.join(work, `size-${Object.keys(sizes).length}.mjs`);
  fs.writeFileSync(file, code);
  const out = await build({ entryPoints: [file], bundle: true, minify: true, splitting: true, format: 'esm', platform, conditions, outdir: path.join(work, 'size-out', String(Object.keys(sizes).length)), write: false, metafile: true, logLevel: 'error', absWorkingDir: work });
  const files = new Map(out.outputFiles.map((f) => [path.relative(work, f.path), f.contents]));
  const outputs = out.metafile.outputs;
  const entry = Object.keys(outputs).find((k) => outputs[k].entryPoint && !k.endsWith('.map'));
  const upFront = new Set();
  const walk = (k) => {
    if (upFront.has(k)) return;
    upFront.add(k);
    for (const i of outputs[k].imports) if (i.kind === 'import-statement' && !i.external) walk(i.path);
  };
  walk(entry);
  const join = (keys) => Buffer.concat(keys.map((k) => Buffer.from(files.get(k))));
  const now = join([...upFront]);
  const lazy = join(Object.keys(outputs).filter((k) => !upFront.has(k) && !k.endsWith('.map')));
  sizes[name] = { minified: now.length, gzip: gzipSync(now, { level: 9 }).length, budget, lazyGzip: lazy.length ? gzipSync(lazy, { level: 9 }).length : 0 };
}
console.table(sizes);

// 6. Which build each export condition gives a bundler
const conditionsFile = path.join(work, 'conditions.mjs');
fs.writeFileSync(conditionsFile, `export { createCaitlynClient } from '@caitlyn-ai/sdk';`);
const builds = {
  'browser (Vite, webpack for the web, esbuild platform browser)': { platform: 'browser', want: 'dist-browser' },
  'worker (webpack for a web worker)': { platform: 'browser', conditions: ['worker'], want: 'dist-edge' },
  'workerd (Cloudflare Workers)': { platform: 'browser', conditions: ['workerd', 'worker'], want: 'dist-edge' },
  'edge-light (Vercel Edge)': { platform: 'browser', conditions: ['edge-light'], want: 'dist-edge' },
  'node': { platform: 'node', want: 'dist-es' },
};
// What sdk-core's runtime replaces: none of it may be in a bundle.
const REPLACED = /@smithy\/core\/dist-[a-z]+\/(index\.js|legacy-root-exports\/|submodules\/(retry|event-streams|checksum|endpoints|protocols|serde|cbor|config)\/)|@smithy\/fetch-http-handler/;
for (const [name, { want, ...options }] of Object.entries(builds)) {
  const r = await build({ entryPoints: [conditionsFile], bundle: true, format: 'esm', write: false, metafile: true, logLevel: 'error', absWorkingDir: work, outdir: path.join(work, 'conditions-out'), ...options });
  const replaced = Object.keys(r.metafile.inputs).filter((k) => REPLACED.test(k));
  if (replaced.length) throw new Error(`${name}: the bundle has Smithy code the runtime replaces: ${replaced.join(', ')}`);
  const sdkInput = Object.keys(r.metafile.inputs).find((k) => k.includes('@caitlyn-ai/sdk/dist-'));
  if (!sdkInput?.includes(`/${want}/`)) throw new Error(`${name}: a bundler gets ${sdkInput}, not ${want}`);
  if (want === 'dist-browser' && Object.keys(r.metafile.inputs).some((k) => k.includes('@caitlyn-ai/sdk-core/dist-es'))) throw new Error(`${name}: the browser build loads sdk-core's Node build`);
}
console.log(`export conditions ok (${Object.keys(builds).join('; ')}), and no bundle, Node's included, has the Smithy code the runtime replaces`);

// Unbundled Node loads none of it either: of @smithy/core only the client, transport and schema modules, and no
// Smithy HTTP handler.
fs.writeFileSync(path.join(work, 'loaded.mjs'), `import { registerHooks, createRequire } from 'node:module';
const seen = new Set();
registerHooks({ load(url, ctx, next) { seen.add(url); return next(url, ctx); } });
const { Caitlyn } = await import('@caitlyn-ai/sdk');
await new Caitlyn({ workspace: 'w', auth: { mode: 'token', token: 't' } }).agents('A').draft.get({ signal: AbortSignal.abort() }).catch(() => undefined);
createRequire(import.meta.url)('@caitlyn-ai/sdk');
const bad = [...seen].filter((u) => /@smithy\\/(core\\/dist-[a-z]+\\/(index\\.js|submodules\\/(retry|event-streams|checksum|cbor|endpoints|protocols|serde|config)\\/)|node-http-handler|fetch-http-handler)/.test(u));
if (bad.length) { console.error(bad.join('\\n')); process.exit(1); }`);
run('node', ['loaded.mjs']);
console.log('Node loads only the client, transport and schema modules of @smithy/core, and no Smithy HTTP handler (ESM and CommonJS)');
fs.writeFileSync(path.join(work, 'report.json'), JSON.stringify({ sizes }, null, 2));
const over = Object.entries(sizes).filter(([, s]) => s.gzip > s.budget);
if (over.length) throw new Error(`over the size budget: ${over.map(([n, s]) => `${n} ${s.gzip} B > ${s.budget} B`).join(', ')}`);
console.log('package check passed');
