// Tests for scripts/release-beta.sh, the release:beta job, end to end against local repositories: a bare one standing
// in for this project on GitLab (PUSH_URL and the clone's origin), holding this checkout's tree with a history made for
// each case, and a 1-deep clone of it standing in for the job's checkout, so the history it needs has to be fetched.
// The decision (what merged since the tag before) is release-notes.mjs's and package-inputs.mjs's own; only the Go
// tag, which calls GitLab, is a stand-in. The CI job release:scripts runs it:
//   node --test scripts/release-beta.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'release-beta-'));
const env0 = { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.com', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.com', GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
const git = (cwd, ...a) => execFileSync('git', a, { cwd, env: env0, encoding: 'utf8' }).trim();

// This checkout's tree once, with its scripts as they are here (committed or not: they are what is tested), main as the
// release v0.11.0 left it, and a Go tag that records the version instead of calling GitLab
const seed = path.join(tmp, 'seed');
fs.mkdirSync(seed);
execFileSync('sh', ['-c', `git -C "${root}" archive HEAD | tar -x -C "${seed}"`]);
for (const f of fs.readdirSync(path.join(root, 'scripts')).filter((f) => /\.(mjs|sh)$/.test(f))) fs.copyFileSync(path.join(root, 'scripts', f), path.join(seed, 'scripts', f));
fs.writeFileSync(path.join(seed, 'scripts/go-tag.mjs'), "import fs from 'node:fs';\nfs.appendFileSync(process.env.GO_TAGS, process.argv[2] + '\\n');\n");
execFileSync('node', ['scripts/version.mjs', 'release', '0.11.0'], { cwd: seed, stdio: 'ignore' });

/**
 * A project whose main is the seed, tagged v0.11.0, then `history` (each step changes files and commits, and may tag),
 * pushed to a bare repository; and the job's checkout, a 1-deep clone of main. Returns a run function and the paths.
 */
function setup(name, history) {
  const dir = path.join(tmp, name);
  const work = path.join(dir, 'work');
  fs.cpSync(seed, work, { recursive: true });
  git(work, 'init', '-q', '-b', 'main');
  git(work, 'add', '-A');
  git(work, 'commit', '-q', '-m', 'chore: the tree');
  git(work, 'tag', 'v0.11.0');
  const commit = (message, files) => {
    for (const [file, text] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(work, file)), { recursive: true });
      if (text === null) fs.appendFileSync(path.join(work, file), '\n# a change\n');
      else fs.writeFileSync(path.join(work, file), text);
    }
    git(work, 'add', '-A');
    git(work, 'commit', '-q', '-m', message);
  };
  history({ commit, work, tag: (t) => git(work, 'tag', '-a', t, '-m', t) });
  const bare = path.join(dir, 'sdk.git');
  git(dir, 'init', '-q', '--bare', '-b', 'main', bare);
  git(work, 'push', '-q', bare, 'HEAD:refs/heads/main', '--tags');
  const job = path.join(dir, 'job');
  git(dir, 'clone', '-q', '--depth', '1', `file://${bare}`, job);
  const goTags = path.join(dir, 'go-tags');
  fs.writeFileSync(goTags, '');
  const base = git(bare, 'rev-parse', 'refs/heads/main');
  const run = () =>
    spawnSync('bash', ['scripts/release-beta.sh'], {
      cwd: job,
      encoding: 'utf8',
      env: { ...env0, PUSH_URL: bare, GITLAB_TOKEN: 't', CI_SERVER_HOST: 'gitlab.example', CI_PROJECT_PATH: 'g/sdk', CI_DEFAULT_BRANCH: 'main', CI_PIPELINE_ID: '1', GO_TAGS: goTags },
    });
  return { bare, base, run, goTags };
}
const tags = (bare) => git(bare, 'tag', '-l').split('\n').filter(Boolean).sort();
const PYTHON = 'python/caitlyn-core/src/caitlyn_core/__init__.py';

test('nothing that makes a release since the last stable release: no beta, and exit 0', () => {
  const r = setup('nothing', ({ commit }) => {
    commit('docs: a clearer getting started', { 'docs/getting-started.md': null });
    commit('test(conformance): one more case', { 'conformance/cases/protocol.json': null });
  });
  const run = r.run();
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /The next beta is 0\.12\.0-beta\.1; it would follow v0\.11\.0\./);
  assert.match(run.stdout, /Nothing that makes a release has merged since v0\.11\.0/);
  assert.deepEqual(tags(r.bare), ['v0.11.0']);
  assert.equal(git(r.bare, 'rev-parse', 'refs/heads/main'), r.base, 'main moved');
  assert.equal(fs.readFileSync(r.goTags, 'utf8'), '');
});

test('a package change whose only change file is `entry: none`: no beta, and exit 0', () => {
  const r = setup('entry-none', ({ commit }) => {
    commit('feat: groundwork for the operations to come', {
      [PYTHON]: null,
      'changes/groundwork.md': '---\ntype: feat\nentry: none\nsummary: groundwork for the operations to come\n---\n',
    });
  });
  const run = r.run();
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /Nothing that makes a release has merged since v0\.11\.0/);
  assert.deepEqual(tags(r.bare), ['v0.11.0']);
  assert.equal(git(r.bare, 'rev-parse', 'refs/heads/main'), r.base, 'main moved');
});

test('a fix since the last stable release is the first beta of the next version: a stamped commit on main, its tag and the Go tag', () => {
  const r = setup('fix', ({ commit }) => {
    commit('fix(python): retry a 503 once more', { [PYTHON]: null });
  });
  const run = r.run();
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /Beta 0\.12\.0-beta\.1, from main at \w{12}\. The packages it changes:\n {2}caitlyn-core/);
  assert.match(run.stdout, /retry a 503 once more/, 'the notes');
  assert.deepEqual(tags(r.bare), ['v0.11.0', 'v0.12.0-beta.1']);
  // The tag is main's new commit, on top of the tested one: not semantic-release's chore(release), and no CHANGELOG.md
  assert.equal(git(r.bare, 'rev-parse', 'v0.12.0-beta.1^{commit}'), git(r.bare, 'rev-parse', 'refs/heads/main'));
  assert.equal(git(r.bare, 'rev-parse', 'refs/heads/main^'), r.base);
  const subject = git(r.bare, 'log', '-1', '--format=%s', 'main');
  assert.match(subject, /^build\(beta\): v0\.12\.0-beta\.1, from main at \w{12}$/);
  assert.match(git(r.bare, 'log', '-1', '--format=%B', 'main'), /^Beta: v0\.12\.0-beta\.1$/m);
  const files = git(r.bare, 'show', '--name-only', '--format=', 'main').split('\n');
  assert.ok(files.includes('VERSION') && !files.includes('CHANGELOG.md'), files.join(', '));
  // Every stamped file names the beta, as release:version checks on the tag
  const check = path.join(path.dirname(r.bare), 'check');
  git(path.dirname(r.bare), 'clone', '-q', '--depth', '1', '--branch', 'v0.12.0-beta.1', `file://${r.bare}`, check);
  execFileSync('node', ['scripts/version.mjs', 'check', '0.12.0-beta.1'], { cwd: check, stdio: 'ignore' });
  assert.equal(fs.readFileSync(r.goTags, 'utf8'), '0.12.0-beta.1\n');
});

test("numbering carries on from a model:main beta, and the notes count from that beta", () => {
  const r = setup('after-model-main', ({ commit, work, tag }) => {
    commit('feat(model): regenerate the SDKs from app commit 0123456789ab', { 'rust/caitlyn-sdk/src/lib.rs': null });
    execFileSync('node', ['scripts/version.mjs', 'release', '0.12.0-beta.1'], { cwd: work, stdio: 'ignore' });
    git(work, 'commit', '-q', '-am', 'chore: the beta version');
    tag('v0.12.0-beta.1');
    commit('fix(python): a wait that ends on its own status', { [PYTHON]: null });
  });
  const run = r.run();
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /The next beta is 0\.12\.0-beta\.2; it would follow v0\.12\.0-beta\.1\./);
  assert.match(run.stdout, /a wait that ends on its own status/);
  assert.doesNotMatch(run.stdout, /regenerate the SDKs/, "the model:main beta's own change is in the notes again");
  assert.deepEqual(tags(r.bare), ['v0.11.0', 'v0.12.0-beta.1', 'v0.12.0-beta.2']);
  assert.equal(git(r.bare, 'rev-parse', 'v0.12.0-beta.2^{commit}'), git(r.bare, 'rev-parse', 'refs/heads/main'));
  assert.equal(fs.readFileSync(r.goTags, 'utf8'), '0.12.0-beta.2\n');
});

test('a pipeline older than main refuses, and pushes nothing', () => {
  const r = setup('moved', ({ commit }) => {
    commit('fix(python): retry a 503 once more', { [PYTHON]: null });
  });
  // Main moves after the pipeline's checkout
  const other = path.join(path.dirname(r.bare), 'other');
  git(path.dirname(r.bare), 'clone', '-q', `file://${r.bare}`, other);
  fs.appendFileSync(path.join(other, 'docs/getting-started.md'), '\nmore\n');
  git(other, 'commit', '-q', '-am', 'docs: more');
  git(other, 'push', '-q', 'origin', 'HEAD:main');
  const moved = git(r.bare, 'rev-parse', 'refs/heads/main');
  const run = r.run();
  assert.notEqual(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stderr, /main moved while this job ran.*Run release:beta again from a pipeline of the newest main/s);
  assert.deepEqual(tags(r.bare), ['v0.11.0']);
  assert.equal(git(r.bare, 'rev-parse', 'refs/heads/main'), moved);
  assert.equal(fs.readFileSync(r.goTags, 'utf8'), '');
});
