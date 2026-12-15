// The docs kit's way between the Caitlyn docs sites: the top bar's switch and the cross-site cards.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { describe, it } from 'node:test';

const read = (rel) => fs.readFileSync(new URL(rel, import.meta.url), 'utf8');

describe('the switch between the docs sites', () => {
  it('should be one control: this site named, the other site a real link that says it leaves', () => {
    const sw = read('../src/components/SiteSwitch.astro');
    // The landmark holds only the link, never the name beside it
    assert.match(sw, /<div class="caitlyn-site-switch">/);
    assert.match(sw, /<nav class="caitlyn-site-switch-nav" aria-label="Caitlyn documentation">\s*<a class="caitlyn-site-switch-other"/);
    // Hidden from screen readers, which hear the site's name in the lockup's
    assert.match(sw, /<span class="caitlyn-site-switch-current" aria-hidden="true">\{current\}<\/span>/);
    assert.doesNotMatch(sw, /aria-current/);
    assert.match(sw, /<a class="caitlyn-site-switch-other" href=\{other\.href\}>/);
    assert.match(sw, /\{other\.label\}<span aria-hidden="true"> ↗<\/span>/);
  });

  it('should be styled by the theme, the way across always in the top bar', () => {
    const css = read('../src/styles/caitlyn.css');
    for (const c of ['caitlyn-site-switch', 'caitlyn-site-switch-current', 'caitlyn-site-switch-other']) assert.match(css, new RegExp(`\\.${c} \\{`));
    // On a phone only the name hides: the way across stays in the top bar at every width
    assert.match(css, /@media \(max-width: 29\.99rem\) \{\s*\.caitlyn-site-switch-current \{\s*display: none;/);
    assert.doesNotMatch(css, /\n\s*\.caitlyn-site-switch(-nav|-other)? \{\s*display: none;/);
    // Below 23rem only a page with a sidebar, whose mobile menu carries it, drops the way across
    assert.match(css, /@media \(max-width: 22\.99rem\) \{\s*html\[data-has-sidebar\] \.caitlyn-site-switch-nav \{\s*display: none;/);
    // The lockup keeps its width; the name truncates instead
    assert.match(css, /\.caitlyn-site-title > \.site-title \{\s*flex-shrink: 0;/);
    assert.match(css, /\.caitlyn-site-switch \{[^}]*min-width: 0;/);
    assert.match(css, /\.caitlyn-site-switch-current \{[^}]*text-overflow: ellipsis;/);
  });
});

describe('the mobile menu', () => {
  it('should carry the way across above Starlight\'s own footer, for a phone', () => {
    const footer = read('../src/components/MobileMenuFooter.astro');
    assert.match(footer, /import Default from '@astrojs\/starlight\/components\/MobileMenuFooter\.astro';/);
    assert.match(footer, /<a class="caitlyn-site-switch-mobile" href=\{other\.href\}>/);
    assert.match(footer, /<Default \/>/);
    assert.match(read('../src/styles/caitlyn.css'), /\.caitlyn-site-switch-mobile \{/);
  });
});

describe('the cross-site cards', () => {
  it('should list each link with its site, its title marked as leaving, and where it is', () => {
    const cards = read('../src/components/CrossSiteCards.astro');
    assert.match(cards, /<ul class="caitlyn-cross-cards" data-columns=\{columns\} aria-label=\{label\}>/);
    assert.match(cards, /const columns = links\.length === 4 \? 2 : Math\.min\(links\.length, 3\);/);
    for (const part of ['site', 'title', 'text']) assert.match(cards, new RegExp(`class="caitlyn-cross-card-${part}"`));
    // Each link's name starts with its page's title, the site label after it (shown first by order: -1)
    assert.ok(cards.indexOf('caitlyn-cross-card-title') < cards.indexOf('caitlyn-cross-card-site'));
    assert.match(read('../src/styles/components.css'), /\.caitlyn-cross-card-site \{[^}]*order: -1;/);
    // A no-break space, so the arrow never wraps onto a line of its own
    assert.match(cards, /<span aria-hidden="true">&nbsp;↗<\/span>/);
    const css = read('../src/styles/components.css');
    // The columns follow the cards' own width (a container query), never the window's
    assert.match(cards, /<div class="caitlyn-cross-cards-frame">/);
    assert.match(css, /\.caitlyn-cross-cards-frame \{\s*container-type: inline-size;/);
    assert.match(css, /@container \(min-width: 30rem\) \{\s*\.caitlyn-cross-cards:not\(\[data-columns='1'\]\) \{\s*--caitlyn-cross-count: 2;/);
    assert.match(css, /\.caitlyn-cross-cards\[data-columns='3'\] li:nth-child\(3\) \{\s*grid-column: 1 \/ -1;/);
    assert.match(css, /@container \(min-width: 46rem\) \{\s*\.caitlyn-cross-cards\[data-columns='3'\] \{\s*--caitlyn-cross-count: 3;/);
    assert.doesNotMatch(css.slice(css.indexOf('.caitlyn-cross-cards-frame'), css.indexOf('was this page useful?')), /overflow-wrap: anywhere/);
  });
});
