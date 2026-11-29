// Tests for scripts/gitlab-release.mjs (a beta tag's GitLab release) against a stand-in for GitLab's releases API, in a
// throwaway repository with its tags, and for the notes it publishes (scripts/release-notes.mjs betaNotes: one beta's
// own changes). The CI job release:scripts runs it:
//   node --test scripts/gitlab-release.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { execFile, execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gitlab-release-'));
test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
const env0 = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.com', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.com' };

// A repository with the script, a stable tag and an annotated beta tag made at 17:43:25 in Auckland (+13:00), which is
// 2026-11-29T04:43:25Z
const repo = path.join(tmp, 'repo');
fs.mkdirSync(path.join(repo, 'scripts'), { recursive: true });
fs.copyFileSync(path.join(root, 'scripts/gitlab-release.mjs'), path.join(repo, 'scripts/gitlab-release.mjs'));
const git = (...a) => execFileSync('git', a, { cwd: repo, env: { ...env0, GIT_COMMITTER_DATE: '2026-11-29T17:43:25+13:00' }, encoding: 'utf8' }).trim();
git('init', '-q');
git('add', '-A');
git('commit', '-q', '-m', 'main');
git('tag', 'v0.11.0');
git('tag', '-a', 'v0.12.0-beta.2', '-m', 'Beta 0.12.0-beta.2');
const notes = path.join(tmp, 'notes.md');
fs.writeFileSync(notes, '# [0.12.0-beta.2](https://github.com/caitlyn-ai/sdk/compare/v0.12.0-beta.1...v0.12.0-beta.2) (2026-11-29)\n\n### Features\n\n* only this beta\n');

/** A stand-in for GitLab's releases API, with `releases` (tag → release) to start from. Records every request. */
async function gitlab(releases = {}) {
  const calls = [];
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      calls.push({ method: req.method, url: req.url, body: body ? JSON.parse(body) : null, auth: req.headers['private-token'] ?? req.headers['job-token'] });
      const m = req.url.match(/^\/api\/v4\/projects\/857\/releases(?:\/(.+))?$/);
      if (!m) return res.writeHead(404).end('{}');
      const tag = m[1] && decodeURIComponent(m[1]);
      if (req.method === 'GET') return releases[tag] ? res.writeHead(200).end(JSON.stringify(releases[tag])) : res.writeHead(404).end('{"message":"404 Not Found"}');
      const b = JSON.parse(body);
      if (req.method === 'POST') {
        if (releases[b.tag_name]) return res.writeHead(409).end('{"message":"Release already exists"}');
        releases[b.tag_name] = b;
        return res.writeHead(201).end(JSON.stringify(b));
      }
      if (req.method === 'PUT') {
        releases[tag] = { ...releases[tag], ...b };
        return res.writeHead(200).end(JSON.stringify(releases[tag]));
      }
      res.writeHead(405).end('{}');
    });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/api/v4`;
  return { calls, releases, url, close: () => new Promise((r) => server.close(r)) };
}

const run = (g, args, extra = {}) =>
  new Promise((resolve) => {
    execFile('node', ['scripts/gitlab-release.mjs', ...args], { cwd: repo, env: { ...env0, TZ: 'Pacific/Auckland', CI_API_V4_URL: g.url, CI_PROJECT_ID: '857', GITLAB_TOKEN: 'token', ...extra } }, (err, stdout, stderr) =>
      resolve({ code: err ? err.code : 0, stdout, stderr }),
    );
  });

test('a beta tag gets a release named for it, with its own notes, released at the tag\'s date', async () => {
  const g = await gitlab();
  try {
    const r = await run(g, ['0.12.0-beta.2', '--notes', notes]);
    assert.equal(r.code, 0, r.stderr);
    assert.match(r.stdout, /^Created the GitLab release v0\.12\.0-beta\.2, released 2026-11-29T04:43:25Z/m);
    const post = g.calls.find((c) => c.method === 'POST');
    assert.deepEqual(post.body, { name: 'v0.12.0-beta.2', tag_name: 'v0.12.0-beta.2', description: fs.readFileSync(notes, 'utf8'), released_at: '2026-11-29T04:43:25Z' });
    assert.equal(post.auth, 'token');
  } finally {
    await g.close();
  }
});

test('running it again updates the release instead of failing', async () => {
  const g = await gitlab({ 'v0.12.0-beta.2': { name: 'v0.12.0-beta.2', tag_name: 'v0.12.0-beta.2', description: 'every change since v0.11.0', released_at: '2026-11-30T00:00:00Z' } });
  try {
    const r = await run(g, ['v0.12.0-beta.2', '--notes', notes]);
    assert.equal(r.code, 0, r.stderr);
    assert.match(r.stdout, /^Updated the GitLab release v0\.12\.0-beta\.2/m);
    assert.ok(!g.calls.some((c) => c.method === 'POST'), 'it tried to create the release again');
    assert.equal(g.calls.find((c) => c.method === 'PUT').url, '/api/v4/projects/857/releases/v0.12.0-beta.2');
    assert.equal(g.releases['v0.12.0-beta.2'].description, fs.readFileSync(notes, 'utf8'));
    assert.equal(g.releases['v0.12.0-beta.2'].released_at, '2026-11-29T04:43:25Z');
  } finally {
    await g.close();
  }
});

test("a stable tag's release is left to semantic-release: no API call", async () => {
  const g = await gitlab();
  try {
    const r = await run(g, ['0.11.0', '--notes', notes]);
    assert.equal(r.code, 0, r.stderr);
    assert.match(r.stdout, /v0\.11\.0 is a stable release: semantic-release creates its GitLab release/);
    assert.deepEqual(g.calls, []);
  } finally {
    await g.close();
  }
});

test('with only the job token it uses that; a missing tag or internal links publish nothing', async () => {
  const g = await gitlab();
  try {
    const job = await run(g, ['0.12.0-beta.2', '--notes', notes], { GITLAB_TOKEN: '', CI_JOB_TOKEN: 'job' });
    assert.equal(job.code, 0, job.stderr);
    assert.equal(g.calls.find((c) => c.method === 'POST').auth, 'job');
    const missing = await run(g, ['0.12.0-beta.9', '--notes', notes]);
    assert.notEqual(missing.code, 0);
    assert.match(missing.stderr, /There is no tag v0\.12\.0-beta\.9/);
    const internal = path.join(tmp, 'internal.md');
    fs.writeFileSync(internal, 'See https://git.customd.com/custom-d/caitlyn/sdk/-/merge_requests/1\n');
    const refused = await run(g, ['0.12.0-beta.2', '--notes', internal]);
    assert.notEqual(refused.code, 0);
    assert.match(refused.stderr, /name git\.customd\.com; not publishing them/);
    assert.equal(g.calls.filter((c) => c.method !== 'GET').length, 1, 'something was published after the first');
  } finally {
    await g.close();
  }
});

// The notes themselves, in a repository of their own: this checkout's tree, with a history of a stable release, two
// betas and the stable release of their version after them (as v0.12.0 followed v0.12.0-beta.2), so a beta's notes
// are still made once its version has shipped
const notesRepo = path.join(tmp, 'notes');
fs.mkdirSync(notesRepo);
execFileSync('sh', ['-c', `git -C "${root}" archive HEAD | tar -x -C "${notesRepo}"`]);
// The scripts as this checkout has them, committed or not: they are what is tested
for (const f of fs.readdirSync(path.join(root, 'scripts')).filter((f) => f.endsWith('.mjs'))) fs.copyFileSync(path.join(root, 'scripts', f), path.join(notesRepo, 'scripts', f));
const ngit = (...a) => execFileSync('git', a, { cwd: notesRepo, env: env0, encoding: 'utf8' }).trim();
const commit = (file, message) => {
  fs.appendFileSync(path.join(notesRepo, file), '\n# a change\n');
  ngit('commit', '-q', '-am', message);
};
ngit('init', '-q');
ngit('add', '-A');
ngit('commit', '-q', '-m', 'chore: the tree');
ngit('tag', 'v0.11.0');
commit('python/caitlyn-core/src/caitlyn_core/_retry.py', 'fix(python): the first beta retries a 503');
ngit('tag', '-a', 'v0.12.0-beta.1', '-m', 'Beta 0.12.0-beta.1');
commit('rust/caitlyn-sdk-core/src/client.rs', 'fix(rust): the second beta waits longer');
ngit('tag', '-a', 'v0.12.0-beta.2', '-m', 'Beta 0.12.0-beta.2');
commit('docs/getting-started.md', 'chore(release): 0.12.0');
ngit('tag', 'v0.12.0');
// The checkout CI has: a shallow clone (GitLab clones 20 commits deep, whatever GIT_DEPTH a job asks for), here 3 deep,
// so it has the betas and v0.12.0 but not v0.11.0, the release the first beta counts from. Before betaNotes deepened
// to it, that is what failed in CI: "v0.12.0-beta.1 is not a beta since the last stable release".
const clone = (name) => {
  const dir = path.join(tmp, name);
  execFileSync('git', ['clone', '-q', '--depth', '3', `file://${notesRepo}`, dir], { env: env0 });
  assert.equal(execFileSync('git', ['rev-parse', '--is-shallow-repository'], { cwd: dir, encoding: 'utf8' }).trim(), 'true');
  assert.equal(execFileSync('git', ['tag', '--list', 'v0.11.0'], { cwd: dir, encoding: 'utf8' }).trim(), '', 'the shallow clone has v0.11.0');
  return dir;
};
const shallow = clone('shallow');
const beta = (v) => execFileSync('node', ['scripts/release-notes.mjs', 'beta', v], { cwd: shallow, encoding: 'utf8' });

test("a beta's notes are only its own changes, from the tag before it, even after its version has shipped stable, in a shallow checkout", () => {
  const first = beta('0.12.0-beta.1');
  assert.match(first.split('\n')[0], /^# \[0\.12\.0-beta\.1\]\(https:\/\/github\.com\/caitlyn-ai\/sdk\/compare\/v0\.11\.0\.\.\.v0\.12\.0-beta\.1\)/);
  assert.match(first, /the first beta retries a 503/);
  assert.doesNotMatch(first, /the second beta waits longer/);
  const second = beta('0.12.0-beta.2');
  assert.match(second.split('\n')[0], /^# \[0\.12\.0-beta\.2\]\(https:\/\/github\.com\/caitlyn-ai\/sdk\/compare\/v0\.12\.0-beta\.1\.\.\.v0\.12\.0-beta\.2\)/);
  assert.match(second, /the second beta waits longer/);
  assert.doesNotMatch(second, /the first beta retries a 503/);
  // A stable version is no beta
  const stable = spawnSync('node', ['scripts/release-notes.mjs', 'beta', '0.12.0'], { cwd: shallow, encoding: 'utf8' });
  assert.notEqual(stable.status, 0);
  assert.match(stable.stderr, /there is no beta tag v0\.12\.0 here/);
});

test('a shallow checkout that cannot fetch the rest refuses a first beta, rather than notes counted from nowhere', () => {
  const cut = clone('cut-off');
  execFileSync('git', ['remote', 'set-url', 'origin', `file://${path.join(tmp, 'no-such-repository')}`], { cwd: cut });
  const r = spawnSync('node', ['scripts/release-notes.mjs', 'beta', '0.12.0-beta.1'], { cwd: cut, encoding: 'utf8' });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /history is shallow, and deepening it to the tag before v0\.12\.0-beta\.1 failed, so the release before it can't be told/);
});
