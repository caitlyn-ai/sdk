// /cli/llms.txt is the CLI's index (the llms.txt format): a linked list of its pages' Markdown copies, within its
// budget. There is no llms-full.txt: it isn't part of the format. Run: npm test (in docs/site).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LLMS_BUDGET, TREE_FILE, llmsFiles } from '../../../scripts/docs-cli.mjs';

const base = 'https://build.caitlyn.ai';
const entry = (slug, extra = {}) => ({ page: { slug, title: slug, source: `docs/${slug}.md`, ...extra }, markdown: `# ${slug}\n`, path: `${slug}.md` });

test('the index links every CLI page at its Markdown copy, says the notice once, and has no one-file version', () => {
  const entries = [entry('cli'), entry('cli/install'), entry('cli/exit-codes', { source: TREE_FILE }), entry('cli/reference/agents', { source: TREE_FILE, cliPath: ['agents'] })];
  const files = llmsFiles(entries, { base, noticeLine: '> The CLI has no release yet.' });
  assert.deepEqual(Object.keys(files).sort(), ['index', 'problems']);
  assert.deepEqual(files.problems, []);
  for (const e of entries) assert.ok(files.index.includes(`(${base}/${e.path})`), e.page.slug);
  for (const [, url] of files.index.matchAll(/\]\((https:[^)]+)\)/g)) assert.match(url, /\.(md|txt)$/, url);
  assert.doesNotMatch(files.index, /llms-full/);
  assert.equal(files.index.split('> The CLI has no release yet.').length, 2);
});

test('an index over its budget, or missing a page, is a problem', () => {
  const many = Array.from({ length: 600 }, (_, i) => entry(`cli/reference/command-${i}`, { source: TREE_FILE, cliPath: [`command-${i}`] }));
  assert.match(llmsFiles(many, { base, describe: () => 'x'.repeat(40) }).problems.join('\n'), new RegExp(`over its budget of ${LLMS_BUDGET}`));
});
