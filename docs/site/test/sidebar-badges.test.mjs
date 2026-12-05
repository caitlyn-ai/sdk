// The sidebar's Beta markers are said once (scripts/docs-releases.mjs liftBeta): a group whose entries are all
// beta-only carries the marker in their place, a topic that is all beta-only carries it on its index alone, and an
// entry keeps its own only beside entries a stable release has. Run: npm test (in docs/site).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { allCss } from './styles.mjs';
import { BETA_MARKER, liftBeta, sidebarBeta, soleTopic } from '../../../scripts/docs-releases.mjs';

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

// Only what is wholly beta is marked (scripts/docs-releases.mjs sidebarBeta): a guide or topic page is never marked
// for what it says, Getting started's Stable | Beta switch and the Changelog's betas included.
test('a guide or topic page with beta content is not marked', () => {
  const label = '[New in 0.12.0-beta.1](/getting-started/#install-a-beta "Beta: not in a stable release yet")';
  const page = (slug, kind = 'docs') => ({ slug, kind, body: `Install a beta: ${label}`, siteBody: `<div data-channel-only="beta">${label}</div>` });
  for (const slug of ['getting-started', 'how-to-integrate', 'guides/ask-an-agent', 'authentication', 'faq', 'changelog', 'cli']) {
    assert.equal(sidebarBeta(page(slug)), false, slug);
  }
  assert.equal(sidebarBeta({ ...page('sdk/list-agents', 'reference'), operation: { channel: { text: 'New in 0.12.0-beta.1' } } }), true, 'a beta-only operation still is');
});

// A one-page topic shows no list under the divider (scripts/docs-releases.mjs soleTopic); the CSS hides both.
test('a one-page section shows no list under the divider, and a section of more pages keeps its list', () => {
  const topic = soleTopic({ label: 'Getting started', link: '/getting-started/' });
  assert.deepEqual(topic, { label: 'Getting started', link: '/getting-started/', icon: 'document', items: [{ label: 'Getting started', link: '/getting-started/', attrs: { 'data-sole': '' } }] });
  // The sections' rules are the docs kit's (styles/components.css)
  const css = allCss();
  const hides = (sel) => new RegExp(`${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{\\s*display:\\s*none;\\s*\\}`).test(css);
  assert.ok(hides('.sidebar-content:has(a[data-sole]) ul.top-level:has(> li > a[data-sole])'), 'the list is hidden');
  assert.ok(hides('.sidebar-content:has(a[data-sole]) .starlight-sidebar-topics::after'), 'the divider is hidden');
  // Only an entry marked data-sole hides anything: the rules name it, never the list on its own
  assert.doesNotMatch(css, /^\s*ul\.top-level\s*\{[^}]*display:\s*none/m);
});
