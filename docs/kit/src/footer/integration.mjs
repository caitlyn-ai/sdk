// The Astro integration behind components/CaitlynFooter.astro: reads caitlyn.ai's footer once when the build starts
// (loadCaitlynFooter: Storyblok with STORYBLOK_TOKEN, else the saved copy), gives it to the component as the module
// `virtual:caitlyn-footer`, and when the build is done publishes it at /caitlyn-footer.json, where a later run compares
// it with Storyblok's to decide whether the site needs rebuilding (footerRefreshNeeded). It also keeps the footer's
// animation player off any CDN (./no-cdn.mjs).
import fs from 'node:fs';
import { noCdnPlugin } from './no-cdn.mjs';
import { FOOTER_JSON, loadCaitlynFooter } from './storyblok.mjs';

const MODULE = 'virtual:caitlyn-footer';
const RESOLVED = `\0${MODULE}`;

/** @returns {import('astro').AstroIntegration} */
export function caitlynFooter() {
  let footer;
  return {
    name: '@custom-d/caitlyn-docs-kit/footer',
    hooks: {
      'astro:config:setup': async ({ updateConfig, logger }) => {
        const loaded = await loadCaitlynFooter({ warn: (message) => logger.warn(message) });
        footer = loaded.footer;
        logger.info(`caitlyn.ai footer: ${loaded.source === 'storyblok' ? 'read from Storyblok' : 'the saved copy (no STORYBLOK_TOKEN, or Storyblok could not be read)'}`);
        updateConfig({
          vite: {
            // Not pre-bundled in development, so the player's code goes through noCdnPlugin there too
            optimizeDeps: { exclude: ['@lottiefiles/dotlottie-web'] },
            plugins: [
              noCdnPlugin(),
              {
                name: 'caitlyn-footer',
                resolveId: (id) => (id === MODULE ? RESOLVED : undefined),
                load: (id) => (id === RESOLVED ? `export default ${JSON.stringify(footer)};` : undefined),
              },
            ],
          },
        });
      },
      'astro:build:done': ({ dir }) => {
        fs.writeFileSync(new URL(FOOTER_JSON, dir), `${JSON.stringify(footer, null, 2)}\n`);
      },
    },
  };
}
