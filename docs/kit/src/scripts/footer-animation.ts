// The footer's lockup (under xl) and motif (from xl) as caitlyn.ai plays them: its own Lottie files
// (../assets/caitlyn-lockup-white.lottie, ../assets/caitlyn-motif-white.lottie, from caitlyn.ai), in the dotLottie web
// player caitlyn.ai uses (@lottiefiles/dotlottie-web, the version on caitlyn.ai), set as caitlyn.ai sets it: autoplay,
// loop, at normal speed, fitted into the box. Loaded by ./footer.ts only as the footer comes near, so an ordinary
// page load doesn't pay for the player. Each canvas sits over its still image, which stays until the animation has
// drawn, and for good when the player or the file fails to load, or motion is reduced.
//
// The player's renderer is served with the site, never from a CDN: it is fetched here first, and no animation starts
// unless that worked; the player's own fallback to a CDN is taken out at build time (../footer/no-cdn.mjs).
import { DotLottie } from '@lottiefiles/dotlottie-web';
import wasm from '@lottiefiles/dotlottie-web/dist/dotlottie-player.wasm?url';

/** What ./footer.ts tells the animations: whether any of the footer shows, so they draw only then. */
export interface FooterAnimation {
  setVisible(visible: boolean): void;
}

export async function animateFooter(footer: HTMLElement, reduced: MediaQueryList): Promise<FooterAnimation> {
  // Only asked whether it is there (the player then loads it, once); fetched if the server won't answer that
  let response = await fetch(wasm, { method: 'HEAD' });
  if (response.status === 405 || response.status === 501) response = await fetch(wasm);
  // A fallback GET's body is cancelled, not read: on a server that refuses HEAD the player downloads it again
  void response.body?.cancel().catch(() => {});
  if (!response.ok) throw new Error(`The animation player's renderer could not be loaded (${response.status})`);
  DotLottie.setWasmUrl(wasm);

  let visible = true;
  const players: { canvas: HTMLCanvasElement; player?: DotLottie; media: MediaQueryList }[] = [];
  for (const canvas of footer.querySelectorAll<HTMLCanvasElement>('canvas[data-lottie]')) {
    // Each plays only where it is shown (the lockup under xl, the motif from xl): the other loads if the window changes
    players.push({ canvas, media: matchMedia(canvas.dataset.media ?? 'all') });
  }

  const sync = () => {
    for (const entry of players) {
      if (reduced.matches) {
        entry.player?.destroy();
        entry.player = undefined;
        entry.canvas.parentElement?.classList.remove('caitlyn-footer--playing');
        continue;
      }
      // One the window no longer shows (the lockup from 80rem, the motif under it) is held still; it plays again if shown
      if (!entry.media.matches) {
        if (entry.player?.isLoaded) entry.player.freeze();
        continue;
      }
      if (entry.player) {
        if (visible && entry.player.isLoaded) entry.player.unfreeze();
        continue;
      }
      const { canvas } = entry;
      // The player sizes its canvas from the canvas's on-screen outline (autoResize). The motif's box is turned, so its
      // outline is larger than the box, but it is square (CaitlynFooter.astro), as the animation is: drawn at the right
      // shape, a little finer than needed. Its own off-screen check is off: a footer fixed behind the page is always "on
      // screen", so ./footer.ts says when it shows (setVisible)
      const player = new DotLottie({
        canvas,
        src: canvas.dataset.lottie!,
        autoplay: true,
        loop: true,
        speed: 1,
        renderConfig: { autoResize: true, freezeOnOffscreen: false },
      });
      entry.player = player;
      // Held still if the footer was hidden by the time it loaded
      player.addEventListener('load', () => {
        if (!visible || !entry.media.matches) player.freeze();
      });
      // Shown in place of the still image once its first frame is drawn
      player.addEventListener('frame', function shown() {
        player.removeEventListener('frame', shown);
        canvas.parentElement?.classList.add('caitlyn-footer--playing');
      });
      player.addEventListener('loadError', () => {
        player.destroy();
        canvas.parentElement?.classList.remove('caitlyn-footer--playing');
      });
    }
  };
  for (const { media } of players) media.addEventListener('change', sync);
  reduced.addEventListener('change', sync);
  sync();

  return {
    setVisible(next) {
      if (next === visible) return;
      visible = next;
      for (const { player, media } of players) {
        if (!player?.isLoaded) continue;
        if (next && media.matches) player.unfreeze();
        else player.freeze();
      }
    },
  };
}
