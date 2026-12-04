// A hand-written page's sinceVersion is at least the latest release among the operations its front matter lists: the
// knowledge base filters on "since ≤ the reader's version", so a lower value hands the page to a reader whose workspace
// does not serve one of its operations, and Ask Caitlyn tells them it works. Streaming once said 5.115.0 while it listed
// WatchWorkspaceEvents, which arrived in 5.149.0. Reads the prepared model (scripts/docs-build.sh runs prepare-model
// first). Run: npm test (in docs/site).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseFrontMatter, sinceProblems, sinceVersion } from '../../../scripts/docs-metadata.mjs';
import { loadModel, operations } from '../../../scripts/docs-model.mjs';
import { readPages } from '../../../scripts/docs-guides.mjs';

const releases = new Map(operations(loadModel()).map((o) => [o.name, o.since]));

test('a page below the release of an operation it lists fails, naming the operation and the release it needs', () => {
  // docs/streaming.md's front matter before the fix
  const streaming = parseFrontMatter(`---
pageType: concept
sinceVersion: 5000115000000
resources:
  - conversation
  - workspace
integrations: []
operations:
  - SendMessage
  - WatchConversation
  - WatchWorkspaceEvents
---
`);
  const watch = releases.get('WatchWorkspaceEvents');
  assert.ok(sinceVersion(watch) > 5000115000000, `WatchWorkspaceEvents arrived in ${watch}, after 5.115.0`);
  const problems = sinceProblems(streaming, releases);
  assert.equal(problems.length, 1);
  assert.match(problems[0], new RegExp(`WatchWorkspaceEvents \\(${watch.replaceAll('.', '\\.')}\\)`));
  assert.match(problems[0], /sinceVersion 5000115000000 \(5\.115\.0\) is below/);
});

test('the latest release among the operations, or a later one, passes; an operation with no release is left alone', () => {
  const r = new Map([['A', '5.149.0'], ['B', '5.163.0'], ['C', 'next']]);
  const page = (since, ops) => ({ pageType: 'guide', sinceVersion: since, resources: [], integrations: [], operations: ops });
  assert.deepEqual(sinceProblems(page(5000163000000, ['A', 'B']), r), []);
  assert.deepEqual(sinceProblems(page(5000170000000, ['A', 'B']), r), []);
  assert.deepEqual(sinceProblems(page('5000163000000', ['A', 'B']), r), [], 'a number written as text');
  assert.deepEqual(sinceProblems(page(0, []), r), [], 'no operations');
  assert.deepEqual(sinceProblems(page(0, ['C', 'Unknown']), r), [], 'no release for them');
  // Below the earliest as well as only below the latest: the lowest release among them is not enough
  const [low] = sinceProblems(page(5000149000000, ['A', 'B']), r);
  assert.match(low, /below the release of B \(5\.163\.0\); the page needs 5000163000000 \(5\.163\.0\)/);
  assert.doesNotMatch(low, /\bA \(/);
});

test('every hand-written page is at least the release of each operation it lists', () => {
  const pages = readPages().filter((p) => p.metadata);
  assert.ok(pages.some((p) => p.file === 'docs/streaming.md'));
  const problems = pages.flatMap((p) => sinceProblems(p.metadata, releases).map((problem) => `${p.file}: ${problem}`));
  assert.deepEqual(problems, []);
});
