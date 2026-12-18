// scripts/docs-footer-current.mjs: exit 0 while the commit is main's head, 12 (and build/docs/footer-refresh-skipped) once
// main has moved on, anything else when main's head can't be read. Runs the script in a scratch directory with a fake
// `git` first on PATH, so nothing leaves the machine.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const SCRIPT = new URL('./docs-footer-current.mjs', import.meta.url).pathname;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'docs-footer-current-'));
test.after(() => fs.rmSync(dir, { recursive: true, force: true }));

// The fake git prints FAKE_LS_REMOTE for `git ls-remote -- <url> refs/heads/<branch>`, or fails with FAKE_GIT_FAIL
const bin = path.join(dir, 'bin');
fs.mkdirSync(bin);
fs.writeFileSync(
  path.join(bin, 'git'),
  `#!/bin/sh
[ "$1 $2 $4" = "ls-remote -- refs/heads/main" ] || { echo "unexpected: $*" >&2; exit 2; }
[ -n "$FAKE_GIT_FAIL" ] && { echo "fatal: $FAKE_GIT_FAIL" >&2; exit 128; }
printf '%s' "$FAKE_LS_REMOTE"
`,
  { mode: 0o755 },
);

const SHA = 'a'.repeat(40);
const NEWER = 'b'.repeat(40);
let n = 0;
const run = (env) => {
  const cwd = path.join(dir, `run-${n++}`);
  fs.mkdirSync(cwd);
  const result = spawnSync(process.execPath, [SCRIPT], {
    cwd,
    encoding: 'utf8',
    env: {
      PATH: `${bin}:${process.env.PATH}`,
      CI_REPOSITORY_URL: 'https://gitlab-ci-token:token@git.example/sdk.git',
      CI_DEFAULT_BRANCH: 'main',
      CI_COMMIT_SHA: SHA,
      ...env,
    },
  });
  return { ...result, marker: path.join(cwd, 'build/docs/footer-refresh-skipped') };
};

test('exit 0, and no marker, while the commit is still main\'s head', () => {
  const result = run({ FAKE_LS_REMOTE: `${SHA}\trefs/heads/main\n` });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /still main's head/);
  assert.equal(fs.existsSync(result.marker), false);
});

test('exit 12 and the marker, with a warning, once main has moved on', () => {
  const result = run({ FAKE_LS_REMOTE: `${NEWER}\trefs/heads/main\n` });
  assert.equal(result.status, 12, result.stderr);
  const why = fs.readFileSync(result.marker, 'utf8');
  assert.match(why, /^main has moved on to b{40}, so this footer refresh \(a{40}\) publishes nothing: main's own pipeline publishes the newer commit/);
  assert.equal(result.stderr.trim(), `warning: ${why.trim()}`);
});

test('any other exit, and no marker, when main\'s head cannot be read', () => {
  for (const env of [{ FAKE_GIT_FAIL: 'Authentication failed' }, { FAKE_LS_REMOTE: '' }, { FAKE_LS_REMOTE: 'not a sha\trefs/heads/main\n' }, { CI_REPOSITORY_URL: '' }]) {
    const result = run(env);
    assert.ok(![0, 12].includes(result.status), `exit ${result.status} for ${JSON.stringify(env)}`);
    assert.equal(fs.existsSync(result.marker), false);
  }
});
