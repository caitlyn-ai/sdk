// Tests for scripts/git-history.mjs: each need, in a 3-deep clone of a repository with a release history, reaches what
// it needs and fetches far less than the whole history (the commits are counted), and says it can't tell when the
// remote can't be reached. The CI job release:scripts runs it:
//   node --test scripts/git-history.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { gitHistory } from './git-history.mjs';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'git-history-'));
test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
const env = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.com', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.com' };
const gitIn = (cwd) => (...a) => execFileSync('git', a, { cwd, env, encoding: 'utf8' }).trim();

// The remote: main with 200 commits (v0.1.0 at 20, a file changed only at 40, v0.2.0-beta.1 at 90, v0.2.0 at 100), a
// merge request branched from main at 150 with 5 commits of its own, and 30 more on main since
const upstream = path.join(tmp, 'upstream');
fs.mkdirSync(upstream);
const up = gitIn(upstream);
up('init', '-q', '-b', 'main');
up('config', 'uploadpack.allowAnySHA1InWant', 'true');
let t = Date.parse('2026-01-01T00:00:00Z') / 1000;
const commit = (msg, file = 'log.txt') => {
  fs.appendFileSync(path.join(upstream, file), `${msg}\n`);
  up('add', '-A');
  t += 3600;
  execFileSync('git', ['commit', '-q', '-m', msg], { cwd: upstream, env: { ...env, GIT_AUTHOR_DATE: `${t} +0000`, GIT_COMMITTER_DATE: `${t} +0000` } });
  return up('rev-parse', 'HEAD');
};
for (let i = 1; i <= 150; i++) {
  commit(`main ${i}`, i === 40 ? 'old.txt' : 'log.txt');
  if (i === 20) up('tag', 'v0.1.0');
  if (i === 90) up('tag', '-a', 'v0.2.0-beta.1', '-m', 'beta');
  if (i === 100) up('tag', 'v0.2.0');
}
const branchPoint = up('rev-parse', 'HEAD');
up('checkout', '-q', '-b', 'the-mr');
for (let i = 1; i <= 5; i++) commit(`mr ${i}`);
up('checkout', '-q', 'main');
let onMainSince;
for (let i = 151; i <= 180; i++) onMainSince = commit(`main ${i}`);
up('checkout', '-q', 'the-mr');
const total = Number(up('rev-list', '--count', '--all'));

let n = 0;
/** A 3-deep clone of the merge request's branch, as CI checks it out. */
function clone() {
  const dir = path.join(tmp, `clone-${n++}`);
  execFileSync('git', ['clone', '-q', '--depth', '3', '--branch', 'the-mr', '--no-tags', `file://${upstream}`, dir], { env });
  assert.equal(gitIn(dir)('rev-parse', '--is-shallow-repository'), 'true');
  return { dir, h: gitHistory({ cwd: dir }), count: () => Number(gitIn(dir)('rev-list', '--count', '--all')) };
}

test("the merge base: HEAD's commits, the one it branched from, and the target branch down to it", () => {
  const c = clone();
  assert.equal(c.h.mergeBase('main'), branchPoint);
  // Exactly what it needs: its 5 own commits, the branch point, and main's 30 since then
  console.log(`merge base: ${c.count()} of ${total} commits`);
  assert.equal(c.count(), 36, `${c.count()} of ${total} commits`);
});

test('a tag or commit, fetched by name, and whether it is in the history', () => {
  const c = clone();
  assert.equal(c.h.connect('v0.2.0'), true);
  assert.ok(c.count() < total, `${c.count()} of ${total} commits`);
  // A commit main has but the merge request doesn't is not in its history
  assert.equal(c.h.connect(onMainSince), false);
  assert.equal(c.h.connect('v9.9.9'), null, 'a tag that does not exist is not knowing');
});

test('the last stable release in a history: v0.2.0, not the beta before it, nor v0.1.0', () => {
  const c = clone();
  assert.equal(c.h.lastStable('HEAD'), 'v0.2.0');
  assert.equal(gitIn(c.dir)('rev-parse', 'v0.2.0^{commit}'), up('rev-parse', 'v0.2.0^{commit}'));
  // Exactly down to commit 100: its 5 own commits and main's 51 from 150 back to 100
  console.log(`last stable: ${c.count()} of ${total} commits`);
  assert.equal(c.count(), 56, `${c.count()} of ${total} commits`);
  assert.ok(!gitIn(c.dir)('tag', '--list').includes('v0.1.0'));
});

test("a tag's files without its history", () => {
  const c = clone();
  const before = c.count();
  assert.equal(c.h.tagTips(['v0.1.0']), true);
  assert.equal(gitIn(c.dir)('show', 'v0.1.0:log.txt').split('\n').length, 20);
  assert.equal(c.count(), before + 1);
});

test('paths dated by the commit that changed them, not the shallow edge', () => {
  const c = clone();
  assert.equal(c.h.dated([['old.txt'], ['log.txt']]), true);
  assert.equal(gitIn(c.dir)('log', '-1', '--format=%s', '--', 'old.txt'), 'main 40');
});

test("a remote it can't reach: it says it can't tell", () => {
  const c = clone();
  gitIn(c.dir)('remote', 'set-url', 'origin', `file://${path.join(tmp, 'nowhere')}`);
  assert.equal(c.h.mergeBase('main'), null);
  assert.equal(c.h.lastStable('HEAD'), null);
  assert.equal(c.h.connect('v0.2.0'), null);
  assert.equal(c.h.dated([['old.txt']]), false);
});

test('fetching tags with their own commit only never shortens the history already fetched', () => {
  const c = clone();
  assert.equal(c.h.lastStable('HEAD'), 'v0.2.0');
  const deep = c.count();
  assert.equal(c.h.tagTips(['v0.1.0', 'v0.2.0-beta.1']), true);
  // The two tags' commits at most, and nothing lost
  assert.ok(c.count() >= deep && c.count() <= deep + 2, `${deep} commits before, ${c.count()} after: the history down to v0.2.0 was cut short`);
  assert.equal(gitIn(c.dir)('merge-base', '--is-ancestor', 'v0.2.0', 'HEAD'), '');
  // And the needs after it still hold
  assert.equal(c.h.mergeBase('main'), branchPoint);
  assert.ok(c.count() >= deep);
});
