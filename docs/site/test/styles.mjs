// The site's stylesheets as the browser loads them (astro.config.mjs customCss): the docs kit's theme, the language
// tabs, the docs kit's components, then this site's own. The tests that read the CSS read all of it, in this order.
import fs from 'node:fs';

export const STYLESHEETS = [
  ['caitlyn.css', new URL('../../kit/src/styles/caitlyn.css', import.meta.url)],
  ['custom.css', new URL('../src/styles/custom.css', import.meta.url)],
  ['kit components.css', new URL('../../kit/src/styles/components.css', import.meta.url)],
  ['components.css', new URL('../src/styles/components.css', import.meta.url)],
];

/** Each stylesheet as [name, text], in load order. */
export const stylesheets = () => STYLESHEETS.map(([name, url]) => [name, fs.readFileSync(url, 'utf8')]);

/** Every stylesheet's text, joined in load order. */
export const allCss = () => stylesheets().map(([, text]) => text).join('\n');
