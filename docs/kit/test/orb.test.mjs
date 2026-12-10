// The landing page orb (src/scripts/orb.ts) runs only in a browser with WebGL, so these check its source for the one
// rule a page's layout can break: the canvas is resized whenever the hero's outer box, or the artwork, changes size.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const source = readFileSync(new URL('../src/scripts/orb.ts', import.meta.url), 'utf8');

test("the orb's canvas follows the hero's border box, not its content box", () => {
  // A full-bleed hero padded out to the page's column keeps its content box when only the window's width changes, so a
  // content-box observer would leave the canvas at its old width and stretch the orb.
  assert.match(source, /\.observe\(hero, \{ box: 'border-box' \}\)/);
  assert.doesNotMatch(source, /\.observe\(hero\b(?!, \{ box: 'border-box' \}\))/);
});

test("the orb's canvas follows the artwork's size too", () => {
  assert.match(source, /\.observe\(box\)/);
});

test('the orb draws straight after a resize, and follows a change of pixel density', () => {
  assert.match(source, /tick = 0;\s*wake\(\);/);
  assert.match(source, /matchMedia\(`\(resolution: \$\{devicePixelRatio\}dppx\)`\)/);
});

test('the orb slides in from the right unless the hero asks for the top left', () => {
  assert.match(source, /const FROM: Record<string, \[number, number\]> = \{ right: \[1, 0\], 'top-left': \[-Math\.SQRT1_2, -Math\.SQRT1_2\] \}/);
  assert.match(source, /Object\.hasOwn\(FROM, fromName\) \? FROM\[fromName\] : FROM\.right/);
});

