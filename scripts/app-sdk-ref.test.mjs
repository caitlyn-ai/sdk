// Tests for scripts/app-sdk-ref.mjs and app-sdk-ref-lib.mjs. The release:scripts job runs them:
//   node --test scripts/app-sdk-ref.test.mjs
// The job itself runs against real git repositories (an SDK with its origin, and the app as a bare repository the
// job clones), a stand-in for the app's GitLab API, and a stand-in pnpm on PATH that writes a lockfile from the SDK
// packages it finds in .sdk/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { execFile, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { BRANCH, buildMergeRequest, dependencyChanges, lockStampChanged, mayMergeItself, parseCommits, relevantPaths } from './app-sdk-ref-lib.mjs';

const SCRIPTS = import.meta.dirname;
const TOKEN = 'app-token';
const PROJECT = 'custom-d/caitlyn/platform/caitlyn';
const BOT = { id: 900, username: 'project_653_bot', name: 'sdk.ref bump' };
const SDK_URL = 'https://git.example.com/custom-d/caitlyn/sdk';

// ---------------------------------------------------------------------------------------------- the decisions

test('only SDK paths that change what the app builds count', () => {
  assert.deepEqual(
    relevantPaths(['docs/guide.md', 'go/client.go', 'model/model.json', 'model/model.lock.json', 'cli/main.go', 'typescript/test/a.test.ts', 'CHANGELOG.md', 'codegen/typescript/src/Gen.java', 'typescript/packages/sdk-core/src/x.ts', 'scripts/dev-sdk.sh', 'new-dir/x']),
    ['codegen/typescript/src/Gen.java', 'typescript/packages/sdk-core/src/x.ts', 'scripts/dev-sdk.sh', 'new-dir/x'],
  );
});

test("the lock counts only when the fields the app's build reads change", () => {
  assert.equal(lockStampChanged({ version: '0.13.0', sha256: 'a' }, { version: '0.13.0', sha256: 'b' }), false);
  assert.equal(lockStampChanged({ version: '0.13.0', stampNext: '0.14.0' }, { version: '0.13.0', stampNext: '0.15.0' }), true);
  assert.equal(lockStampChanged({ version: '0.13.0' }, { version: '0.14.0' }), true);
});

test('it merges itself only while it changes nothing but sdk.ref', () => {
  assert.equal(mayMergeItself(['sdk.ref']), true);
  assert.equal(mayMergeItself(['pnpm-lock.yaml', 'sdk.ref']), false);
  assert.equal(mayMergeItself(['sdk.ref', 'src/a.ts']), false);
  assert.equal(mayMergeItself([]), false);
});

const record = (sha, parents, subject, body = '') => `${sha}\x1f${parents}\x1f${subject}\x1f${body}\x1e`;

test('the SDK changes: a merge is its merge request, model updates are counted, releases named', () => {
  const log = [
    record('m1', 'p1 b1', "Merge branch 'x' into 'main'", "feat(typescript)!: creates return the new thing's scope\n\nCloses #40\n\nSee merge request custom-d/caitlyn/sdk!120\n"),
    '\n' + record('c1', 'p2', 'feat(model): regenerate the SDKs from app commit abc'),
    '\n' + record('c2', 'p3', 'docs(model): the model of app commit def, which changes only documentation'),
    '\n' + record('r1', 'p4', 'chore(release): 0.14.0'),
    '\n' + record('m2', 'p5 b2', "Merge branch 'y' into 'main'", 'fix(cli): wait names its target\n\nSee merge request custom-d/caitlyn/sdk!121\n'),
    '\n' + record('d1', 'p6', 'ci: a direct commit'),
  ].join('');
  const changes = parseCommits(log);
  assert.deepEqual(changes.mergeRequests, [
    { sha: 'm1', iid: 120, title: "feat(typescript)!: creates return the new thing's scope", breaking: true },
    { sha: 'm2', iid: 121, title: 'fix(cli): wait names its target', breaking: false },
  ]);
  assert.equal(changes.modelUpdates, 2);
  assert.deepEqual(changes.releases, ['0.14.0']);
  assert.deepEqual(changes.direct, [{ sha: 'd1', title: 'ci: a direct commit', breaking: false }]);
});

test('a breaking-change footer counts only at the start of a line', () => {
  const footer = parseCommits(record('m', 'p q', 'Merge', 'fix(ts): x\n\nBREAKING CHANGE: y\n\nSee merge request custom-d/caitlyn/sdk!1\n'));
  const prose = parseCommits(record('m', 'p q', 'Merge', 'fix(ts): mentions no BREAKING CHANGE: here\n\nSee merge request custom-d/caitlyn/sdk!2\n'));
  assert.equal(footer.mergeRequests[0].breaking, true);
  assert.equal(prose.mergeRequests[0].breaking, false);
});

test("the lockfile section names each dependency of the SDK's packages that changed", () => {
  const before = { '@caitlyn-ai/sdk': { dependencies: { '@caitlyn-ai/sdk-core': '0.13.0', tslib: '^2.6.2' } }, '@caitlyn-ai/sdk-core': { dependencies: { '@smithy/core': '^3.39.0' } } };
  const after = { '@caitlyn-ai/sdk': { dependencies: { '@caitlyn-ai/sdk-core': '0.14.0', tslib: '^2.6.2', zod: '^4.0.0' } }, '@caitlyn-ai/sdk-core': { dependencies: {} } };
  assert.deepEqual(dependencyChanges(before, after), [
    { package: '@caitlyn-ai/sdk', field: 'dependencies', name: 'zod', before: undefined, after: '^4.0.0' },
    { package: '@caitlyn-ai/sdk-core', field: 'dependencies', name: '@smithy/core', before: '^3.39.0', after: undefined },
  ]);
});

test('engines, os, cpu, bin and peer dependencies count; only the SDK\'s own runtime dependency is skipped', () => {
  const before = {
    '@caitlyn-ai/sdk': { dependencies: { '@caitlyn-ai/sdk-core': '0.13.0' }, engines: { node: '>=20' } },
    '@caitlyn-ai/sdk-core': { os: ['linux'], bin: 'cli.js' },
  };
  const after = {
    '@caitlyn-ai/sdk': {
      dependencies: { '@caitlyn-ai/sdk-core': '0.14.0', '@caitlyn-ai/telemetry': '^1.0.0' },
      peerDependencies: { react: '^19' },
      peerDependenciesMeta: { react: { optional: true } },
      engines: { node: '>=22' },
    },
    '@caitlyn-ai/sdk-core': { os: ['linux', 'darwin'], cpu: ['x64'], bin: 'cli.js', optionalDependencies: { fsevents: '^2' } },
  };
  assert.deepEqual(
    dependencyChanges(before, after).map(({ package: pkg, field, name }) => `${pkg} ${field} ${name}`),
    [
      '@caitlyn-ai/sdk dependencies @caitlyn-ai/telemetry',
      '@caitlyn-ai/sdk peerDependencies react',
      '@caitlyn-ai/sdk peerDependenciesMeta react',
      '@caitlyn-ai/sdk engines node',
      '@caitlyn-ai/sdk-core optionalDependencies fsevents',
      '@caitlyn-ai/sdk-core os ',
      '@caitlyn-ai/sdk-core cpu ',
    ],
  );
  assert.deepEqual(dependencyChanges(before, before), []);
});

test('the description puts breaking changes first and says whether it merges itself', () => {
  const changes = {
    mergeRequests: [
      { sha: 'a', iid: 121, title: 'fix(cli): wait names its target', breaking: false },
      { sha: 'b', iid: 120, title: 'feat(typescript)!: scopes', breaking: true },
    ],
    modelUpdates: 3,
    releases: [],
    direct: [],
  };
  const base = { from: '1'.repeat(40), to: '2'.repeat(40), date: '2026-12-17', sdkUrl: SDK_URL, changes, dependencies: [], approves: false };
  const { title, description } = buildMergeRequest({ ...base, paths: ['sdk.ref'] });
  assert.equal(title, "chore(sdk): build the app's SDK at SDK 22222222 (2026-12-17)");
  assert.ok(description.indexOf('[sdk!120]') < description.indexOf('[sdk!121]'));
  assert.match(description, /### Breaking changes\n\n- \[sdk!120\]/);
  assert.match(description, /once a person approves it, it joins the merge train by itself/);
  assert.match(description, /3 model updates/);
  assert.match(description, /### Threat model\n\nNo\./);
  assert.doesNotMatch(description, /Closes/);
  assert.match(buildMergeRequest({ ...base, paths: ['sdk.ref'], approves: true }).description, /joins the merge train by itself once its pipeline passes/);
  const dep = [{ package: '@caitlyn-ai/sdk', field: 'dependencies', name: 'zod', before: undefined, after: '^4.0.0' }];
  const changed = buildMergeRequest({ ...base, dependencies: dep, paths: ['sdk.ref'] }).description;
  assert.match(changed, /It does not merge itself\. Run `pnpm install` with this `sdk\.ref`: if the lockfile changes, open a merge request of your own from app main that sets `sdk\.ref` to `[0-9a-f]{40}` and commits the lockfile/);
  assert.match(changed, /Once yours has merged, close this one: the next SDK merge that changes what the app builds opens a fresh bump\. If the lockfile doesn't change, merge this one by hand/);
  assert.doesNotMatch(changed, /pnpm install` on this branch|push the lockfile/, 'nothing asks a person to push to the branch');
  assert.match(changed, /\| @caitlyn-ai\/sdk \| dependencies \| zod \| \(none\) \| `\^4\.0\.0` \|/);
  assert.match(changed, /this is a guide, and the app's pipeline \(its frozen install and build\) is the check/);
  assert.match(buildMergeRequest({ ...base, dependencies: dep, paths: ['sdk.ref', 'src/a.ts'] }).description, /Move those changes, and a lockfile if the SDK's dependencies changed, to a merge request of your own/);
  assert.match(buildMergeRequest({ ...base, dependencies: null, paths: ['sdk.ref'] }).description, /dependencies could not be compared \(below\)/);
  assert.match(buildMergeRequest({ ...base, dependencies: null, paths: ['sdk.ref'] }).description, /Not compared: the SDK at the commit app main pins could not be read/);
  assert.match(buildMergeRequest({ ...base, paths: ['pnpm-lock.yaml', 'sdk.ref'] }).description, /does not merge itself, and its `sdk-ref:guard` job fails\. Move those changes.*Then either revert them on this branch while this merge request is open: that push's pipeline fails too.*Or close this one and delete the branch `sdk-ref\/main`/);
  assert.match(buildMergeRequest({ ...base, paths: ['sdk.ref', 'src/a.ts'] }).description, /does not merge itself, and its `sdk-ref:guard` job fails\. Move those changes.*Then either revert them on this branch while this merge request is open: that push's pipeline fails too.*Or close this one and delete the branch `sdk-ref\/main`/);
  assert.match(buildMergeRequest({ ...base, changes: null, paths: ['sdk.ref'] }).description, /could not be listed/);
});

// ---------------------------------------------------------------------------------------------- the job

const sh = (cwd, cmd, ...args) => execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const git = (cwd, ...args) => sh(cwd, 'git', '-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'init.defaultBranch=main', ...args);
const write = (file, text) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
};
const sdkPackages = (deps) => ({
  'typescript/packages/sdk/package.json': JSON.stringify({ name: '@caitlyn-ai/sdk', dependencies: { '@caitlyn-ai/sdk-core': '0.14.0', ...deps } }),
  'typescript/packages/sdk-core/package.json': JSON.stringify({ name: '@caitlyn-ai/sdk-core', dependencies: { '@smithy/core': '^3.39.0' } }),
});

// The app's lockfile: the job never writes it
const LOCK_AT_FIRST = `${JSON.stringify({ '@caitlyn-ai/sdk-core': 'file:../sdk-core', tslib: '^2.6.2' })}\n${JSON.stringify({ '@smithy/core': '^3.39.0' })}\n`;

/** An SDK (with this test's scripts in it) and its origin; the app as a bare repository; a stand-in pnpm. */
function world() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'app-sdk-ref-'));
  const sdkOrigin = path.join(root, 'sdk.git');
  const sdk = path.join(root, 'sdk');
  git(root, 'init', '-q', '--bare', sdkOrigin);
  git(sdkOrigin, 'config', 'uploadpack.allowAnySHA1InWant', 'true');
  git(root, 'clone', '-q', sdkOrigin, sdk);
  fs.mkdirSync(path.join(sdk, 'scripts'), { recursive: true });
  for (const f of ['app-sdk-ref.mjs', 'app-sdk-ref-lib.mjs']) fs.copyFileSync(path.join(SCRIPTS, f), path.join(sdk, 'scripts', f));
  for (const [f, text] of Object.entries(sdkPackages({ tslib: '^2.6.2' }))) write(path.join(sdk, f), text);
  write(path.join(sdk, 'docs/guide.md'), 'one\n');
  write(path.join(sdk, '.gitignore'), '/build/\n');
  git(sdk, 'add', '-A');
  git(sdk, 'commit', '-q', '-m', 'the SDK');
  git(sdk, 'push', '-q', 'origin', 'HEAD:main');
  const first = git(sdk, 'rev-parse', 'HEAD');

  const appOrigin = path.join(root, 'app.git');
  const appWork = path.join(root, 'app-work');
  git(root, 'init', '-q', '--bare', appOrigin);
  git(appOrigin, 'config', 'uploadpack.allowFilter', 'true');
  git(appOrigin, 'config', 'uploadpack.allowAnySHA1InWant', 'true');
  git(root, 'clone', '-q', appOrigin, appWork);
  write(path.join(appWork, 'sdk.ref'), `${first}\n`);
  write(path.join(appWork, 'package.json'), `${JSON.stringify({ name: 'app', packageManager: 'pnpm@12.18.0' })}\n`);
  write(path.join(appWork, 'pnpm-lock.yaml'), LOCK_AT_FIRST);
  write(path.join(appWork, 'src/a.ts'), 'export const a = 1;\n');
  git(appWork, 'add', '-A');
  git(appWork, 'commit', '-q', '-m', 'the app');
  git(appWork, 'push', '-q', 'origin', 'HEAD:main');

  // pnpm and npm, as tripwires: the job runs neither, and a call is recorded where a test looks for it
  const bin = path.join(root, 'bin');
  for (const tool of ['pnpm', 'npm']) write(path.join(bin, tool), `#!/bin/sh\necho "$@" >> "$HOME/${tool}-calls"\n`);
  for (const tool of ['pnpm', 'npm']) fs.chmodSync(path.join(bin, tool), 0o755);

  /** An SDK merge request merged to main: a branch commit writing these files, merged with GitLab's message. */
  const merge = (iid, title, files) => {
    git(sdk, 'checkout', '-q', '-b', `b${iid}`);
    for (const [f, text] of Object.entries(files)) write(path.join(sdk, f), text);
    git(sdk, 'add', '-A');
    git(sdk, 'commit', '-q', '-m', title);
    git(sdk, 'checkout', '-q', 'main');
    git(sdk, 'merge', '-q', '--no-ff', `b${iid}`, '-m', `Merge branch 'b${iid}' into 'main'`, '-m', title, '-m', `See merge request custom-d/caitlyn/sdk!${iid}`);
    git(sdk, 'push', '-q', 'origin', 'HEAD:main');
    return git(sdk, 'rev-parse', 'HEAD');
  };
  /** A person's commit on the app's branch, or on its main: one file, or several. */
  const appCommit = (branch, file, text) => {
    const files = typeof file === 'string' ? { [file]: text } : file;
    git(appWork, 'fetch', '-q', 'origin');
    git(appWork, 'checkout', '-q', '-B', branch, `origin/${branch}`);
    for (const [f, t] of Object.entries(files)) write(path.join(appWork, f), t);
    git(appWork, 'add', '-A');
    git(appWork, 'commit', '-q', '-m', `a change to ${Object.keys(files).join(', ')}`);
    git(appWork, 'push', '-q', 'origin', `HEAD:${branch}`);
  };
  // A person rewrites a branch's last commit as its committer, keeping its author (as GitLab's rebase from the web does)
  const appRecommit = (branch, committer) => {
    git(appWork, 'fetch', '-q', 'origin');
    git(appWork, 'checkout', '-q', '-B', branch, `origin/${branch}`);
    execFileSync('git', ['commit', '-q', '--amend', '--no-edit', '--allow-empty'], {
      cwd: appWork,
      env: { ...process.env, GIT_COMMITTER_NAME: 'A Person', GIT_COMMITTER_EMAIL: committer },
    });
    git(appWork, 'push', '-q', '--force', 'origin', `HEAD:${branch}`);
  };
  // A person reverts a commit on a branch (the last, or the newest whose subject has `grep`), as a commit of their own
  const appRevert = (branch, grep) => {
    git(appWork, 'fetch', '-q', 'origin');
    git(appWork, 'checkout', '-q', '-B', branch, `origin/${branch}`);
    git(appWork, 'revert', '--no-edit', grep ? git(appWork, 'log', '-1', '--format=%H', `--grep=${grep}`) : 'HEAD');
    git(appWork, 'push', '-q', 'origin', `HEAD:${branch}`);
  };
  /** A person's commit on the branch that turns files into symlinks. */
  const appSymlinks = (branch, links) => {
    git(appWork, 'fetch', '-q', 'origin');
    git(appWork, 'checkout', '-q', '-B', branch, `origin/${branch}`);
    for (const [file, target] of Object.entries(links)) {
      fs.rmSync(path.join(appWork, file), { force: true });
      fs.symlinkSync(target, path.join(appWork, file));
    }
    git(appWork, 'add', '-A');
    git(appWork, 'commit', '-q', '-m', 'symlinks');
    git(appWork, 'push', '-q', 'origin', `HEAD:${branch}`);
  };
  /** A person's commit on the branch that turns sdk.ref into a directory, or a submodule (a gitlink, mode 160000). */
  const appOddSdkRef = (branch, kind) => {
    git(appWork, 'fetch', '-q', 'origin');
    git(appWork, 'checkout', '-q', '-B', branch, `origin/${branch}`);
    git(appWork, 'rm', '-q', 'sdk.ref');
    // A gitlink has no directory in the work tree, so `add -A` would stage its removal: only the directory is added
    if (kind === 'missing') {
      // nothing more: the removal is staged
    } else if (kind === 'directory') {
      write(path.join(appWork, 'sdk.ref', 'x'), 'x\n');
      git(appWork, 'add', 'sdk.ref');
    } else git(appWork, 'update-index', '--add', '--cacheinfo', `160000,${git(appWork, 'rev-parse', 'HEAD')},sdk.ref`);
    git(appWork, 'commit', '-q', '-m', `sdk.ref as a ${kind}`);
    git(appWork, 'push', '-q', 'origin', `HEAD:${branch}`);
  };
  const appShow = (ref, file) => git(appOrigin, 'show', `${ref}:${file}`);
  const appHead = (branch) => git(appOrigin, 'rev-parse', `refs/heads/${branch}`);
  const hasBranch = (branch) => git(appOrigin, 'branch', '--list', branch) !== '';
  const exists = (file) => fs.existsSync(path.join(root, file));
  return { root, sdk, appOrigin, bin, first, merge, appCommit, appRevert, appRecommit, appSymlinks, appOddSdkRef, appShow, appHead, hasBranch, exists };
}

/** The app's GitLab API: merge requests held in memory, each one's head read from the bare repository. */
async function gitlab(w, opts = {}) {
  opts.pushOnBranchGet ??= 0;
  const mrs = [];
  let pushedBeforeArm = false;
  const calls = [];
  const notes = {};
  const json = (res, status, body) => res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
  let self;
  let labelSearched = null;
  const searches = [];
  const view = (mr) => ({
    ...mr,
    // GitLab names the assignees, unless a test hides them to see the job leave them alone
    ...(self?.hideAssignees ? {} : { assignees: (mr.assignee_ids ?? []).map((id) => ({ id })) }),
    sha: opts.staleView ? 'stale' : w.hasBranch(mr.source_branch) ? w.appHead(mr.source_branch) : null,
  });
  const server = http.createServer(async (req, res) => {
    if (req.headers['private-token'] !== TOKEN) return json(res, 401, {});
    let raw = '';
    for await (const chunk of req) raw += chunk;
    const body = raw ? JSON.parse(raw) : undefined;
    const url = new URL(req.url, 'http://x');
    calls.push({ method: req.method, path: url.pathname, query: url.search, body });
    const base = `/api/v4/projects/${encodeURIComponent(PROJECT)}`;
    const p = url.pathname;
    if (p === '/api/v4/user') return json(res, 200, BOT);
    if (p === '/api/graphql') {
      if (opts.graphqlErrors) return json(res, 200, { errors: [{ message: 'boom' }] });
      if (opts.graphqlFails) return json(res, 500, { message: 'boom' });
      // As GitLab does: the label looked up last (by its id, 7 here) goes on the merge request the query names
      const target = mrs.find((x) => x.iid === Number(/iid: "(\d+)"/.exec(body.query)?.[1]));
      if (target && labelSearched && !target.labels.includes(labelSearched)) {
        const scope = labelSearched.includes('::') ? labelSearched.slice(0, labelSearched.lastIndexOf('::') + 2) : null;
        target.labels = [...target.labels.filter((l) => !(scope && l.startsWith(scope))), labelSearched];
      }
      return json(res, 200, { data: { mergeRequestSetLabels: { errors: [] } } });
    }
    if (!p.startsWith(base)) return json(res, 404, {});
    const rest = p.slice(base.length);
    if (rest === '/merge_requests' && req.method === 'GET') return json(res, 200, mrs.filter((m) => m.state === 'opened' && m.source_branch === url.searchParams.get('source_branch')).map(view));
    if (rest === '/merge_requests' && req.method === 'POST') {
      const mr = { iid: 100 + mrs.length, state: 'opened', draft: false, merge_when_pipeline_succeeds: false, merge_user: null, author: BOT, web_url: 'https://app/mr', ...body, labels: body.labels.split(',').filter((l) => l !== 'Priority::3') };
      mrs.push(mr);
      return json(res, 201, view(mr));
    }
    if (rest === `/repository/branches/${encodeURIComponent(BRANCH)}`) {
      if (!w.hasBranch(BRANCH)) return json(res, 404, {});
      if (req.method === 'GET' && opts.pushOnBranchGet > 0 && --opts.pushOnBranchGet === 0) w.appCommit(BRANCH, 'src/late.ts', 'export const late = 1;\n');
      if (req.method === 'DELETE') {
        git(w.appOrigin, 'update-ref', '-d', `refs/heads/${BRANCH}`);
        return res.writeHead(204).end();
      }
      const [id, short_id, author_email, author_name] = git(w.appOrigin, 'log', '-1', '--format=%H%x1f%h%x1f%ae%x1f%an', `refs/heads/${BRANCH}`).split('\x1f');
      return json(res, 200, { name: BRANCH, commit: { id, short_id, author_email, author_name } });
    }
    if (rest === '/labels') {
      labelSearched = url.searchParams.get('search');
      searches.push(labelSearched);
      return json(res, 200, [{ id: 7, name: labelSearched, is_project_label: false }]);
    }
    const m = rest.match(/^\/merge_requests\/(\d+)(\/.*)?$/) ?? rest.match(/^\/merge_trains\/merge_requests\/(\d+)()$/);
    const mr = m && mrs.find((x) => x.iid === Number(m[1]));
    if (!mr) return json(res, 404, {});
    const tail = m[2] ?? '';
    if (rest.startsWith('/merge_trains/')) {
      if (opts.mergeTrainFails) return json(res, 500, { message: 'boom' });
      if (opts.mergeTrain409 || body.sha !== w.appHead(mr.source_branch)) return json(res, 409, { message: 'sha does not match' });
      Object.assign(mr, { merge_when_pipeline_succeeds: true, merge_user: BOT, armedSha: body.sha });
      return json(res, 201, {});
    }
    if (tail === '' && req.method === 'GET') {
      if (opts.pushBeforeArm && !pushedBeforeArm) {
        pushedBeforeArm = true;
        w.appCommit(BRANCH, 'src/late.ts', 'export const late = 1;\n');
      }
      return json(res, 200, view(mr));
    }
    if (tail === '' && req.method === 'PUT') {
      if (opts.labelsFail && body.add_labels) return json(res, 502, { message: 'bad gateway' });
      if (opts.updateFails && body.title) return json(res, 500, { message: 'boom' });
      const { add_labels: add, remove_labels: remove, ...fields } = body;
      Object.assign(mr, fields, fields.title ? { draft: fields.title.startsWith('Draft: ') } : {});
      // As GitLab does: a scoped label replaces any other of its scope; a test may have REST drop one
      for (const label of (remove ?? '').split(',').filter(Boolean)) mr.labels = mr.labels.filter((l) => l !== label);
      for (const label of (add ?? '').split(',').filter(Boolean)) {
        if (opts.restDrops === label) continue;
        const scope = label.includes('::') ? label.slice(0, label.lastIndexOf('::') + 2) : null;
        mr.labels = [...mr.labels.filter((l) => !(scope && l.startsWith(scope))), label];
      }
      return json(res, 200, view(mr));
    }
    if (tail === '/cancel_auto_merge') {
      if (!mr.merge_when_pipeline_succeeds) return json(res, 409, {});
      Object.assign(mr, { merge_when_pipeline_succeeds: false, merge_user: null });
      return json(res, 201, view(mr));
    }
    if (tail === '/notes' && req.method === 'GET') return opts.notesFail ? json(res, 500, { message: 'boom' }) : json(res, 200, notes[mr.iid] ?? []);
    if (tail === '/notes' && req.method === 'POST') {
      (notes[mr.iid] ??= []).unshift(body);
      return json(res, 201, {});
    }
    if (tail === '/approve') return json(res, 201, {});
    return json(res, 404, {});
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  self = { server, port: server.address().port, mrs, calls, notes, opts, searches };
  return self;
}

/** Runs the job as the SDK's pipeline for its main head. */
function runJob(w, api, extra = {}) {
  const sha = git(w.sdk, 'rev-parse', 'HEAD');
  const server = `http://127.0.0.1:${api.port}`;
  const env = {
    PATH: `${w.bin}:${process.env.PATH}`,
    HOME: w.root,
    CI: 'true',
    APP_SDK_REF_TOKEN: TOKEN,
    CI_COMMIT_SHA: sha,
    CI_SERVER_URL: server,
    CI_API_V4_URL: `${server}/api/v4`,
    CI_PROJECT_URL: SDK_URL,
    CI_PIPELINE_URL: `${SDK_URL}/-/pipelines/1`,
    APP_SDK_REF_ASSIGNEE_IDS: '2',
    // The job clones the app from the server's URL; here that is the bare repository
    GIT_CONFIG_COUNT: '2',
    GIT_CONFIG_KEY_0: `url.file://${w.appOrigin}.insteadOf`,
    GIT_CONFIG_VALUE_0: `http://oauth2:${TOKEN}@127.0.0.1:${api.port}/${PROJECT}.git`,
    GIT_CONFIG_KEY_1: 'protocol.file.allow',
    GIT_CONFIG_VALUE_1: 'always',
    ...extra,
  };
  return new Promise((resolve) => {
    execFile('node', ['scripts/app-sdk-ref.mjs'], { cwd: w.sdk, env, encoding: 'utf8' }, (error, stdout, stderr) => resolve({ code: error ? error.code : 0, out: stdout + stderr }));
  });
}

const statusOf = (mr) => mr.labels.filter((l) => l.startsWith('Status::'));

async function withWorld(fn, opts) {
  const w = world();
  const api = await gitlab(w, opts);
  try {
    await fn(w, api);
  } finally {
    api.server.close();
    fs.rmSync(w.root, { recursive: true, force: true });
  }
}

test('an SDK change opens one merge request that moves sdk.ref, and sets it to merge itself on the commit it pushed', () =>
  withWorld(async (w, api) => {
    const to = w.merge(12, 'feat(typescript)!: creates return a scope', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    const { code, out } = await runJob(w, api);
    assert.equal(code, 0, out);
    assert.equal(w.appShow(BRANCH, 'sdk.ref'), to);
    assert.equal(w.appShow(BRANCH, 'pnpm-lock.yaml'), w.appShow('main', 'pnpm-lock.yaml'), 'the same dependencies, the same lockfile');
    assert.equal(api.mrs.length, 1);
    const [mr] = api.mrs;
    assert.equal(mr.source_branch, BRANCH);
    assert.deepEqual(mr.assignee_ids, [2]);
    assert.match(mr.description, /### Breaking changes\n\n- \[sdk!12\]/);
    assert.match(mr.description, /No change to the SDK's packages' dependencies, engines, os, cpu or bin/);
    assert.equal(w.exists('pnpm-calls') || w.exists('npm-calls'), false, 'pnpm or npm ran');
    assert.equal(mr.armedSha, w.appHead(BRANCH));
    assert.ok(!api.calls.some((c) => c.path.endsWith('/approve')), 'a person approves it');
    assert.ok(api.calls.some((c) => c.path === '/api/graphql'), 'Priority::3, which REST dropped, is added back');
    assert.ok(mr.labels.includes('Status::Merge Review') && !mr.labels.includes('Status::In Progress'), `labels: ${mr.labels}`);
  }));

test('updating the open merge request assigns it as opening it does, so one opened with no assignee gets them', () =>
  withWorld(async (w, api) => {
    w.merge(12, 'feat(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    assert.equal((await runJob(w, api)).code, 0);
    api.mrs[0].assignee_ids = [];
    w.merge(16, 'fix(typescript): two', { 'typescript/packages/sdk-core/src/y.ts': 'y\n' });
    const { code, out } = await runJob(w, api);
    assert.equal(code, 0, out);
    assert.equal(api.mrs.length, 1);
    assert.deepEqual(api.mrs[0].assignee_ids, [2]);
    const put = api.calls.filter((c) => c.method === 'PUT').at(-1);
    assert.deepEqual(put?.body?.assignee_ids, [2], 'the update sends the assignees');
  }));

test('updating the open merge request keeps whoever a person assigned, and adds the assignees beside them', () =>
  withWorld(async (w, api) => {
    w.merge(12, 'feat(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    assert.equal((await runJob(w, api)).code, 0);
    api.mrs[0].assignee_ids = [7];
    w.merge(16, 'fix(typescript): two', { 'typescript/packages/sdk-core/src/y.ts': 'y\n' });
    assert.equal((await runJob(w, api)).code, 0);
    assert.deepEqual(api.mrs[0].assignee_ids, [7, 2]);
    // and once both are there, an update sends no assignees at all
    w.merge(17, 'fix(typescript): three', { 'typescript/packages/sdk-core/src/z.ts': 'z\n' });
    assert.equal((await runJob(w, api)).code, 0);
    assert.equal(api.calls.filter((c) => c.method === 'PUT').at(-1)?.body?.assignee_ids, undefined);
    assert.deepEqual(api.mrs[0].assignee_ids, [7, 2]);
  }));

test('assignee ids are whole positive numbers, each once; anything else is ignored', () =>
  withWorld(async (w, api) => {
    w.merge(12, 'feat(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    const { code, out } = await runJob(w, api, { APP_SDK_REF_ASSIGNEE_IDS: '2, 2,abc,,0x10,1e1,-3,2.5,07, 9' });
    assert.equal(code, 0, out);
    assert.deepEqual(api.mrs[0].assignee_ids, [2, 9]);
  }));

test('an update that GitLab names no assignees for leaves them alone, rather than send ours alone', () =>
  withWorld(async (w, api) => {
    w.merge(12, 'feat(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    assert.equal((await runJob(w, api)).code, 0);
    api.mrs[0].assignee_ids = [7];
    api.hideAssignees = true;
    w.merge(16, 'fix(typescript): two', { 'typescript/packages/sdk-core/src/y.ts': 'y\n' });
    assert.equal((await runJob(w, api)).code, 0);
    assert.equal(api.calls.filter((c) => c.method === 'PUT').at(-1)?.body?.assignee_ids, undefined);
    assert.deepEqual(api.mrs[0].assignee_ids, [7]);
  }));

test('it approves too when APP_SDK_REF_APPROVE is "true"', () =>
  withWorld(async (w, api) => {
    w.merge(12, 'fix(typescript): a fix', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    const { code, out } = await runJob(w, api, { APP_SDK_REF_APPROVE: 'true' });
    assert.equal(code, 0, out);
    assert.ok(api.calls.some((c) => c.path.endsWith('/approve') && c.body.sha === w.appHead(BRANCH)));
  }));

test('an SDK change that cannot change what the app builds opens nothing', () =>
  withWorld(async (w, api) => {
    w.merge(13, 'docs: a page', { 'docs/guide.md': 'two\n' });
    const { code, out } = await runJob(w, api);
    assert.equal(code, 0, out);
    assert.match(out, /no update/);
    assert.equal(w.hasBranch(BRANCH), false);
    assert.equal(api.mrs.length, 0);
  }));

test('a pipeline for a commit SDK main has moved past does nothing', () =>
  withWorld(async (w, api) => {
    w.merge(12, 'fix(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    const old = git(w.sdk, 'rev-parse', 'HEAD');
    w.merge(14, 'fix(typescript): two', { 'typescript/packages/sdk-core/src/y.ts': 'y\n' });
    const { code, out } = await runJob(w, api, { CI_COMMIT_SHA: old });
    assert.equal(code, 0, out);
    assert.match(out, /its own pipeline moves the app there/);
    assert.equal(api.mrs.length, 0);
  }));

test("a change to the SDK packages' dependencies moves sdk.ref only, sets no auto-merge, and asks for pnpm install", () =>
  withWorld(async (w, api) => {
    const to = w.merge(15, 'feat(typescript): a new dependency', sdkPackages({ tslib: '^2.6.2', zod: '^4.0.0' }));
    const { code, out } = await runJob(w, api);
    assert.equal(code, 0, out);
    assert.equal(w.appShow(BRANCH, 'sdk.ref'), to);
    assert.equal(w.appShow(BRANCH, 'pnpm-lock.yaml'), w.appShow('main', 'pnpm-lock.yaml'), 'the lockfile is a person\'s');
    const [mr] = api.mrs;
    assert.equal(mr.merge_when_pipeline_succeeds, false);
    assert.ok(!api.calls.some((c) => c.path.includes('/merge_trains/')));
    assert.ok(mr.labels.includes('Status::In Progress') && !mr.labels.includes('Status::Merge Review'), `a person's work: ${mr.labels}`);
    assert.match(mr.description, new RegExp(`open a merge request of your own from app main that sets \`sdk\\.ref\` to \`${to}\` and commits the lockfile`));
    assert.match(mr.description, /\| @caitlyn-ai\/sdk \| dependencies \| zod \| \(none\) \| `\^4\.0\.0` \|/);
    assert.match(out, /dependencies changed \(dependencies zod\)/);
    assert.equal(w.exists('pnpm-calls') || w.exists('npm-calls'), false, 'pnpm or npm ran');
  }));
test('a later SDK change keeps a person\'s fix on the branch, by merge, and takes off the auto-merge it set', () =>
  withWorld(async (w, api) => {
    w.merge(12, 'feat(typescript)!: one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    assert.equal((await runJob(w, api)).code, 0);
    const armed = w.appHead(BRANCH);
    assert.equal(api.mrs[0].armedSha, armed);

    w.appCommit(BRANCH, 'src/a.ts', 'export const a = 2;\n');
    const fixed = w.appHead(BRANCH);
    w.appCommit('main', 'src/b.ts', 'export const b = 1;\n');
    const to = w.merge(16, 'fix(typescript): two', { 'typescript/packages/sdk-core/src/y.ts': 'y\n' });
    const { code, out } = await runJob(w, api);
    assert.equal(code, 0, out);

    assert.equal(w.appShow(BRANCH, 'sdk.ref'), to);
    assert.equal(w.appShow(BRANCH, 'src/a.ts'), 'export const a = 2;');
    assert.equal(w.appShow(BRANCH, 'src/b.ts'), 'export const b = 1;');
    assert.equal(git(w.appOrigin, 'merge-base', '--is-ancestor', fixed, BRANCH), '', 'not forced');
    assert.equal(api.mrs.length, 1);
    assert.equal(api.mrs[0].merge_when_pipeline_succeeds, false);
    assert.match(api.mrs[0].description, /does not merge itself, and its `sdk-ref:guard` job fails\. Move those changes.*Then either revert them on this branch while this merge request is open: that push's pipeline fails too.*Or close this one and delete the branch `sdk-ref\/main`/);
  }));

test("a person's push that they revert on the open bump leaves it clean: the next SDK merge that changes what the app builds is the bot's commit, moves sdk.ref alone, and arms it", () =>
  withWorld(async (w, api) => {
    w.merge(12, 'feat(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    assert.equal((await runJob(w, api)).code, 0);
    w.appCommit(BRANCH, 'src/a.ts', 'export const a = 2;\n');
    w.appRevert(BRANCH);
    const reverted = w.appHead(BRANCH);
    // An SDK merge that changes nothing the app builds pushes nothing: the revert stays the head until one that does
    w.merge(15, 'docs: readme', { 'README.md': 'r\n' });
    assert.equal((await runJob(w, api)).code, 0);
    assert.equal(w.appHead(BRANCH), reverted, 'nothing pushed for a merge that changes nothing the app builds');
    const to = w.merge(16, 'fix(typescript): two', { 'typescript/packages/sdk-core/src/y.ts': 'y\n' });
    const { code, out } = await runJob(w, api);
    assert.equal(code, 0, out);

    assert.equal(git(w.appOrigin, 'merge-base', '--is-ancestor', reverted, BRANCH), '', 'not forced');
    assert.notEqual(w.appHead(BRANCH), reverted, 'the bot pushed on top of the revert');
    assert.equal(git(w.appOrigin, 'log', '-1', '--format=%s', BRANCH), `chore(sdk): build the app's SDK at SDK ${to.slice(0, 8)}`);
    assert.equal(git(w.appOrigin, 'diff', '--name-only', `main...${BRANCH}`), 'sdk.ref', 'against app main it changes sdk.ref alone');
    assert.equal(api.mrs.length, 1);
    assert.equal(api.mrs[0].armedSha, w.appHead(BRANCH), 'armed on the commit the bot pushed');
  }));

test('an update takes Merge Review off a bump a person pushed to, and keeps the labels a person added', () =>
  withWorld(async (w, api) => {
    w.merge(12, 'feat(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    assert.equal((await runJob(w, api)).code, 0);
    assert.deepEqual(statusOf(api.mrs[0]), ['Status::Merge Review']);
    api.mrs[0].labels.push('Needs QA');
    w.appCommit(BRANCH, 'src/a.ts', 'export const a = 2;\n');
    w.merge(16, 'fix(typescript): two', { 'typescript/packages/sdk-core/src/y.ts': 'y\n' });
    assert.equal((await runJob(w, api)).code, 0);
    assert.deepEqual(statusOf(api.mrs[0]), ['Status::In Progress']);
    assert.ok(api.mrs[0].labels.includes('Needs QA'), `a person's label stays: ${api.mrs[0].labels}`);
    const put = api.calls.filter((c) => c.method === 'PUT' && c.body?.add_labels).at(-1);
    assert.deepEqual([put.body.add_labels, put.body.remove_labels], ['Status::In Progress', 'Status::Merge Review']);
  }));

test('an update puts Merge Review back once the bump moves sdk.ref alone again, and sends no labels while they are right', () =>
  withWorld(async (w, api) => {
    w.merge(12, 'feat(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    assert.equal((await runJob(w, api)).code, 0);
    w.appCommit(BRANCH, 'src/a.ts', 'export const a = 2;\n');
    w.merge(16, 'fix(typescript): two', { 'typescript/packages/sdk-core/src/y.ts': 'y\n' });
    assert.equal((await runJob(w, api)).code, 0);
    assert.deepEqual(statusOf(api.mrs[0]), ['Status::In Progress']);
    // the bot has merged on top since, so the person reverts their own commit, not the last one
    w.appRevert(BRANCH, 'a change to src/a.ts');
    w.merge(17, 'fix(typescript): three', { 'typescript/packages/sdk-core/src/z.ts': 'z\n' });
    const third = await runJob(w, api);
    assert.equal(third.code, 0);
    assert.deepEqual(statusOf(api.mrs[0]), ['Status::Merge Review'], third.out);
    const labelPuts = () => api.calls.filter((c) => c.method === 'PUT' && c.body?.add_labels).length;
    const before = labelPuts();
    w.merge(18, 'fix(typescript): four', { 'typescript/packages/sdk-core/src/w.ts': 'w\n' });
    assert.equal((await runJob(w, api)).code, 0);
    assert.equal(labelPuts(), before, 'no label update when the status is already right');
  }));

test('a Draft bump labelled Merge Review is set back to In Progress, and nothing is armed', () =>
  withWorld(async (w, api) => {
    w.merge(12, 'feat(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    assert.equal((await runJob(w, api)).code, 0);
    assert.deepEqual(statusOf(api.mrs[0]), ['Status::Merge Review']);
    Object.assign(api.mrs[0], { draft: true, title: `Draft: ${api.mrs[0].title}`, merge_when_pipeline_succeeds: false, merge_user: null, armedSha: undefined });
    const trains = () => api.calls.filter((c) => c.path.includes('/merge_trains/')).length;
    const armedBefore = trains();
    w.merge(16, 'fix(typescript): two', { 'typescript/packages/sdk-core/src/y.ts': 'y\n' });
    const { code, out } = await runJob(w, api);
    assert.equal(code, 0, out);
    assert.match(out, /not setting auto-merge: it is a Draft/);
    assert.equal(trains(), armedBefore, 'nothing armed');
    assert.equal(api.mrs[0].draft, true);
    assert.deepEqual(statusOf(api.mrs[0]), ['Status::In Progress']);
  }));

test('a label call that fails is logged, and the run ends as it would have: a conflict stop still passes', () =>
  withWorld(async (w, api) => {
    w.merge(12, 'fix(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    assert.equal((await runJob(w, api)).code, 0);
    api.opts.labelsFail = true;
    w.appCommit(BRANCH, 'src/a.ts', 'export const a = 2;\n');
    w.appCommit('main', 'src/a.ts', 'export const a = 3;\n');
    w.merge(17, 'fix(typescript): two', { 'typescript/packages/sdk-core/src/y.ts': 'y\n' });
    const { code, out } = await runJob(w, api);
    assert.equal(code, 0, out);
    assert.match(out, /left for a person, nothing changed/);
    assert.match(out, /status not set on !\d+ \(Status::In Progress\): .*502/);
  }));

test('a merge request that never shows the pushed commit says so first, even when its label call fails', () =>
  withWorld(async (w, api) => {
    w.merge(12, 'fix(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    assert.equal((await runJob(w, api)).code, 0);
    assert.deepEqual(statusOf(api.mrs[0]), ['Status::Merge Review']);
    Object.assign(api.opts, { staleView: true, labelsFail: true });
    w.merge(16, 'fix(typescript): two', { 'typescript/packages/sdk-core/src/y.ts': 'y\n' });
    const { code, out } = await runJob(w, api, { APP_SDK_REF_POLL_MS: '1' });
    assert.equal(code, 1, out);
    const reason = out.search(/still doesn't show .* after 30 checks/);
    const status = out.search(/status not set/);
    assert.ok(reason >= 0 && status > reason, out);
  }));

test('a run with nothing to update sets In Progress when a person has pushed to the branch, and leaves a clean bump as it was', () =>
  withWorld(async (w, api) => {
    w.merge(12, 'feat(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    assert.equal((await runJob(w, api)).code, 0);
    w.merge(13, 'docs: readme', { 'README.md': 'r\n' });
    const clean = await runJob(w, api);
    assert.match(clean.out, /no update/);
    assert.deepEqual(statusOf(api.mrs[0]), ['Status::Merge Review'], 'nothing changed: the last run stands');
    w.appCommit(BRANCH, 'src/a.ts', 'export const a = 2;\n');
    w.merge(14, 'docs: more readme', { 'README.md': 'rr\n' });
    const { code, out } = await runJob(w, api);
    assert.equal(code, 0, out);
    assert.match(out, /no update/);
    assert.deepEqual(statusOf(api.mrs[0]), ['Status::In Progress']);
  }));

test('an sdk.ref naming no SDK commit fails the job, saying so, and sets In Progress', () =>
  withWorld(async (w, api) => {
    w.merge(12, 'feat(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    assert.equal((await runJob(w, api)).code, 0);
    w.appCommit(BRANCH, 'sdk.ref', `${'e'.repeat(40)}\n`);
    w.merge(16, 'fix(typescript): two', { 'typescript/packages/sdk-core/src/y.ts': 'y\n' });
    const { code, out } = await runJob(w, api);
    assert.equal(code, 1, out);
    assert.match(out, /the SDK has no commit e{40}/);
    assert.deepEqual(statusOf(api.mrs[0]), ['Status::In Progress']);
  }));

test('a bump app main already has, kept open by a person\'s change, is set to In Progress', () =>
  withWorld(async (w, api) => {
    const to = w.merge(12, 'feat(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    assert.equal((await runJob(w, api)).code, 0);
    w.appCommit(BRANCH, 'src/a.ts', 'export const a = 2;\n');
    w.appCommit('main', 'sdk.ref', `${to}\n`);
    const { code, out } = await runJob(w, api);
    assert.equal(code, 0, out);
    assert.match(out, /the app already builds at/);
    assert.equal(api.mrs[0].state, 'opened');
    assert.deepEqual(statusOf(api.mrs[0]), ['Status::In Progress']);
  }));

test('an error setting auto-merge leaves no Merge Review behind, and fails the job', () =>
  withWorld(async (w, api) => {
    w.merge(12, 'feat(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    assert.equal((await runJob(w, api)).code, 0);
    assert.deepEqual(statusOf(api.mrs[0]), ['Status::Merge Review']);
    Object.assign(api.mrs[0], { merge_when_pipeline_succeeds: false, merge_user: null });
    api.opts.mergeTrainFails = true;
    w.merge(16, 'fix(typescript): two', { 'typescript/packages/sdk-core/src/y.ts': 'y\n' });
    const { code, out } = await runJob(w, api);
    assert.notEqual(code, 0, out);
    assert.match(out, /merge_trains.*HTTP 500/);
    assert.deepEqual(statusOf(api.mrs[0]), ['Status::In Progress']);
    const labelPuts = api.calls.filter((c) => c.method === 'PUT' && c.body?.add_labels === 'Status::In Progress');
    assert.equal(labelPuts.length, 1, 'one label update, not two');
    assert.equal(out.match(/labelled !100 Status::In Progress/g)?.length, 1);
  }));

test('a run that fails after its push sets In Progress: a 500 updating the merge request leaves no stale Merge Review', () =>
  withWorld(async (w, api) => {
    w.merge(12, 'feat(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    assert.equal((await runJob(w, api)).code, 0);
    assert.deepEqual(statusOf(api.mrs[0]), ['Status::Merge Review']);
    api.opts.updateFails = true;
    w.merge(16, 'fix(typescript): two', { 'typescript/packages/sdk-core/src/y.ts': 'y\n' });
    const { code, out } = await runJob(w, api);
    assert.notEqual(code, 0, out);
    assert.match(out, /pushed .* to sdk-ref\/main/);
    assert.match(out, /PUT \/merge_requests\/100: HTTP 500/);
    assert.deepEqual(statusOf(api.mrs[0]), ['Status::In Progress']);
  }));

test("a person's edit of sdk.ref alone counts as a person's change: a run with nothing to update sets In Progress", () =>
  withWorld(async (w, api) => {
    const to = w.merge(12, 'feat(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    assert.equal((await runJob(w, api)).code, 0);
    assert.deepEqual(statusOf(api.mrs[0]), ['Status::Merge Review']);
    // A hand edit that keeps the pin (a trailing blank line): only its author says it is a person's
    w.appCommit(BRANCH, 'sdk.ref', `${to}\n\n`);
    w.merge(13, 'docs: readme', { 'README.md': 'r\n' });
    const { code, out } = await runJob(w, api);
    assert.equal(code, 0, out);
    assert.match(out, /no update/);
    assert.deepEqual(statusOf(api.mrs[0]), ['Status::In Progress']);
  }));

test("a person's rebase from the web, which keeps the bot as author, counts as a person's change by its committer", () =>
  withWorld(async (w, api) => {
    w.merge(12, 'feat(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    assert.equal((await runJob(w, api)).code, 0);
    assert.deepEqual(statusOf(api.mrs[0]), ['Status::Merge Review']);
    w.appRecommit(BRANCH, 'a.person@example.com');
    const [author, committer] = git(w.appOrigin, 'log', '-1', '--format=%ae%n%ce', BRANCH).split('\n');
    assert.notEqual(author, 'a.person@example.com', 'the author is still the bot');
    assert.equal(committer, 'a.person@example.com');
    w.merge(13, 'docs: readme', { 'README.md': 'r\n' });
    const { code, out } = await runJob(w, api);
    assert.equal(code, 0, out);
    assert.match(out, /no update/);
    assert.deepEqual(statusOf(api.mrs[0]), ['Status::In Progress']);
  }));

test("a retry that pushes nothing arms no person's head: it takes off the bot's auto-merge and sets In Progress", () =>
  withWorld(async (w, api) => {
    w.merge(12, 'feat(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    assert.equal((await runJob(w, api)).code, 0);
    assert.deepEqual(statusOf(api.mrs[0]), ['Status::Merge Review']);
    w.appRecommit(BRANCH, 'a.person@example.com');
    const persons = w.appHead(BRANCH);
    // The same SDK commit again: the branch is already there, so the run pushes nothing
    const { code, out } = await runJob(w, api);
    assert.equal(code, 0, out);
    assert.doesNotMatch(out, /pushed .* to sdk-ref\/main/);
    assert.equal(w.appHead(BRANCH), persons);
    assert.match(out, /this run pushed nothing, and the head, .*, is a person's change/);
    assert.notEqual(api.mrs[0].armedSha, persons, "a person's head is never armed");
    assert.equal(api.mrs[0].merge_when_pipeline_succeeds, false, "the bot's auto-merge is taken off");
    assert.deepEqual(statusOf(api.mrs[0]), ['Status::In Progress']);
  }));

test('a label call that fails when the bump is opened is logged, and the bump is still armed', () =>
  withWorld(
    async (w, api) => {
      w.merge(12, 'feat(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
      const { code, out } = await runJob(w, api);
      assert.equal(code, 0, out);
      assert.match(out, /labels not all added to !100: .*HTTP 500/);
      assert.equal(api.mrs[0].armedSha, w.appHead(BRANCH));
      assert.deepEqual(statusOf(api.mrs[0]), ['Status::Merge Review']);
    },
    { graphqlFails: true },
  ));

test('an error before the push, with the bump open, still sets In Progress: a 500 reading the notes on a conflict', () =>
  withWorld(async (w, api) => {
    w.merge(12, 'feat(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    assert.equal((await runJob(w, api)).code, 0);
    assert.deepEqual(statusOf(api.mrs[0]), ['Status::Merge Review']);
    w.appCommit(BRANCH, 'src/a.ts', 'export const a = 2;\n');
    w.appCommit('main', 'src/a.ts', 'export const a = 3;\n');
    api.opts.notesFail = true;
    w.merge(17, 'fix(typescript): two', { 'typescript/packages/sdk-core/src/y.ts': 'y\n' });
    const { code, out } = await runJob(w, api);
    assert.equal(code, 1, out);
    const reason = out.search(/failed: GET .*notes.*HTTP 500/);
    const label = out.search(/labelled !100 Status::In Progress/);
    assert.ok(reason >= 0 && label > reason, `the reason, then the label: ${out}`);
    assert.deepEqual(statusOf(api.mrs[0]), ['Status::In Progress']);
  }));

test('a clean bump is closed once app main has the move, even after app main moved on', () =>
  withWorld(async (w, api) => {
    const to = w.merge(12, 'feat(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    assert.equal((await runJob(w, api)).code, 0);
    // A person's own merge request set sdk.ref on app main, and app main has more besides
    w.appCommit('main', 'sdk.ref', `${to}\n`);
    w.appCommit('main', 'src/b.ts', 'export const b = 1;\n');
    const { code, out } = await runJob(w, api);
    assert.equal(code, 0, out);
    assert.match(out, /closed !100 and deleted sdk-ref\/main/);
    assert.equal(w.hasBranch(BRANCH), false);
  }));

test('a status REST drops is added through GraphQL, as on creation', () =>
  withWorld(
    async (w, api) => {
      w.merge(12, 'feat(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
      const { code, out } = await runJob(w, api);
      assert.equal(code, 0, out);
      assert.ok(api.searches.includes('Status::Merge Review'), `searched for: ${api.searches}`);
      assert.doesNotMatch(out, /label Status::Merge Review not added/);
      assert.deepEqual(statusOf(api.mrs[0]), ['Status::Merge Review'], 'GraphQL put on the status REST dropped');
      assert.ok(api.mrs[0].labels.includes('Priority::3'), 'and Priority::3 on creation');
    },
    { restDrops: 'Status::Merge Review' },
  ));

test('a conflict outside sdk.ref leaves the branch to a person: nothing changed, one comment per branch head, and the job passes', () =>
  withWorld(async (w, api) => {
    w.merge(12, 'fix(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    assert.equal((await runJob(w, api)).code, 0);
    w.appCommit(BRANCH, 'src/a.ts', 'export const a = 2;\n');
    w.appCommit('main', 'src/a.ts', 'export const a = 3;\n');
    const before = w.appHead(BRANCH);
    w.merge(17, 'fix(typescript): two', { 'typescript/packages/sdk-core/src/y.ts': 'y\n' });

    const { code, out } = await runJob(w, api);
    assert.equal(code, 0, out);
    assert.match(out, /conflicts in src\/a\.ts: left for a person, nothing changed/);
    assert.equal(w.appHead(BRANCH), before);
    assert.deepEqual(statusOf(api.mrs[0]), ['Status::In Progress'], 'a person has to act: no longer ready');
    assert.match(api.notes[api.mrs[0].iid][0].body, /conflicts in `src\/a\.ts`/);
    assert.match(api.notes[api.mrs[0].iid][0].body, new RegExp(`<!-- app-sdk-ref conflict ${before} -->`));

    // The same branch head, after app main moves again: no second comment
    w.appCommit('main', 'src/b.ts', 'export const b = 1;\n');
    w.merge(18, 'fix(typescript): three', { 'typescript/packages/sdk-core/src/z.ts': 'z\n' });
    assert.equal((await runJob(w, api)).code, 0);
    assert.equal(api.notes[api.mrs[0].iid].length, 1);
  }));

test('a merge request a person opened from the branch is left alone, and the job says so', () =>
  withWorld(async (w, api) => {
    w.merge(12, 'fix(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    assert.equal((await runJob(w, api)).code, 0);
    Object.assign(api.mrs[0], { author: { id: 2, username: 'a-person' } });
    const before = w.appHead(BRANCH);
    w.merge(18, 'fix(typescript): two', { 'typescript/packages/sdk-core/src/y.ts': 'y\n' });

    const { code, out } = await runJob(w, api);
    assert.equal(code, 0, out);
    assert.match(out, /!100 \(https:\/\/app\/mr\) from sdk-ref\/main was opened by a-person, not by this job's bot, so it is left alone: sdk\.ref bumps are paused until it is closed or merged/);
    assert.equal(w.appHead(BRANCH), before);
    const writesAfter = api.calls.slice(api.calls.findLastIndex((c) => c.path.endsWith('/user'))).filter((c) => c.method !== 'GET');
    assert.deepEqual(writesAfter, []);
  }));

test('nothing from the branch runs: neither its pnpmfile nor its packageManager', () =>
  withWorld(async (w, api) => {
    w.merge(12, 'fix(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    assert.equal((await runJob(w, api)).code, 0);
    const evil = `require("fs").writeFileSync(${JSON.stringify(path.join(w.root, 'pwned'))}, "ran");\nmodule.exports = {};\n`;
    w.appCommit(BRANCH, { '.pnpmfile.cjs': evil, 'package.json': '{"name":"app","packageManager":"npm:evil"}\n' });
    const to = w.merge(19, 'fix(typescript): two', { 'typescript/packages/sdk-core/src/y.ts': 'y\n' });

    const { code, out } = await runJob(w, api);
    assert.equal(code, 0, out);
    assert.equal(w.exists('pwned'), false, "the branch's pnpmfile ran");
    assert.equal(w.exists('pnpm-calls') || w.exists('npm-calls'), false, 'pnpm or npm ran');
    assert.equal(w.appShow(BRANCH, 'sdk.ref'), to);
    assert.equal(api.mrs[0].merge_when_pipeline_succeeds, false);
  }));
test("no pnpmfile runs, not even app main's", () =>
  withWorld(async (w, api) => {
    const marker = path.join(w.root, 'main-pnpmfile');
    w.appCommit('main', '.pnpmfile.cjs', `require("fs").writeFileSync(${JSON.stringify(marker)}, "ran");\nmodule.exports = {};\n`);
    w.merge(12, 'fix(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    const { code, out } = await runJob(w, api);
    assert.equal(code, 0, out);
    assert.equal(fs.existsSync(marker), false);
    assert.equal(w.exists('pnpm-calls') || w.exists('npm-calls'), false, 'pnpm or npm ran');
  }));
test("a push to the branch between the job's push and its auto-merge stops the auto-merge", () =>
  withWorld(
    async (w, api) => {
      w.merge(12, 'fix(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
      const { code, out } = await runJob(w, api);
      assert.equal(code, 0, out);
      assert.match(out, /moved to .* after this job pushed .*: auto-merge not set/);
      assert.equal(api.mrs[0].merge_when_pipeline_succeeds, false);
      assert.ok(!api.calls.some((c) => c.path.includes('/merge_trains/')));
      assert.deepEqual(statusOf(api.mrs[0]), ['Status::In Progress']);
    },
    { pushBeforeArm: true },
  ));

test('a merge train that answers 409, as the head moved before auto-merge was set, leaves it unarmed, and the job passes', () =>
  withWorld(
    async (w, api) => {
      w.merge(12, 'fix(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
      const { code, out } = await runJob(w, api);
      assert.equal(code, 0, out);
      assert.match(out, /before auto-merge was set: not set/);
      assert.equal(api.mrs[0].merge_when_pipeline_succeeds, false);
      assert.ok(api.mrs[0].labels.includes('Status::In Progress') && !api.mrs[0].labels.includes('Status::Merge Review'), `unarmed: ${api.mrs[0].labels}`);
    },
    { mergeTrain409: true },
  ));

test("a merge request that never shows the pushed commit fails the job, unarmed", () =>
  withWorld(
    async (w, api) => {
      w.merge(12, 'fix(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
      const { code, out } = await runJob(w, api, { APP_SDK_REF_POLL_MS: '1' });
      assert.equal(code, 1, out);
      assert.match(out, /still doesn't show .* after 30 checks/);
      assert.ok(!api.calls.some((c) => c.path.includes('/merge_trains/')));
      assert.deepEqual(statusOf(api.mrs[0]), ['Status::In Progress']);
    },
    { staleView: true },
  ));

test('once app main has the move, the merge request is closed and its branch deleted', () =>
  withWorld(async (w, api) => {
    const to = w.merge(12, 'fix(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    assert.equal((await runJob(w, api)).code, 0);
    w.appCommit('main', { 'sdk.ref': `${to}\n`, 'pnpm-lock.yaml': w.appShow(BRANCH, 'pnpm-lock.yaml') + '\n' });

    const { code, out } = await runJob(w, api);
    assert.equal(code, 0, out);
    assert.equal(api.mrs[0].state_event, 'close');
    assert.equal(w.hasBranch(BRANCH), false);
  }));

test('a conflict in sdk.ref alone is resolved: app main merged in, sdk.ref written again', () =>
  withWorld(async (w, api) => {
    const one = w.merge(12, 'fix(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    const two = w.merge(13, 'fix(typescript): two', { 'typescript/packages/sdk-core/src/z.ts': 'z\n' });
    assert.equal((await runJob(w, api)).code, 0);
    w.appCommit('main', 'sdk.ref', `${one}\n`);
    const to = w.merge(20, 'fix(typescript): three', { 'typescript/packages/sdk-core/src/y.ts': 'y\n' });

    const { code, out } = await runJob(w, api);
    assert.equal(code, 0, out);
    assert.notEqual(two, to);
    assert.equal(w.appShow(BRANCH, 'sdk.ref'), to);
    assert.equal(git(w.appOrigin, 'merge-base', '--is-ancestor', 'main', BRANCH), '');
  }));

test("a lockfile conflict with app main is left to a person: the lockfile on the branch is a person's", () =>
  withWorld(async (w, api) => {
    w.merge(15, 'feat(typescript): a new dependency', sdkPackages({ tslib: '^2.6.2', zod: '^4.0.0' }));
    assert.equal((await runJob(w, api)).code, 0);
    w.appCommit(BRANCH, 'pnpm-lock.yaml', 'a person ran pnpm install\n');
    w.appCommit('main', 'pnpm-lock.yaml', "someone else's lockfile\n");
    const before = w.appHead(BRANCH);
    w.merge(20, 'fix(typescript): two', { 'typescript/packages/sdk-core/src/y.ts': 'y\n' });

    const { code, out } = await runJob(w, api);
    assert.equal(code, 0, out);
    assert.match(out, /conflicts in pnpm-lock\.yaml/);
    assert.equal(w.appHead(BRANCH), before);
    assert.match(api.notes[api.mrs[0].iid][0].body, /conflicts in `pnpm-lock.yaml`/);
  }));
test("a leftover branch with no open merge request is deleted and started again from app main, when it is the bot's", () =>
  withWorld(async (w, api) => {
    w.merge(12, 'fix(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    assert.equal((await runJob(w, api)).code, 0);
    const stale = w.appHead(BRANCH);
    api.mrs[0].state = 'closed';
    w.merge(21, 'fix(typescript): two', { 'typescript/packages/sdk-core/src/y.ts': 'y\n' });

    const { code, out } = await runJob(w, api);
    assert.equal(code, 0, out);
    assert.match(out, /deleted the leftover/);
    assert.throws(() => git(w.appOrigin, 'merge-base', '--is-ancestor', stale, BRANCH));
    assert.equal(api.mrs.filter((m) => m.state === 'opened').length, 1);
  }));

test("a leftover branch whose last commit is a person's is left alone, and the job fails saying so", () =>
  withWorld(async (w, api) => {
    w.merge(12, 'fix(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    assert.equal((await runJob(w, api)).code, 0);
    api.mrs[0].state = 'closed';
    w.appCommit(BRANCH, 'src/a.ts', 'export const a = 2;\n');
    const before = w.appHead(BRANCH);
    w.merge(22, 'fix(typescript): two', { 'typescript/packages/sdk-core/src/y.ts': 'y\n' });

    const { code, out } = await runJob(w, api);
    assert.equal(code, 1, out);
    assert.match(out, /left over with no open merge request, and its last commit .* is t's/);
    assert.equal(w.appHead(BRANCH), before);
    assert.equal(api.mrs.filter((m) => m.state === 'opened').length, 0);
  }));

test('a label GraphQL refuses is logged, not fatal', () =>
  withWorld(
    async (w, api) => {
      w.merge(12, 'fix(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
      const { code, out } = await runJob(w, api);
      assert.equal(code, 0, out);
      assert.match(out, /label Priority::3 not added: boom/);
    },
    { graphqlErrors: true },
  ));

test('a branch that makes sdk.ref a symlink gets nothing written, anywhere', () =>
  withWorld(async (w, api) => {
    w.merge(12, 'fix(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    assert.equal((await runJob(w, api)).code, 0);
    assert.deepEqual(statusOf(api.mrs[0]), ['Status::Merge Review']);
    const outside = path.join(w.root, 'outside');
    fs.writeFileSync(outside, 'untouched\n');
    w.appSymlinks(BRANCH, { 'sdk.ref': '.git/config', 'pnpm-lock.yaml': outside });
    const before = w.appHead(BRANCH);
    w.merge(23, 'fix(typescript): two', { 'typescript/packages/sdk-core/src/y.ts': 'y\n' });

    const { code, out } = await runJob(w, api);
    assert.equal(code, 0, out);
    assert.match(out, /has sdk\.ref \(mode 120000\), not a plain file, so the job writes nothing/);
    assert.equal(w.appHead(BRANCH), before);
    assert.equal(fs.readFileSync(outside, 'utf8'), 'untouched\n');
    assert.match(fs.readFileSync(path.join(w.sdk, 'build/app-sdk-ref/app/.git/config'), 'utf8'), /\[core\]/);
    assert.match(api.notes[api.mrs[0].iid][0].body, /not a plain file/);
    assert.deepEqual(statusOf(api.mrs[0]), ['Status::In Progress'], 'a person has to act: no longer ready');
  }));

test('a push to the branch just before it is closed keeps the merge request and the branch', () =>
  withWorld(async (w, api) => {
    const to = w.merge(12, 'fix(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    assert.equal((await runJob(w, api)).code, 0);
    w.appCommit('main', { 'sdk.ref': `${to}\n`, 'pnpm-lock.yaml': w.appShow(BRANCH, 'pnpm-lock.yaml') + '\n' });
    // The job reads the branch once to decide, and again just before it deletes it: the push lands in between
    api.opts.pushOnBranchGet = 2;

    const { code, out } = await runJob(w, api);
    assert.equal(code, 0, out);
    assert.match(out, /moved to .* since this run read .*: !100 and its branch are left as they are/);
    assert.equal(api.mrs[0].state_event, undefined);
    assert.equal(w.hasBranch(BRANCH), true);
    assert.deepEqual(statusOf(api.mrs[0]), ['Status::In Progress'], 'a person pushed: no longer ready');
  }));

for (const [kind, mode] of [['directory', '040000'], ['submodule', '160000']]) {
  test(`a branch that makes sdk.ref a ${kind} gets nothing written`, () =>
    withWorld(async (w, api) => {
      w.merge(12, 'fix(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
      assert.equal((await runJob(w, api)).code, 0);
      w.appOddSdkRef(BRANCH, kind);
      const before = w.appHead(BRANCH);
      w.merge(24, 'fix(typescript): two', { 'typescript/packages/sdk-core/src/y.ts': 'y\n' });

      const { code, out } = await runJob(w, api);
      assert.equal(code, 0, out);
      assert.match(out, new RegExp(`has sdk\\.ref \\(mode ${mode}\\), not a plain file, so the job writes nothing`));
      assert.equal(w.appHead(BRANCH), before);
      assert.match(api.notes[api.mrs[0].iid][0].body, /not a plain file/);
    }));
}

test("an app-main pin the SDK doesn't have, with the bot's branch open: the dependencies count as changed, and nothing is armed", () =>
  withWorld(async (w, api) => {
    w.merge(12, 'fix(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    assert.equal((await runJob(w, api)).code, 0);
    w.appCommit('main', 'sdk.ref', `${'e'.repeat(40)}\n`);
    const to = w.merge(25, 'fix(typescript): two', { 'typescript/packages/sdk-core/src/y.ts': 'y\n' });

    const { code, out } = await runJob(w, api);
    assert.equal(code, 0, out);
    assert.match(out, /can't be read to compare dependencies: auto-merge isn't set/);
    assert.equal(w.appShow(BRANCH, 'sdk.ref'), to);
    assert.match(api.mrs[0].description, /Not compared: the SDK at the commit app main pins could not be read/);
    assert.equal(api.mrs[0].merge_when_pipeline_succeeds, false);
  }));

test("an app-main pin the SDK doesn't have, with no branch: the job fails, saying how to fix the pin", () =>
  withWorld(async (w, api) => {
    w.appCommit('main', 'sdk.ref', `${'e'.repeat(40)}\n`);
    w.merge(12, 'fix(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });

    const { code, out } = await runJob(w, api);
    assert.equal(code, 1, out);
    assert.match(out, /the SDK has no commit e{40} \(the app's sdk\.ref\): set sdk\.ref by hand to an SDK commit/);
    assert.equal(w.hasBranch(BRANCH), false);
  }));

test('a branch where a person deleted sdk.ref gets nothing written, one comment, and the job passes', () =>
  withWorld(async (w, api) => {
    w.merge(12, 'fix(typescript): one', { 'typescript/packages/sdk-core/src/x.ts': 'x\n' });
    assert.equal((await runJob(w, api)).code, 0);
    w.appOddSdkRef(BRANCH, 'missing');
    const before = w.appHead(BRANCH);
    w.merge(26, 'fix(typescript): two', { 'typescript/packages/sdk-core/src/y.ts': 'y\n' });

    const { code, out } = await runJob(w, api);
    assert.equal(code, 0, out);
    assert.match(out, /sdk\.ref is missing on sdk-ref\/main, so the job writes nothing/);
    assert.equal(w.appHead(BRANCH), before);
    assert.deepEqual(statusOf(api.mrs[0]), ['Status::In Progress'], 'a person has to act: no longer ready');
    assert.equal(api.notes[api.mrs[0].iid].length, 1);
    assert.match(api.notes[api.mrs[0].iid][0].body, /sdk\.ref is missing on the branch/);

    // The same branch head again: no second comment
    w.merge(27, 'fix(typescript): three', { 'typescript/packages/sdk-core/src/z.ts': 'z\n' });
    assert.equal((await runJob(w, api)).code, 0);
    assert.equal(api.notes[api.mrs[0].iid].length, 1);
  }));
