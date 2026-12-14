// llms.txt (src/seo/llms.mjs): the index a docs site gives AI tools, and the check of what it links.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { llmsLinkProblems, llmsTxt } from '../src/seo/llms.mjs';

const BASE = 'https://docs.example.test';

test('llms.txt is the name, the summary as a quote, then each section with its pages linked at their Markdown copies', () => {
  const text = llmsTxt({
    title: 'Example docs',
    summary: ['How to use Example.', 'Every page is also Markdown.'],
    sections: [
      { heading: 'Start here', entries: [{ title: 'Home', url: `${BASE}/index.md`, description: 'Where to begin.' }] },
      { heading: 'Optional', entries: [] },
    ],
  });
  assert.equal(text, `# Example docs\n\n> How to use Example.\n> Every page is also Markdown.\n\n## Start here\n\n- [Home](${BASE}/index.md): Where to begin.\n\n## Optional\n\n`);
});

test("an entry's children sit indented under it, and a description of '' keeps its colon while none leaves the link alone", () => {
  const text = llmsTxt({
    title: 'Docs',
    sections: [
      {
        heading: 'A',
        entries: [
          { title: 'Changelog', url: `${BASE}/changelog.md`, description: 'Releases.', children: [{ title: 'Betas', url: `${BASE}/changelog/beta.xml`, description: 'Every release (Atom)' }] },
          { title: 'Blank', url: `${BASE}/blank.md`, description: '' },
          { title: 'Bare', url: `${BASE}/bare.md` },
        ],
      },
    ],
  });
  assert.equal(
    text,
    `# Docs\n\n\n## A\n\n- [Changelog](${BASE}/changelog.md): Releases.\n  - [Betas](${BASE}/changelog/beta.xml): Every release (Atom)\n- [Blank](${BASE}/blank.md): \n- [Bare](${BASE}/bare.md)\n`,
  );
});

test('every link on the site must be a Markdown copy or .txt file it publishes, or a path it allows; other hosts are left alone', (t) => {
  const site = fs.mkdtempSync(path.join(os.tmpdir(), 'llms-'));
  t.after(() => fs.rmSync(site, { recursive: true, force: true }));
  for (const f of ['guide.md', 'cli/llms.txt', 'feed.xml', 'page/index.html']) {
    fs.mkdirSync(path.dirname(path.join(site, f)), { recursive: true });
    fs.writeFileSync(path.join(site, f), 'x');
  }
  fs.writeFileSync(
    path.join(site, 'llms.txt'),
    llmsTxt({
      title: 'Docs',
      sections: [
        {
          heading: 'A',
          entries: ['guide.md', 'cli/llms.txt', 'feed.xml', 'page/', 'gone.md'].map((f) => ({ title: f, url: `${BASE}/${f}` })).concat({ title: 'Elsewhere', url: 'https://other.example.test/page/' }),
        },
      ],
    }),
  );
  assert.deepEqual(llmsLinkProblems({ site, base: BASE, allow: ['/feed.xml'] }), [
    `links ${BASE}/page/, which is not a Markdown copy the site publishes`,
    `links ${BASE}/gone.md, which is not a Markdown copy the site publishes`,
  ]);
  assert.equal(llmsLinkProblems({ site, base: BASE }).length, 3);
});
