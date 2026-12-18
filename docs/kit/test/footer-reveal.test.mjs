// caitlyn.ai's footer reveal (src/footer/reveal.mjs): the numbers ../src/scripts/footer.ts applies as the page scrolls,
// and the source rules that keep it smooth and the animation player off ordinary page loads.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { footerReveal, launcherLift } from '../src/footer/reveal.mjs';
import { noCdnPlugin, withoutCdn } from '../src/footer/no-cdn.mjs';

const page = { scrollHeight: 5000, innerHeight: 1000, footerHeight: 600 };
const range = page.scrollHeight - page.innerHeight;

test('the reveal starts a footer height before the end: content half its height down and fully shaded', () => {
  for (const scrollY of [0, 1000, range - 600]) {
    assert.deepEqual(footerReveal({ ...page, scrollY }), { y: 300, opacity: 1 }, `at ${scrollY}`);
  }
});

test('halfway through the last stretch the content is halfway up and the shade half clear', () => {
  const { y, opacity } = footerReveal({ ...page, scrollY: range - 300 });
  assert.ok(Math.abs(y - 150) < 1e-9, String(y));
  assert.ok(Math.abs(opacity - 0.5) < 1e-9, String(opacity));
});

test('at the end the content is in place and the shade gone, and overscroll holds there', () => {
  for (const scrollY of [range, range + 80]) assert.deepEqual(footerReveal({ ...page, scrollY }), { y: 0, opacity: 0 });
});

test("a footer taller than the window starts at half its height before the end, as caitlyn.ai's does", () => {
  const tall = { scrollHeight: 5000, innerHeight: 600, footerHeight: 800 };
  const end = tall.scrollHeight - tall.innerHeight;
  assert.deepEqual(footerReveal({ ...tall, scrollY: end - 400 }), { y: 400, opacity: 1 });
  assert.deepEqual(footerReveal({ ...tall, scrollY: end }), { y: 0, opacity: 0 });
});

test('a page too short to scroll, or a footer not yet measured, shows the footer at rest', () => {
  assert.deepEqual(footerReveal({ scrollY: 0, scrollHeight: 900, innerHeight: 900, footerHeight: 600 }), { y: 0, opacity: 0 });
  assert.deepEqual(footerReveal({ ...page, scrollY: 0, footerHeight: 0 }), { y: 0, opacity: 0 });
});

test('a page shorter than its footer is part revealed from the top, as on caitlyn.ai', () => {
  // range 400, start (400 - 600) / 400 = -0.5: at the top a third of the way through
  const { y, opacity } = footerReveal({ scrollY: 0, scrollHeight: 1400, innerHeight: 1000, footerHeight: 600 });
  assert.ok(Math.abs(opacity - 2 / 3) < 1e-9, String(opacity));
  assert.ok(Math.abs(y - 200) < 1e-9, String(y));
});

test('the launcher rises with the footer and stops at the top of the window', () => {
  assert.equal(launcherLift({ shown: 0, innerHeight: 900 }), 0);
  assert.equal(launcherLift({ shown: 312.4, innerHeight: 900 }), 312);
  // 900 - 56 - 32: the launcher's top 16px from the window's top
  assert.equal(launcherLift({ shown: 2000, innerHeight: 900 }), 812);
  assert.equal(launcherLift({ shown: 500, innerHeight: 60 }), 0);
});

test("the launcher stops below the site's fixed top bars, clear of their buttons", () => {
  // A phone at the end of a page: the top bar ends at 64px and the "On this page" bar at 112px
  assert.equal(launcherLift({ shown: 700, innerHeight: 844, top: 112, inset: 16 }), 844 - 112 - 56 - 32);
  // Its top edge then sits an inset below the bars
  const lift = launcherLift({ shown: 700, innerHeight: 844, top: 112 });
  assert.equal(844 - 16 - 56 - lift, 112 + 16);
  // Below the cap the footer decides
  assert.equal(launcherLift({ shown: 200, innerHeight: 844, top: 112 }), 200);
});

const script = readFileSync(new URL('../src/scripts/footer.ts', import.meta.url), 'utf8');
const animation = readFileSync(new URL('../src/scripts/footer-animation.ts', import.meta.url), 'utf8');

test('the reveal runs once a frame, from passive listeners, and moves the footer by transform and opacity only', () => {
  assert.match(script, /addEventListener\('scroll', schedule, \{ passive: true \}\)/);
  assert.match(script, /requestAnimationFrame\(update\)/);
  assert.match(script, /content\.style\.transform = .*translate3d\(0, \$\{roundedY\}px, 0\)/);
  assert.match(script, /shade\.style\.opacity = /);
  assert.doesNotMatch(script, /style\.(top|bottom|marginTop|height) = .*roundedY/);
});

test('only a fine pointer with motion welcome reveals; the gap takes the footer\'s height when it does', () => {
  assert.match(script, /matchMedia\('\(pointer: coarse\)'\)/);
  assert.match(script, /matchMedia\('\(prefers-reduced-motion: reduce\)'\)/);
  assert.match(script, /!coarse\.matches && !reduced\.matches && footerHeight > 0 && footerHeight <= innerHeight/);
  assert.match(script, /spacer\.style\.height = reveal \? `\$\{footerHeight\}px` : ''/);
});

test('the animation player loads only as the footer comes near, and never while motion is reduced', () => {
  assert.doesNotMatch(script, /^import .*dotlottie/m);
  assert.match(script, /new IntersectionObserver\(/);
  assert.match(script, /import\('\.\/footer-animation\.ts'\)/);
  assert.match(script, /if \(reduced\.matches\) \{\s*reduced\.addEventListener\('change', animate, \{ once: true \}\);\s*return;/);
});

test("the player is set as caitlyn.ai sets it, and serves its renderer from the site", () => {
  assert.match(animation, /autoplay: true,\s*loop: true,\s*speed: 1,/);
  assert.match(animation, /DotLottie\.setWasmUrl\(wasm\)/);
  assert.match(animation, /dotlottie-player\.wasm\?url/);
  // The renderer is checked first (HEAD, a GET if refused), and nothing starts unless it is there
  assert.match(animation, /let response = await fetch\(wasm, \{ method: 'HEAD' \}\);\s*if \(response\.status === 405 \|\| response\.status === 501\) response = await fetch\(wasm\);[\s\S]*?void response\.body\?\.cancel\(\)\.catch\(\(\) => \{\}\);[\s\S]*?if \(!response\.ok\) throw/);
  const kit = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.match(kit.dependencies['@lottiefiles/dotlottie-web'], /^\d+\.\d+\.\d+$/, 'pinned to an exact version');
});

test("caitlyn.ai's animation files are served as files, not written into every page", () => {
  const component = readFileSync(new URL('../src/components/CaitlynFooter.astro', import.meta.url), 'utf8');
  for (const name of ['lockup', 'motif']) {
    assert.match(component, new RegExp(`'\\.\\./assets/caitlyn-${name}-white\\.lottie\\?url&no-inline'`));
  }
});

test('the motif is drawn in a square turned box, so its canvas keeps the square animation round', () => {
  // The player sizes its canvas from the canvas's on-screen outline: a turned box that isn't square would give it a
  // canvas of the wrong shape, and stretch the motif
  const component = readFileSync(new URL('../src/components/CaitlynFooter.astro', import.meta.url), 'utf8');
  const square = component.match(/\.caitlyn-footer__motif-square \{([^}]*)\}/)?.[1] ?? '';
  assert.match(square, /aspect-ratio: 1;/);
  assert.match(square, /rotate: 80\.224deg;/);
  const holder = component.match(/\.caitlyn-footer__motif-art \{([^}]*)\}/)?.[1] ?? '';
  assert.match(holder, /aspect-ratio: 0\.618;/, "the box that holds the bottom row as caitlyn.ai's does");
  assert.doesNotMatch(holder, /rotate:/);
});

// The player as the site installs it (docs/site's node_modules, installed before these tests run in a docs build)
const player = new URL('../../site/node_modules/@lottiefiles/dotlottie-web/dist/index.js', import.meta.url);

test('the build takes every CDN out of the player, and a failed load retries the site\'s own copy', { skip: !existsSync(player) && 'docs/site not installed' }, () => {
  const code = readFileSync(player, 'utf8');
  assert.match(code, /https:\/\/unpkg\.com\//, 'the player as published falls back to unpkg');
  const out = withoutCdn(code);
  assert.doesNotMatch(out, /unpkg\.com|cdn\.jsdelivr\.net/);
  assert.match(out, /let i=this\._wasmURL;console\.warn/);
  // Through the Vite plugin, by the module's path; other modules are left alone
  const plugin = noCdnPlugin();
  assert.doesNotMatch(plugin.transform(code, player.pathname).code, /unpkg/);
  assert.equal(plugin.transform(code, '/x/node_modules/other/dist/index.js'), undefined);
});

test('a player whose code has changed fails the build rather than keep a CDN', () => {
  assert.throws(() => withoutCdn('const url = "https://example.org/renderer.wasm";'), /not where it was/);
  assert.throws(
    () => withoutCdn('let i=`https://unpkg.com/${a}@${b}/dist/dotlottie-player.wasm`; const x = "https://unpkg.com/other";'),
    /still names a CDN/,
  );
});

test('the animations draw only while the footer shows, and a click in the footer is not taken for a tab', () => {
  assert.match(script, /if \(\(shown > 0\) !== \(lastShown > 0\)\) animation\?\.setVisible\(shown > 0\)/);
  assert.match(animation, /freezeOnOffscreen: false/);
  assert.match(animation, /if \(next && media\.matches\) player\.unfreeze\(\);\s*else player\.freeze\(\);/);
  // One the window stops showing is held still
  assert.match(animation, /if \(!entry\.media\.matches\) \{\s*if \(entry\.player\?\.isLoaded\) entry\.player\.freeze\(\);/);
  // The "On this page" bar counts as a top bar by its summary, not its open list
  assert.match(script, /'mobile-starlight-toc nav'\)\]\.map\(\(bar\) => \(\{\s*bar,\s*edge: bar\.querySelector<HTMLElement>\(':scope > details > summary'\) \?\? bar,/);
  // Only a page with the widget watches for it
  assert.match(script, /if \(document\.querySelector\('script\[src\$="\/widget\.js"\]\[data-agent-id\]'\)\) \{\s*new MutationObserver/);
  assert.match(script, /event\.target\.matches\(':focus-visible'\)/);
  assert.match(script, /launcherLift\(\{ shown, innerHeight, top: covered \}\)/);
});

test("the lockup and motif play at complementary widths, with no gap between them", () => {
  const component = readFileSync(new URL('../src/components/CaitlynFooter.astro', import.meta.url), 'utf8');
  const media = [...component.matchAll(/data-media="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(media, ['not all and (min-width: 80rem)', '(min-width: 80rem)']);
});
