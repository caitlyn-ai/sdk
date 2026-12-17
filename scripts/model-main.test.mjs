// Tests for scripts/model-main.sh, the model:main job, end to end against local repositories: a bare one standing in
// for this project on GitLab (PUSH_URL), and one standing in for the app (APP_REPO). The slow steps are stand-ins
// that do what the scenario needs: the app's model build, scripts/model-pull.sh, scripts/generate.sh,
// scripts/cli-tree.sh, the five suites, the conformance check, prepare-model and the Go tag. What is tested is the
// job's own logic: what it decides from what changed, and what it commits, tags and pushes. The CI job release:scripts
// runs it:
//   node --test scripts/model-main.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { withExperimental } from './model-channel-fixture.mjs';
import { noRelease } from './package-inputs.mjs';

const root = path.resolve(import.meta.dirname, '..');
const stamped = execFileSync('node', [path.join(root, 'scripts/version.mjs'), 'files'], { encoding: 'utf8' }).trim().split('\n');
const REAL = ['scripts/model-main.sh', 'scripts/next-beta.sh', 'scripts/error-code-texts.mjs', 'docs/error-codes.mjs', 'scripts/model-main-publish.sh', 'scripts/model-main-suites.sh', 'scripts/package-inputs.mjs', 'scripts/version.mjs', 'typescript/build-config/sdk-core.json', 'typescript/build-config/sdk.json', 'model/model.lock.json', 'model/model.json', 'scripts/model-channel.mjs', 'scripts/model-diff.mjs', 'scripts/model-channel-fixture.mjs', ...stamped];

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'model-main-'));
test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
const gitconfig = path.join(tmp, 'gitconfig');
fs.writeFileSync(gitconfig, '[user]\n\tname = test\n\temail = test@example.com\n[init]\n\tdefaultBranch = main\n[protocol "file"]\n\tallow = always\n');
const baseEnv = { PATH: process.env.PATH, HOME: tmp, GIT_CONFIG_GLOBAL: gitconfig, GIT_CONFIG_NOSYSTEM: '1' };
const git = (cwd, ...args) => execFileSync('git', args, { cwd, env: baseEnv, encoding: 'utf8' }).trim();
const write = (file, text, mode = 0o644) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text, { mode });
};

// The stand-ins. SCENARIO says what the app's model changes: `lock` (nothing but the lock's provenance), `model` (the
// model, no package), `package` (the model's shapes, and a generated package file too), `documentation` (only a
// description in the model, and so a generated package file's doc comment), `experimental` (an experimental operation)
// `undocumented` (a package change whose model has an error code with no text in docs/error-codes.mjs) or
// `short-summary` (a package change whose model has a summary too short for its docs page's meta description; the
// check itself, scripts/model-descriptions.mjs, is tested in docs/site/test/meta-descriptions.test.mjs). FAIL names a
// suite that fails.
const STUBS = {
  'scripts/model-pull.sh': `#!/usr/bin/env bash
set -e
cd "$(dirname "$0")/.."
# A prerelease pull always rewrites the lock's record of where the model came from
node -e 'const f="model/model.lock.json",l=JSON.parse(require("fs").readFileSync(f));l.source="prerelease: app "+process.env.APP_COMMIT;require("fs").writeFileSync(f,JSON.stringify(l,null,2)+"\\n")'
case "$SCENARIO" in model|package|documentation|documentation-stamp|experimental|experimental-documentation|undocumented|short-summary) echo '{"changes":["a trait only the docs read"]}' > model/changes/next.json ;; esac
# package: a preview operation's title changes (a trait an SDK reads); documentation: only its description changes;
# experimental: an experimental operation is added
case "$SCENARIO" in
  package) node -e 'const fs=require("fs"),f="model/model.json",m=JSON.parse(fs.readFileSync(f));m.shapes["ai.caitlyn.v3#GetCaller"].traits["smithy.api#title"]="Get the caller, renamed";fs.writeFileSync(f,JSON.stringify(m))' ;;
  experimental-documentation) node -e 'const fs=require("fs"),f="model/model.json",m=JSON.parse(fs.readFileSync(f));m.shapes["ai.caitlyn.v3#ExperimentalSummaryDetail"].members.mood={target:"smithy.api#String"};m.shapes["ai.caitlyn.v3#GetCaller"].traits["smithy.api#documentation"]+=" Now with more.";fs.writeFileSync(f,JSON.stringify(m))' ;;
  documentation-stamp) node -e 'const fs=require("fs"),f="model/model.json",m=JSON.parse(fs.readFileSync(f));m.shapes["ai.caitlyn.v3#GetCaller"].traits["smithy.api#documentation"]+=" Now with more.";fs.writeFileSync(f,JSON.stringify(m));const l=JSON.parse(fs.readFileSync("model/model.lock.json"));l.stampNext="5.160.0";fs.writeFileSync("model/model.lock.json",JSON.stringify(l,null,2)+"\\n")' ;;
  documentation) node -e 'const fs=require("fs"),f="model/model.json",m=JSON.parse(fs.readFileSync(f));m.shapes["ai.caitlyn.v3#GetCaller"].traits["smithy.api#documentation"]+=" Now with more.";fs.writeFileSync(f,JSON.stringify(m))' ;;
  experimental) node --input-type=module -e 'import fs from "node:fs"; import { withExperimental } from "./scripts/model-channel-fixture.mjs"; fs.writeFileSync("model/model.json", JSON.stringify(withExperimental()))' ;;
  undocumented) node -e 'const fs=require("fs"),f="model/model.json",m=JSON.parse(fs.readFileSync(f));m.shapes["ai.caitlyn.v3#ConflictError"].traits["ai.caitlyn.traits#errorCodes"].push("BRAND_NEW_CODE");fs.writeFileSync(f,JSON.stringify(m))' ;;
  short-summary) node -e 'const fs=require("fs"),f="model/model.json",m=JSON.parse(fs.readFileSync(f));m.shapes["ai.caitlyn.v3#GetCaller"].traits["smithy.api#documentation"]="Gets it.";fs.writeFileSync(f,JSON.stringify(m))' ;;
esac
`,
  'scripts/generate.sh': `#!/usr/bin/env bash
set -e
cd "$(dirname "$0")/.."
case "$SCENARIO" in package|experimental|experimental-documentation|undocumented|short-summary) printf '// a new operation\\n' >> rust/caitlyn-sdk/src/lib.rs ;; esac
case "$SCENARIO" in documentation|documentation-stamp) printf '/// Now with more.\\n' >> rust/caitlyn-sdk/src/lib.rs ;; esac
echo generated
`,
  'scripts/cli-tree.sh': '#!/usr/bin/env bash\necho cli-tree\n',
  'scripts/prepare-model.mjs': "console.log('prepare-model');\n",
  // The description check reads the whole docs toolchain; here it reads the model's GetCaller summary alone
  'scripts/model-descriptions.mjs':
    "import fs from 'node:fs';\nconst doc = JSON.parse(fs.readFileSync('model/model.json', 'utf8')).shapes['ai.caitlyn.v3#GetCaller'].traits['smithy.api#documentation'];\n" +
    "if (doc === 'Gets it.') { console.error(`model-descriptions: 2 docs pages would get a meta description the docs build refuses:\\n  GetCaller (/sdk/get-caller/): its summary is 8 characters, \"${doc}\".`); process.exit(1); }\nconsole.log('model-descriptions');\n",
  'scripts/check-conformance.mjs': "console.log('conformance');\n",
  'scripts/go-tag.mjs': "import fs from 'node:fs';\nfs.appendFileSync(process.env.GO_TAGS, process.argv[2] + '\\n');\n",
  ...Object.fromEntries(['typescript', 'python', 'go', 'rust', 'cli'].map((s) => [`scripts/test-${s}.sh`, `#!/usr/bin/env bash\necho "${s} suite ran"\n[ "$FAIL" != ${s} ] || { echo "${s}: a case failed" >&2; exit 1; }\n`])),
};

/** A fresh project (bare, with main and a v0.11.0 tag) and app; returns a run function and the paths. */
function setup(name, { since = null, documentationAnswer = null, experimental = false, prerelease = false } = {}) {
  const dir = path.join(tmp, name);
  const seed = path.join(dir, 'seed');
  for (const file of REAL) {
    fs.mkdirSync(path.dirname(path.join(seed, file)), { recursive: true });
    fs.copyFileSync(path.join(root, file), path.join(seed, file));
  }
  for (const [file, text] of Object.entries(STUBS)) write(path.join(seed, file), text, 0o755);
  // model-diff.mjs answering documentation-only with something other than yes or no: the real module stays,
  // under another name, for everything else that imports it
  if (documentationAnswer !== null) {
    fs.renameSync(path.join(seed, 'scripts/model-diff.mjs'), path.join(seed, 'scripts/model-diff-real.mjs'));
    write(path.join(seed, 'scripts/model-diff.mjs'), `export * from './model-diff-real.mjs';\nif (process.argv[2] === 'documentation-only') console.log(${JSON.stringify(documentationAnswer)});\n`);
  }
  // Main's model as the app's rename leaves it (stability has preview and experimental), so the experimental scenario
  // adds only an operation
  write(path.join(seed, 'model/model.json'), JSON.stringify(withExperimental(undefined, { operation: experimental })));
  // A model with @since("next"), which prepare-model stamps with the lock's stampNext
  if (since) {
    const m = JSON.parse(fs.readFileSync(path.join(seed, 'model/model.json'), 'utf8'));
    m.shapes['ai.caitlyn.v3#GetCaller'].traits['ai.caitlyn.traits#since'] = 'next';
    write(path.join(seed, 'model/model.json'), JSON.stringify(m));
    const lock = JSON.parse(fs.readFileSync(path.join(seed, 'model/model.lock.json'), 'utf8'));
    write(path.join(seed, 'model/model.lock.json'), `${JSON.stringify({ ...lock, stampNext: since }, null, 2)}\n`);
  }
  write(path.join(seed, '.gitignore'), '/build/\n');
  write(path.join(seed, 'model/changes/.keep'), '');
  // Stand-ins for the generated conformance cases, which model:main commits as a directory
  write(path.join(seed, 'conformance/cases/examples.json'), '[]\n');
  // Main as the release v0.11.0 left it
  execFileSync('node', ['scripts/version.mjs', 'release', '0.11.0'], { cwd: seed, stdio: 'ignore' });
  git(seed, 'init', '-q');
  git(seed, 'add', '-A');
  git(seed, 'commit', '-q', '-m', 'main');
  git(seed, 'tag', 'v0.11.0');
  // Main after a beta: VERSION a pre-release, so main holds the beta channel's code
  if (prerelease) {
    execFileSync('node', ['scripts/version.mjs', 'release', '0.12.0-beta.1'], { cwd: seed, stdio: 'ignore' });
    git(seed, 'commit', '-q', '-am', 'beta');
    git(seed, 'tag', 'v0.12.0-beta.1');
  }
  const bare = path.join(dir, 'sdk.git');
  git(dir, 'init', '-q', '--bare', bare);
  git(seed, 'push', '-q', bare, 'HEAD:refs/heads/main', '--tags');
  const app = path.join(dir, 'app');
  write(path.join(app, 'smithy/scripts/build.sh'), '#!/usr/bin/env bash\necho "app model built"\n', 0o755);
  write(path.join(app, 'package.json'), '{"version":"5.159.0"}\n');
  git(app, 'init', '-q');
  git(app, 'add', '-A');
  git(app, 'commit', '-q', '-m', 'app');
  const appCommit = git(app, 'rev-parse', 'HEAD');
  const job = path.join(dir, 'job');
  git(dir, 'clone', '-q', bare, job);
  const base = git(bare, 'rev-parse', 'refs/heads/main');
  const goTags = path.join(dir, 'go-tags');
  fs.writeFileSync(goTags, '');
  const run = (scenario, extra = {}) =>
    spawnSync('bash', ['scripts/model-main.sh'], {
      cwd: job,
      encoding: 'utf8',
      env: { ...baseEnv, SCENARIO: scenario, APP_COMMIT: appCommit, APP_REPO: `file://${app}`, PUSH_URL: bare, GITLAB_TOKEN: 't', CI_SERVER_HOST: 'gitlab.example', CI_PROJECT_PATH: 'g/sdk', CI_DEFAULT_BRANCH: 'main', CI_PIPELINE_ID: '1', GO_TAGS: goTags, ...extra },
    });
  return { bare, job, base, run, goTags, app, appCommit };
}
const tags = (bare) => git(bare, 'tag', '-l').split('\n').filter(Boolean);
const files = (bare, ref) => git(bare, 'show', '--name-only', '--format=', ref).split('\n').filter(Boolean);

test("an app model main already has, with only the lock's provenance new, commits and tags nothing, and passes", () => {
  const r = setup('lock');
  const run = r.run('lock');
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /changes no package and nothing in model\/ apart from the lock's record/);
  assert.equal(git(r.bare, 'rev-parse', 'refs/heads/main'), r.base, 'main moved');
  assert.deepEqual(tags(r.bare), ['v0.11.0']);
  assert.equal(fs.readFileSync(r.goTags, 'utf8'), '');
  assert.doesNotMatch(run.stdout, /suite ran/, 'the suites ran for nothing');
});

test('a model change that changes no package is committed as docs(model), with no tag', () => {
  const r = setup('model');
  const run = r.run('model');
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /changes the model but no package: it is committed as docs\(model\), with no beta/);
  assert.match(git(r.bare, 'log', '-1', '--format=%s', 'main'), /^docs\(model\): the model of app commit \w{12}, which changes no package$/);
  assert.equal(git(r.bare, 'rev-parse', 'main^'), r.base);
  assert.ok(files(r.bare, 'main').includes('model/changes/next.json'));
  assert.ok(files(r.bare, 'main').includes('model/model.lock.json'));
  assert.ok(!files(r.bare, 'main').includes('VERSION'), 'the version moved');
  assert.deepEqual(tags(r.bare), ['v0.11.0']);
  assert.equal(fs.readFileSync(r.goTags, 'utf8'), '');
  for (const s of ['typescript', 'python', 'go', 'rust', 'cli']) assert.match(run.stdout, new RegExp(`${s} suite ran`));
});

test('a change to a package is a beta: the commit and its tag, with every stamped file at the beta version', () => {
  const r = setup('package');
  const run = r.run('package');
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /Beta 0\.12\.0-beta\.1, from app commit \w+\. The packages it changes:\n {2}caitlyn-sdk: rust\/caitlyn-sdk\/src\/lib\.rs/);
  assert.deepEqual(tags(r.bare).sort(), ['v0.11.0', 'v0.12.0-beta.1']);
  assert.equal(git(r.bare, 'rev-parse', 'v0.12.0-beta.1^{commit}'), git(r.bare, 'rev-parse', 'main'));
  assert.match(git(r.bare, 'log', '-1', '--format=%s', 'main'), /^feat\(model\): regenerate the SDKs from app commit/);
  assert.equal(git(r.bare, 'show', 'main:VERSION'), '0.12.0-beta.1');
  assert.equal(fs.readFileSync(r.goTags, 'utf8'), '0.12.0-beta.1\n');
});

test('a model whose documentation alone changed is committed as docs(model) with the regenerated code, no tag, and Release: none', () => {
  const r = setup('documentation');
  const run = r.run('documentation');
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /changes only the model's documentation, so these packages differ from main only in\ntheir doc comments:\n {2}caitlyn-sdk: rust\/caitlyn-sdk\/src\/lib\.rs/);
  assert.doesNotMatch(run.stdout, /^Beta /m);
  const message = git(r.bare, 'log', '-1', '--format=%B', 'main');
  assert.match(message, /^docs\(model\): the model of app commit \w{12}, which changes only documentation\n/);
  assert.match(message, /^Release: none \(only the model's documentation changed\)$/m);
  assert.ok(noRelease(message), 'the release analyzer would count the commit model:main makes');
  assert.doesNotMatch(message, /^Beta:/m);
  assert.equal(git(r.bare, 'rev-parse', 'main^'), r.base);
  // The snapshot and the regenerated code reach main, so the docs read them; the version stays main's
  for (const f of ['model/model.json', 'model/model.lock.json', 'rust/caitlyn-sdk/src/lib.rs']) assert.ok(files(r.bare, 'main').includes(f), f);
  assert.ok(!files(r.bare, 'main').includes('VERSION'), 'the version moved');
  assert.deepEqual(tags(r.bare), ['v0.11.0']);
  assert.equal(fs.readFileSync(r.goTags, 'utf8'), '');
  for (const s of ['typescript', 'python', 'go', 'rust', 'cli']) assert.match(run.stdout, new RegExp(`${s} suite ran`));
});

test('a description change with @since("next") is a beta when the stamp moves: the SDKs send the new release', () => {
  const r = setup('documentation-stamp', { since: '5.159.0' });
  const run = r.run('documentation-stamp');
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /^Beta 0\.12\.0-beta\.1, from app commit/m);
  assert.deepEqual(tags(r.bare).sort(), ['v0.11.0', 'v0.12.0-beta.1']);
  // The same stamp on both sides: documentation only
  const same = setup('documentation-same-stamp', { since: '5.160.0' });
  const again = same.run('documentation-stamp');
  assert.equal(again.status, 0, again.stdout + again.stderr);
  assert.match(git(same.bare, 'log', '-1', '--format=%s', 'main'), /which changes only documentation$/);
  assert.deepEqual(tags(same.bare), ['v0.11.0']);
});

test('anything but an exact yes from the documentation check cuts a beta, as before the check', () => {
  for (const answer of ['', 'Yes', 'yes, probably']) {
    const r = setup(`documentation-answer-${answer.replace(/\W+/g, '-') || 'empty'}`, { documentationAnswer: answer });
    const run = r.run('documentation');
    assert.equal(run.status, 0, run.stdout + run.stderr);
    assert.match(run.stdout, /^Beta 0\.12\.0-beta\.1, from app commit/m, `answer ${JSON.stringify(answer)}`);
    assert.deepEqual(tags(r.bare).sort(), ['v0.11.0', 'v0.12.0-beta.1']);
  }
});

test('after a stable release, a description change with an experimental operation in the model is a beta', () => {
  // VERSION 0.11.0: main holds the stable channel's code, without the experimental operation this job generates
  const r = setup('documentation-stable-experimental', { experimental: true });
  const run = r.run('documentation');
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /main holds the stable channel's code \(VERSION 0\.11\.0\) and\nthe model has an experimental operation/);
  assert.match(run.stdout, /^Beta 0\.12\.0-beta\.1, from app commit/m);
  assert.deepEqual(tags(r.bare).sort(), ['v0.11.0', 'v0.12.0-beta.1']);
  // For the stable channel only a description changed: the next stable release doesn't count the beta
  assert.match(git(r.bare, 'log', '-1', '--format=%B', 'main'), /^Stable-Release: none \(for the stable channel, only documentation changed\)$/m);
  assert.ok(noRelease(git(r.bare, 'log', '-1', '--format=%B', 'main')));
  // After a beta, main holds the beta channel's code, experimental operation included: documentation only
  const beta = setup('documentation-beta-experimental', { experimental: true, prerelease: true });
  const again = beta.run('documentation');
  assert.equal(again.status, 0, again.stdout + again.stderr);
  assert.match(git(beta.bare, 'log', '-1', '--format=%s', 'main'), /which changes only documentation$/);
  assert.deepEqual(tags(beta.bare).sort(), ['v0.11.0', 'v0.12.0-beta.1']);
  assert.equal(git(beta.bare, 'show', 'main:VERSION'), '0.12.0-beta.1');
});

test("a change to an experimental operation with a reworded stable operation's description is a beta with Stable-Release: none", () => {
  const r = setup('experimental-documentation', { experimental: true, prerelease: true });
  const run = r.run('experimental-documentation');
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /^Beta 0\.12\.0-beta\.2, from app commit/m);
  assert.match(run.stdout, /For the stable channel it changes only documentation/);
  const message = git(r.bare, 'log', '-1', '--format=%B', 'main');
  assert.match(message, /^Beta: v0\.12\.0-beta\.2\nStable-Release: none \(for the stable channel, only documentation changed\)$/m);
  assert.ok(noRelease(message), 'the next stable release would count it');
});

test('an app commit named by a branch or an upper-case sha is written as its lower-case sha, so Release: none counts', () => {
  for (const [name, named] of [['branch', () => 'main'], ['upper', (sha) => sha.toUpperCase()]]) {
    const r = setup(`documentation-app-${name}`);
    const run = r.run('documentation', { APP_COMMIT: named(r.appCommit) });
    assert.equal(run.status, 0, run.stdout + run.stderr);
    const message = git(r.bare, 'log', '-1', '--format=%B', 'main');
    assert.equal(message.split('\n')[0], `docs(model): the model of app commit ${r.appCommit.slice(0, 12)}, which changes only documentation`, name);
    assert.ok(noRelease(message), name);
  }
});

test('a suite that fails fails the job, after every suite has run, and nothing is pushed', () => {
  const r = setup('fail');
  const run = r.run('package', { FAIL: 'go' });
  assert.notEqual(run.status, 0);
  assert.match(run.stderr, /Failed: go \(their logs are above/);
  for (const s of ['typescript', 'python', 'rust', 'cli']) assert.match(run.stdout, new RegExp(`${s} suite ran`), `${s} did not run to its end`);
  assert.match(run.stdout, /go: a case failed[\s\S]*go: exit 1/);
  assert.equal(git(r.bare, 'rev-parse', 'refs/heads/main'), r.base);
  assert.deepEqual(tags(r.bare), ['v0.11.0']);
});

test("a model the CLI's tests fail on fails the job, and nothing is pushed (SDK #57)", () => {
  const r = setup('cli-fails');
  const run = r.run('package', { FAIL: 'cli' });
  assert.notEqual(run.status, 0);
  assert.match(run.stderr, /Failed: cli \(their logs are above/);
  assert.match(run.stdout, /cli: a case failed[\s\S]*cli: exit 1/);
  assert.equal(git(r.bare, 'rev-parse', 'refs/heads/main'), r.base);
  assert.deepEqual(tags(r.bare), ['v0.11.0']);
});

test('a beta that changes only an experimental operation says Stable-Release: none, so no stable release counts it', () => {
  const r = setup('experimental');
  const run = r.run('experimental');
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /It changes only the beta channel \(experimental operations\): the commit says Stable-Release: none/);
  assert.deepEqual(tags(r.bare).sort(), ['v0.11.0', 'v0.12.0-beta.1']);
  assert.match(git(r.bare, 'log', '-1', '--format=%B', 'main'), /^Beta: v0\.12\.0-beta\.1\nStable-Release: none \(only experimental operations changed/m);
});

test('a beta that changes what the stable channel has carries no Stable-Release trailer', () => {
  const r = setup('stable-too');
  const run = r.run('package');
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.doesNotMatch(git(r.bare, 'log', '-1', '--format=%B', 'main'), /Stable-Release/);
});

test('a model with a summary too short for its docs page fails before the suites, names it, and commits nothing', () => {
  const r = setup('short-summary');
  const run = r.run('short-summary');
  assert.notEqual(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stderr, /model-descriptions: .*\n  GetCaller \(\/sdk\/get-caller\/\): its summary is 8 characters, "Gets it\."/);
  assert.equal(git(r.bare, 'rev-parse', 'refs/heads/main'), r.base, 'main moved');
  assert.deepEqual(tags(r.bare), ['v0.11.0']);
  assert.equal(fs.readFileSync(r.goTags, 'utf8'), '');
  assert.doesNotMatch(run.stdout, /suite ran/, 'the suites ran');
});

test('a model with an error code that has no text in docs/error-codes.mjs fails before the suites, and commits nothing', () => {
  const r = setup('undocumented');
  const run = r.run('undocumented');
  assert.notEqual(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stderr, /error-code-texts: the model has error codes with no text in docs\/error-codes\.mjs.*BRAND_NEW_CODE \(ConflictError\)/);
  assert.equal(git(r.bare, 'rev-parse', 'refs/heads/main'), r.base, 'main moved');
  assert.deepEqual(tags(r.bare), ['v0.11.0']);
  assert.equal(fs.readFileSync(r.goTags, 'utf8'), '');
  assert.doesNotMatch(run.stdout, /suite ran/, 'the suites ran');
});
