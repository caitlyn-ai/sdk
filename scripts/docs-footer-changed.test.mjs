// scripts/docs-footer-changed.mjs: its exit codes (0 to rebuild, 10 for nothing to rebuild, 11 when Storyblok or the
// live copy can't be read, with a warning on stderr, anything else a failed check), and with --pipeline, the child
// pipeline it writes for docs:footer-check (.gitlab-ci.yml) and the exit codes that job acts on (0 written, 11 written
// but amber), and with --stop-unless-changed and --check-built, what a refresh child's docs:build acts on (0 to go on,
// 12 and the marker to stop). The script
// runs as a child process with fetch replaced (FAKE_FETCH: what Storyblok and the live site answer), so nothing
// leaves the machine. The live copy is the docs kit's fixture read the same way, never the saved copy, which
// docs/kit/scripts/footer-save.mjs rewrites.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { normaliseFooter } from '../docs/kit/src/footer/storyblok.mjs';
import { BUILT, EXPECTED, childPipeline } from './docs-footer-changed.mjs';

const SCRIPT = new URL('./docs-footer-changed.mjs', import.meta.url).pathname;
const settings = JSON.parse(fs.readFileSync(new URL('../docs/kit/test/fixtures/storyblok-settings.json', import.meta.url), 'utf8'));
const fixtureFooter = normaliseFooter(settings.story.content, { links: settings.links, warn: () => {} });

// Replaces fetch before the script runs. Each route is a URL prefix and its answer: a status, "throw" (fetch rejects),
// "bad body" (a JSON body that throws when read, as a malformed answer the check doesn't expect would), "not json" (a
// body that isn't JSON, as an HTML error page), or a JSON body.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'docs-footer-changed-'));
test.after(() => fs.rmSync(dir, { recursive: true, force: true }));
const stub = path.join(dir, 'fake-fetch.mjs');
fs.writeFileSync(
  stub,
  `const routes = JSON.parse(process.env.FAKE_FETCH);
globalThis.fetch = async (url) => {
  const key = Object.keys(routes).find((prefix) => String(url).startsWith(prefix));
  const answer = key === undefined ? 404 : routes[key];
  if (answer === 'throw') throw new Error('getaddrinfo ENOTFOUND');
  if (answer === 'not json') return { ok: true, status: 200, json: async () => { throw new SyntaxError('Unexpected token < in JSON'); } };
  if (answer === 'bad body') return { ok: true, status: 200, json: async () => ({ get columns() { throw new Error('a body nobody expected'); } }) };
  const status = typeof answer === 'number' ? answer : 200;
  return { ok: status < 400, status, json: async () => answer };
};
`,
);

const run = (routes, env = {}, args = []) =>
  spawnSync(process.execPath, ['--import', stub, SCRIPT, ...args], {
    encoding: 'utf8',
    env: { PATH: process.env.PATH, STORYBLOK_TOKEN: 'test token', FAKE_FETCH: JSON.stringify(routes), ...env },
  });

const SPACE = 'https://api.storyblok.com/v2/cdn/spaces/me';
const STORYBLOK = 'https://api.storyblok.com/v2/cdn/stories/';
const LIVE = 'https://build.caitlyn.ai/caitlyn-footer.json';
const space = { space: { version: 1 } };

test('exit 0 when the live site shows another footer, or none', () => {
  const changed = structuredClone(fixtureFooter);
  changed.secondary = [];
  for (const live of [changed, 404]) {
    const result = run({ [SPACE]: space, [STORYBLOK]: settings, [LIVE]: live });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /rebuilding build\.caitlyn\.ai/);
  }
});

test('exit 10 when the live site already shows that footer', () => {
  const result = run({ [SPACE]: space, [STORYBLOK]: settings, [LIVE]: fixtureFooter });
  assert.equal(result.status, 10, result.stderr);
  assert.match(result.stdout, /nothing to rebuild/);
});

test('exit 11, with a warning on stderr, when Storyblok cannot be read', () => {
  for (const [routes, env] of [[{ [STORYBLOK]: 503 }, {}], [{ [STORYBLOK]: 'throw' }, {}], [{}, { STORYBLOK_TOKEN: '' }]]) {
    const result = run(routes, env);
    assert.equal(result.status, 11, result.stderr);
    assert.match(result.stderr, /^warning: caitlyn\.ai footer: could not read the footer from Storyblok/m);
  }
});

test('exit 11, with a warning on stderr, when the live copy cannot be read: only a 404 is no copy', () => {
  for (const [live, why] of [[500, /\(it answered 500\)/], ['throw', /\(getaddrinfo ENOTFOUND\)/], ['not json', /Unexpected token/]]) {
    const result = run({ [SPACE]: space, [STORYBLOK]: settings, [LIVE]: live });
    assert.equal(result.status, 11, result.stderr);
    assert.match(result.stderr, /^warning: caitlyn\.ai footer: could not read https:\/\/build\.caitlyn\.ai\/caitlyn-footer\.json /m);
    assert.match(result.stderr, why);
  }
});

test('any other exit when the check itself fails', () => {
  // The live site answers with a body the comparison can't read: the error is not caught, and the script fails
  const result = run({ [SPACE]: space, [STORYBLOK]: settings, [LIVE]: 'bad body' });
  assert.notEqual(result.status, 0);
  assert.notEqual(result.status, 10);
  assert.notEqual(result.status, 11);
  assert.match(result.stderr, /a body nobody expected/);
});

test('--pipeline: the footer changed, so the child is this repository\'s pipeline with FOOTER_REFRESH, and exit 0', () => {
  const file = path.join(dir, 'changed.yml');
  const result = run({ [SPACE]: space, [STORYBLOK]: settings, [LIVE]: 404 }, {}, ['--pipeline', file]);
  assert.equal(result.status, 0, result.stderr);
  const written = fs.readFileSync(file, 'utf8');
  assert.equal(written, childPipeline(true));
  assert.match(written, /^include:\n {2}- local: \.gitlab-ci\.yml\nvariables:\n {2}FOOTER_REFRESH: 'true'\n/m);
  // The refresh's own steps, on its copies of docs:build, docs:publish and docs:knowledge-base only
  assert.match(written, /^docs:build:\n {2}script:\n {4}- node scripts\/docs-footer-current\.mjs\n {4}- node scripts\/docs-footer-changed\.mjs --stop-unless-changed\n {4}- scripts\/docs-build\.sh\n {4}- node scripts\/docs-footer-changed\.mjs --check-built\n {4}- node scripts\/docs-footer-current\.mjs\n {2}allow_failure:\n {4}exit_codes: \[12\]\n {2}artifacts:\n {4}when: always\n/m);
  assert.match(written, /^docs:publish:\n {2}script:\n {4}- 'if \[ -f build\/docs\/footer-refresh-skipped \]; then cat build\/docs\/footer-refresh-skipped; exit 12; fi'\n {4}- !reference \[\.docs-publish, script\]\n {2}allow_failure:\n {4}exit_codes: \[12\]\n/m);
  assert.match(written, /^docs:knowledge-base:\n {2}script:\n {4}- 'if \[ -f build\/docs\/footer-refresh-skipped \]; then cat build\/docs\/footer-refresh-skipped; exit 12; fi'\n {4}- !reference \[\.docs-knowledge-base-publish, script\]\n {2}allow_failure:\n {4}exit_codes: \[12\]\n/m);
});

test('--pipeline: the footer is unchanged, so the child does nothing, and exit 0 (a passed check)', () => {
  const file = path.join(dir, 'unchanged.yml');
  const result = run({ [SPACE]: space, [STORYBLOK]: settings, [LIVE]: fixtureFooter }, {}, ['--pipeline', file]);
  assert.equal(result.status, 0, result.stderr);
  const written = fs.readFileSync(file, 'utf8');
  assert.equal(written, childPipeline(false));
  assert.doesNotMatch(written, /include:|FOOTER_REFRESH|environment:/);
  assert.match(written, /^footer-unchanged:\n/m);
});

test('--pipeline: Storyblok cannot be read, so the child does nothing, and exit 11 (amber)', () => {
  const file = path.join(dir, 'unreadable.yml');
  const result = run({ [STORYBLOK]: 503 }, {}, ['--pipeline', file]);
  assert.equal(result.status, 11, result.stderr);
  assert.equal(fs.readFileSync(file, 'utf8'), childPipeline(false));
  assert.match(result.stderr, /^warning: caitlyn\.ai footer: could not read the footer from Storyblok/m);
});

test('--pipeline: a pipeline that cannot be written fails the check, with no exit the job allows', () => {
  // Its folder doesn't exist, as when the job's working directory isn't what the script expects
  const file = path.join(dir, 'missing', 'pipeline.yml');
  const result = run({ [SPACE]: space, [STORYBLOK]: settings, [LIVE]: 404 }, {}, ['--pipeline', file]);
  assert.ok(![0, 10, 11].includes(result.status), `exit ${result.status}`);
  assert.match(result.stderr, /ENOENT/);
  assert.equal(fs.existsSync(file), false);

  const noFile = run({ [SPACE]: space, [STORYBLOK]: settings, [LIVE]: 404 }, {}, ['--pipeline']);
  assert.ok(![0, 10, 11].includes(noFile.status), `exit ${noFile.status}`);
  assert.match(noFile.stderr, /--pipeline needs a file/);
});

test('--stop-unless-changed: exit 0 while the footers still differ, no marker, and the footer kept for --check-built', () => {
  const cwd = fs.mkdtempSync(path.join(dir, 'stop-'));
  const result = spawnSync(process.execPath, ['--import', stub, SCRIPT, '--stop-unless-changed'], {
    cwd,
    encoding: 'utf8',
    env: { PATH: process.env.PATH, STORYBLOK_TOKEN: 'test token', FAKE_FETCH: JSON.stringify({ [SPACE]: space, [STORYBLOK]: settings, [LIVE]: 404 }) },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(fs.existsSync(path.join(cwd, 'build/docs/footer-refresh-skipped')), false);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(cwd, EXPECTED), 'utf8')), fixtureFooter);
  assert.ok(!EXPECTED.startsWith('build/docs/'), 'outside build/docs, which the build empties');
});

test('--stop-unless-changed: exit 12 and the marker once the live site shows that footer (a stacked refresh), or Storyblok cannot be read', () => {
  for (const [routes, why] of [
    [{ [SPACE]: space, [STORYBLOK]: settings, [LIVE]: fixtureFooter }, /already shows caitlyn\.ai's footer, so this footer refresh builds and publishes nothing/],
    [{ [STORYBLOK]: 503 }, /could not read the footer from Storyblok .*, so this footer refresh builds and publishes nothing/],
    [{ [SPACE]: space, [STORYBLOK]: settings, [LIVE]: 502 }, /could not read https:\/\/build\.caitlyn\.ai\/caitlyn-footer\.json \(it answered 502\), so this footer refresh builds and publishes nothing/],
    [{ [SPACE]: space, [STORYBLOK]: settings, [LIVE]: 'throw' }, /\(getaddrinfo ENOTFOUND\), so this footer refresh builds and publishes nothing/],
  ]) {
    const cwd = fs.mkdtempSync(path.join(dir, 'stop-'));
    const result = spawnSync(process.execPath, ['--import', stub, SCRIPT, '--stop-unless-changed'], {
      cwd,
      encoding: 'utf8',
      env: { PATH: process.env.PATH, STORYBLOK_TOKEN: 'test token', FAKE_FETCH: JSON.stringify(routes) },
    });
    assert.equal(result.status, 12, result.stderr);
    const marker = fs.readFileSync(path.join(cwd, 'build/docs/footer-refresh-skipped'), 'utf8');
    assert.match(marker, why);
    assert.match(result.stderr, /^warning: caitlyn\.ai footer: /m);
  }
});

// --check-built in a folder laid out as docs:build leaves it: the footer --stop-unless-changed kept, and the built site's
const checkBuilt = (expected, built) => {
  const cwd = fs.mkdtempSync(path.join(dir, 'built-'));
  for (const [file, footer] of [[EXPECTED, expected], [BUILT, built]]) {
    if (footer === undefined) continue;
    fs.mkdirSync(path.dirname(path.join(cwd, file)), { recursive: true });
    fs.writeFileSync(path.join(cwd, file), JSON.stringify(footer));
  }
  const result = spawnSync(process.execPath, [SCRIPT, '--check-built'], { cwd, encoding: 'utf8', env: { PATH: process.env.PATH } });
  const marker = path.join(cwd, 'build/docs/footer-refresh-skipped');
  return { ...result, marker: fs.existsSync(marker) ? fs.readFileSync(marker, 'utf8') : undefined };
};

test('--check-built: exit 0 when the site shows the footer read before the build, its keys in any order', () => {
  const reordered = Object.fromEntries(Object.entries(fixtureFooter).reverse());
  const result = checkBuilt(fixtureFooter, reordered);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.marker, undefined);
});

test('--check-built: exit 12 and the marker when the build showed another footer (the saved copy)', () => {
  const saved = structuredClone(fixtureFooter);
  saved.secondary = [];
  const result = checkBuilt(fixtureFooter, saved);
  assert.equal(result.status, 12, result.stderr);
  assert.match(result.marker, /built with a footer other than the one read from Storyblok .*, so this footer refresh publishes nothing/);
  assert.match(result.stderr, /^warning: caitlyn\.ai footer: /m);
});

test('--check-built: a missing file fails, red, with no exit the job allows', () => {
  for (const [expected, built] of [[undefined, fixtureFooter], [fixtureFooter, undefined]]) {
    const result = checkBuilt(expected, built);
    assert.ok(![0, 12].includes(result.status), `exit ${result.status}`);
    assert.match(result.stderr, /ENOENT/);
    assert.equal(result.marker, undefined);
  }
});
