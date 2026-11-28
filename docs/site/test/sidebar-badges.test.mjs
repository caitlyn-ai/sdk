// The sidebar's Beta markers are said once (scripts/docs-releases.mjs liftBeta): a group whose entries are all
// beta-only carries the marker in their place, a topic that is all beta-only carries it on its index alone, and an
// entry keeps its own only beside entries a stable release has. Run: npm test (in docs/site).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { BETA_MARKER, liftBeta } from '../../../scripts/docs-releases.mjs';

const beta = (label) => ({ label, link: `/${label}/`, badge: BETA_MARKER });
const stable = (label) => ({ label, link: `/${label}/` });
const marked = (items) => items.flatMap((i) => [...(i.badge ? [i.label] : []), ...marked(i.items ?? [])]);

test('a group of beta-only entries is marked once, from the deepest group up', () => {
  const items = [
    { label: 'Command reference', items: [beta('All commands'), beta('ai'), { label: 'agents', items: [beta('agents'), beta('agents list')] }] },
  ];
  liftBeta(items);
  assert.deepEqual(marked(items), ['Command reference']);
});

test('a topic that is beta-only throughout keeps the marker on its index alone', () => {
  const items = [beta('Overview'), { label: 'Recipes', items: [beta('Ask an agent'), beta('Keep a folder in step')] }, { label: 'Command reference', items: [beta('ai'), beta('api')] }];
  liftBeta(items, { topic: true });
  assert.deepEqual(marked(items), ['Overview']);
});

test('an entry beside stable ones keeps its own marker, and its group none', () => {
  const items = [{ label: 'Agents', items: [stable('List agents'), beta('Copy an agent'), { label: 'Draft', items: [beta('Edit the draft'), beta('Reset the draft')] }] }];
  liftBeta(items, { topic: true });
  assert.deepEqual(marked(items), ['Copy an agent', 'Draft']);
});

test('a group with a badge of its own keeps it, and its entries keep theirs', () => {
  const own = { text: 'Preview', variant: 'default' };
  const items = [{ label: 'SDK reference', badge: own, items: [beta('a'), beta('b')] }];
  liftBeta(items);
  assert.equal(items[0].badge, own);
  assert.deepEqual(marked(items), ['SDK reference', 'a', 'b']);
});

// The marker sits inline after a link's label, never on a line of its own: a reference link (one line, cut with an
// ellipsis) is a flex row in which only the label shrinks.
test('a reference link keeps its marker on the label\'s line', () => {
  const css = fs.readFileSync(path.join(import.meta.dirname, '../src/styles/components.css'), 'utf8');
  const rule = (sel) => css.match(new RegExp(`${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`))?.[1] ?? '';
  assert.match(rule('.sidebar-content a[data-ref]'), /display:\s*flex/);
  assert.match(rule('.sidebar-content a[data-ref] > span:not(.sl-badge)'), /min-width:\s*0/);
  assert.match(rule('.sidebar-content a[data-ref] > .sl-badge'), /flex:\s*none/);
  assert.doesNotMatch(css, /\.sidebar-content a\[data-ref\] > span \{/, 'no rule makes every span of a reference link a block');
});
