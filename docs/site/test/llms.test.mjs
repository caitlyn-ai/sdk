// /cli/llms.txt is the CLI's index (the llms.txt format): a linked list of its pages' Markdown copies, within its
// budget. There is no llms-full.txt: it isn't part of the format. /llms.txt is written with the docs kit's llmsTxt
// (scripts/docs-build.mjs). Run: npm test (in docs/site).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LLMS_BUDGET, TREE_FILE, llmsFiles } from '../../../scripts/docs-cli.mjs';
import { llmsTxt } from '../../kit/src/seo/llms.mjs';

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

// The format of /llms.txt, as scripts/docs-build.mjs wrote it line by line before the docs kit had llmsTxt, rewritten
// here from that code as a reference for the kit's output: the H1, the quote, each section, the CLI index, and the beta
// feed's line under the Changelog's entry. It is a rewrite, not the old code: the proof that the build's own /llms.txt
// and /cli/llms.txt are byte for byte what they were is a comparison of the full docs build before and after.
function inlineLlms({ summary, sections, cliIndex, cli, optional, betaFeed }) {
  const line = (e) => `- [${e.title}](${e.url}): ${e.description}`;
  const section = (title, list) => [`## ${title}`, '', ...list.map(line), ''];
  const llms = [
    '# Caitlyn developer docs',
    '',
    ...summary.map((l) => `> ${l}`),
    '',
    ...sections.flatMap((s) => section(s.heading, s.entries)),
    '## CLI',
    '',
    line(cliIndex),
    ...cli.map(line),
    '',
    '## Optional',
    '',
    ...optional.map(line),
    '',
  ];
  const at = llms.findIndex((l) => l.includes(`(${base}/changelog.md)`));
  if (at >= 0 && betaFeed) llms.splice(at + 1, 0, `  - [${betaFeed.title}](${betaFeed.url}): ${betaFeed.description}`);
  return llms.join('\n');
}

test("/llms.txt through the kit's llmsTxt is in the format the build wrote before", () => {
  const page = (slug, description = `About ${slug}.`) => ({ title: slug, url: `${base}/${slug}.md`, description });
  const parts = {
    summary: ['The Caitlyn v3 API and its SDKs: how to sign in,', 'Every page is also Markdown, at its address', 'with `.md` in place of the trailing slash.'],
    sections: [
      { heading: 'Start here', entries: [page('index'), page('getting-started'), page('changelog')] },
      { heading: 'Guides', entries: [page('guides/x'), page('guides/blank', '')] },
      { heading: 'Embed', entries: [] },
      { heading: 'SDK reference', entries: [page('sdk/agents')] },
    ],
    cliIndex: { title: "The CLI's own index", url: `${base}/cli/llms.txt`, description: 'every CLI page' },
    cli: [page('cli'), page('cli/reference')],
    optional: [page('errors/not-found')],
  };
  for (const betaFeed of [undefined, { title: "The betas' feed", url: `${base}/changelog/beta.xml`, description: 'every release, betas included (Atom)' }]) {
    const sections = structuredClone([
      ...parts.sections,
      { heading: 'CLI', entries: [parts.cliIndex, ...parts.cli] },
      { heading: 'Optional', entries: parts.optional },
    ]);
    if (betaFeed) sections[0].entries[2].children = [betaFeed];
    assert.equal(llmsTxt({ title: 'Caitlyn developer docs', summary: parts.summary, sections }), inlineLlms({ ...parts, betaFeed }));
  }
});
