// The dotLottie web player (../scripts/footer-animation.ts) loads its renderer from the URL it is given, the site's own
// copy, but falls back to a CDN (unpkg) when that fails, and starts from another (jsdelivr) until given one. A docs
// site never loads code from a third party, so the footer integration (./integration.mjs) runs the player's code
// through this as the site builds: a failed load then retries the site's own copy, and the default is empty. It fails
// the build if the player's code no longer looks as expected (a new version), rather than let a CDN through.

export const PLAYER = /[\\/]@lottiefiles[\\/]dotlottie-web[\\/]dist[\\/]index\.js$/;
const BACKUP = /`https:\/\/unpkg\.com\/\$\{\w+\}@\$\{\w+\}\/dist\/dotlottie-player\.wasm`/g;
const DEFAULT = /`https:\/\/cdn\.jsdelivr\.net\/npm\/\$\{\w+\}@\$\{\w+\}\/dist\/dotlottie-player\.wasm`/g;
const CDN = /https:\/\/(unpkg\.com|cdn\.jsdelivr\.net)\b/;

/** The player's code with no CDN in it. */
export function withoutCdn(code) {
  const backups = code.match(BACKUP)?.length ?? 0;
  if (!backups) throw new Error('@lottiefiles/dotlottie-web: its renderer\'s CDN fallback is not where it was (a new version?): check ../footer/no-cdn.mjs');
  const out = code.replace(BACKUP, 'this._wasmURL').replace(DEFAULT, '""');
  if (CDN.test(out)) throw new Error('@lottiefiles/dotlottie-web: its code still names a CDN: check ../footer/no-cdn.mjs');
  return out;
}

/** The Vite plugin that applies it. */
export function noCdnPlugin() {
  return {
    name: 'caitlyn-footer-no-cdn',
    enforce: 'pre',
    transform(code, id) {
      if (!PLAYER.test(id.split('?')[0])) return undefined;
      return { code: withoutCdn(code), map: null };
    },
  };
}
