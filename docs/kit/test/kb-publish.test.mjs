// The knowledge-base publisher with a site's own schema (src/kb/publish.mjs). The developer site's tests
// (scripts/docs-kb-publish.test.mjs) cover a run end to end; these cover what a schema changes.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { PublishError, createPublisher } from '../src/kb/publish.mjs';
import { frontMatter, parseFrontMatter } from '../src/front-matter.mjs';

const FIELDS = ['type', 'audience', 'minutes'];
const schema = {
  fields: FIELDS,
  options: { type: ['how-to', 'deep-dive'], audience: ['end-user', 'admin'] },
  numberFields: ['minutes'],
  metadataProblems: (m) => (m.type === undefined ? ['type: missing'] : []),
  source: 'site.config.mjs',
};

function build(pages) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kb-'));
  const site = path.join(dir, 'site');
  for (const p of pages) {
    fs.mkdirSync(path.dirname(path.join(site, p.path)), { recursive: true });
    fs.writeFileSync(path.join(site, p.path), `${frontMatter(p.metadata, FIELDS)}# ${p.path}\n`);
  }
  const manifest = path.join(dir, 'pages.json');
  fs.writeFileSync(manifest, JSON.stringify({ live: true, pages: pages.map((p) => ({ path: p.path, url: `https://docs.example.test/${p.path.replace(/\.md$/, '/')}`, metadata: p.metadata })) }));
  return { manifest, site };
}

test('front matter round-trips lists and numbers', () => {
  const m = { type: 'how-to', audience: ['end-user', 'admin'], minutes: 3 };
  assert.deepEqual(parseFrontMatter(`${frontMatter(m, FIELDS)}body`), m);
  assert.equal(parseFrontMatter('no front matter'), null);
});

test('hand-written text in front matter is read plain, or from double quotes when it has a colon in it', () => {
  const m = parseFrontMatter('---\ndescription: Load files, and keep them in step.\ntitle: "Sign in: from a browser, with \\"PKCE\\""\n---\nbody');
  assert.equal(m.description, 'Load files, and keep them in step.');
  assert.equal(m.title, 'Sign in: from a browser, with "PKCE"');
});

test('front matter reads a list whose items sit at the key\'s own column, as YAML allows', () => {
  const indented = '---\naudience:\n  - end-user\n  - admin\nminutes: 3\n---\nbody';
  const flush = '---\naudience:\n- end-user\n- admin\nminutes: 3\n---\nbody';
  assert.deepEqual(parseFrontMatter(flush), { audience: ['end-user', 'admin'], minutes: 3 });
  assert.deepEqual(parseFrontMatter(flush), parseFrontMatter(indented));
});

test('pages load with the schema\'s fields, a number field read as a number', () => {
  const { loadPages } = createPublisher(schema);
  const { pages, live } = loadPages({ ...build([{ path: 'use/chat.md', metadata: { type: 'how-to', audience: ['end-user'], minutes: 3 } }]), error: () => {} });
  assert.equal(live, true);
  assert.deepEqual(pages[0].metadata, { type: 'how-to', audience: ['end-user'], minutes: 3 });
  assert.equal(pages[0].externalId, 'https://docs.example.test/use/chat/');
});

test('a page the schema finds a problem with stops the run', () => {
  const { loadPages } = createPublisher(schema);
  const errors = [];
  assert.throws(() => loadPages({ ...build([{ path: 'a.md', metadata: { audience: ['admin'] } }]), error: (e) => errors.push(e) }), PublishError);
  assert.deepEqual(errors, ['a.md: type: missing']);
});

test('the knowledge base\'s fields are checked against the schema\'s options, naming where the schema lives', () => {
  const { fieldProblems } = createPublisher(schema);
  const kbFields = [
    { key: 'type', choices: [{ key: 'how-to' }] },
    { key: 'audience', choices: [{ key: 'end-user' }, { key: 'admin' }] },
  ];
  assert.deepEqual(fieldProblems(kbFields, [{ metadata: { type: 'how-to', audience: ['admin'] } }]), [
    'the knowledge base has no field "minutes"',
    'type: site.config.mjs allows "deep-dive", which the knowledge base does not have',
  ]);
});

test('a preview build\'s pages are refused with the site\'s own message', async () => {
  const { publish } = createPublisher({ ...schema, previewRefused: 'not from a preview' });
  await assert.rejects(publish({ kb: {}, pages: [], live: false }), { message: 'not from a preview' });
});
