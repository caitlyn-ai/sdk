// caitlyn.ai's footer as caitlyn.ai behaves (components/CaitlynPageFrame.astro, components/CaitlynFooter.astro).
//
// The reveal: with a fine pointer and no preference for reduced motion, the footer is fixed at the bottom of the
// window behind the page, and a gap as tall as it ends the page (.caitlyn-footer-spacer), so the page slides up off
// it; over that last stretch its content rises into place and a black layer over it fades (../footer/reveal.mjs,
// caitlyn.ai's numbers). Otherwise, without scripts, or while the footer is taller than the window below its fixed top
// bars (it could not all be seen), it follows the page as a plain block. The switch keeps the page's height, so
// nothing moves.
//
// The fixed sidebars, and the Ask Caitlyn launcher, stop above as much of the footer as shows. The lockup and motif
// play as caitlyn.ai plays them once the footer comes near (./footer-animation.ts, loaded only then).
import { footerReveal, launcherLift } from '../footer/reveal.mjs';

const root = document.documentElement;
const footer = document.querySelector<HTMLElement>('.caitlyn-footer');
const spacer = document.querySelector<HTMLElement>('.caitlyn-footer-spacer');
const content = footer?.querySelector<HTMLElement>('.caitlyn-footer__frame');
const shade = footer?.querySelector<HTMLElement>('.caitlyn-footer__shade');

// With scripts, the sidebar can end where the footer starts (below), so from 50rem to 72rem a footer that follows the
// page can go back under Starlight's "On this page" bar (CaitlynFooter.astro's stacking)
root.classList.add('caitlyn-footer-scripted');

if (footer && spacer && content && shade) start(footer, spacer, content, shade);

function start(footer: HTMLElement, spacer: HTMLElement, content: HTMLElement, shade: HTMLElement) {
  const coarse = matchMedia('(pointer: coarse)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sidebars = document.querySelectorAll<HTMLElement>('.sidebar-pane, .right-sidebar');
  let footerHeight = footer.offsetHeight;
  let revealing = false;
  let frame = 0;
  // Only what changed is written
  let lastShown = -1;
  let lastY = NaN;
  let lastOpacity = NaN;
  let lastLift = -1;
  let launcher: HTMLElement | null = null;
  let animation: { setVisible(visible: boolean): void } | null = null;

  // The fixed bars at the top of the window (Starlight's top bar, and its "On this page" bar below 72rem), which stay
  // over the page, and so over a footer revealed behind it. The "On this page" bar is measured by its summary, the bar
  // itself, so its list, open below it, doesn't count
  const topBars = [
    ...[...document.querySelectorAll<HTMLElement>('.header')].map((bar) => ({ bar, edge: bar })),
    ...[...document.querySelectorAll<HTMLElement>('mobile-starlight-toc nav')].map((bar) => ({
      bar,
      edge: bar.querySelector<HTMLElement>(':scope > details > summary') ?? bar,
    })),
  ];
  const measureTopBars = () =>
    topBars.reduce(
      (bottom, { bar, edge }) => (getComputedStyle(bar).position === 'fixed' ? Math.max(bottom, edge.getBoundingClientRect().bottom) : bottom),
      0,
    );
  // Measured with the footer (measure, below), not every frame
  let covered = measureTopBars();

  // Reveal while the pointer is fine, motion is welcome, and all of the footer fits in the window below the top bars
  const setMode = () => {
    const reveal = !coarse.matches && !reduced.matches && footerHeight > 0 && footerHeight <= innerHeight - covered;
    if (reveal === revealing) return;
    revealing = reveal;
    // The gap takes the footer's place in the page, so the page's height doesn't change
    spacer.style.height = reveal ? `${footerHeight}px` : '';
    root.classList.toggle('caitlyn-footer-reveal', reveal);
    if (!reveal) {
      content.style.transform = '';
      shade.style.opacity = '';
      lastY = lastOpacity = NaN;
    }
  };

  // The launcher's fixed box in the widget's open shadow root: the one around its button. The widget sets its host's
  // own styles !important, and the box's from its own stylesheet, so the box is moved with `translate`, which it
  // doesn't use. Found again whenever the widget replaces it (it isn't there while the chat is open), and moved again
  // whenever the widget rewrites its style.
  let watched: ShadowRoot | null = null;
  const restyled = new MutationObserver(() => schedule());
  const findLauncher = () => {
    if (launcher?.isConnected) return launcher;
    launcher = null;
    const shadow = document.querySelector('caitlyn-widget')?.shadowRoot ?? null;
    // The launcher comes back when the chat closes, inside the widget: watched there for it
    if (shadow && shadow !== watched) {
      watched = shadow;
      new MutationObserver((records) => {
        if (launcher?.isConnected) return;
        const button = (node: Node) =>
          node instanceof Element && (node.matches('button[aria-expanded]') || !!node.querySelector('button[aria-expanded]'));
        if (records.some((record) => [...record.addedNodes].some(button))) schedule();
      }).observe(shadow, { childList: true, subtree: true });
    }
    let node: HTMLElement | null = shadow?.querySelector<HTMLElement>('button[aria-expanded]') ?? null;
    // The first fixed box around the button, if it is launcher-sized (not, say, a panel the button sits in)
    while (node && getComputedStyle(node).position !== 'fixed') node = node.parentElement;
    if (node && node.offsetWidth <= 96) {
      launcher = node;
      restyled.disconnect();
      restyled.observe(launcher, { attributes: true, attributeFilter: ['style'] });
    }
    lastLift = -1;
    return launcher;
  };

  const update = () => {
    frame = 0;
    // How much of the footer shows: from where the page ends (the gap's top while revealing) to the window's foot
    const top = (revealing ? spacer : footer).getBoundingClientRect().top;
    const shown = Math.max(0, Math.min(footerHeight, Math.round(innerHeight - top)));

    if (shown !== lastShown) {
      // The animations draw only while some of the footer shows
      if ((shown > 0) !== (lastShown > 0)) animation?.setVisible(shown > 0);
      lastShown = shown;
      for (const sidebar of sidebars) sidebar.style.setProperty('--caitlyn-footer-overlap', `${shown}px`);
    }

    const box = findLauncher();
    const lift = launcherLift({ shown, innerHeight, top: covered });
    if (box && (lift !== lastLift || box.style.translate !== (lift ? `0px ${-lift}px` : ''))) {
      lastLift = lift;
      box.style.translate = lift ? `0px ${-lift}px` : '';
    }

    if (revealing) {
      const { y, opacity } = footerReveal({ scrollY, scrollHeight: root.scrollHeight, innerHeight, footerHeight });
      const roundedY = Math.round(y * 10) / 10;
      const roundedOpacity = Math.round(opacity * 1000) / 1000;
      if (roundedY !== lastY) {
        lastY = roundedY;
        content.style.transform = roundedY ? `translate3d(0, ${roundedY}px, 0)` : '';
      }
      if (roundedOpacity !== lastOpacity) {
        lastOpacity = roundedOpacity;
        shade.style.opacity = String(roundedOpacity);
      }
    }
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };

  const measure = () => {
    footerHeight = footer.offsetHeight;
    covered = measureTopBars();
    if (revealing) spacer.style.height = `${footerHeight}px`;
    setMode();
    schedule();
  };
  coarse.addEventListener('change', measure);
  reduced.addEventListener('change', measure);
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', measure, { passive: true });
  // The footer's height changes with the window's width and fonts; the page's with images loading, details opening
  new ResizeObserver(measure).observe(footer);
  new ResizeObserver(schedule).observe(document.body);
  // On a page with the widget (its script, CaitlynWidget.astro), which adds itself whenever it loads, wherever in the
  // page, and opens its shadow root after: looked for whenever an element is added, and again a few times once the page
  // has loaded, while it isn't found
  if (document.querySelector('script[src$="/widget.js"][data-agent-id]')) {
    new MutationObserver(() => {
      if (!launcher?.isConnected) schedule();
    }).observe(document.body, { childList: true, subtree: true });
    const retry = (left: number) => {
      if (launcher?.isConnected || !left) return;
      schedule();
      setTimeout(() => retry(left - 1), 1000);
    };
    if (document.readyState === 'complete') retry(5);
    else addEventListener('load', () => retry(5), { once: true });
  }
  setMode();
  update();

  // A keyboard user tabbing into a footer that is still behind the page is taken to it (not a pointer's click on a link
  // that already shows, which a scroll would move from under it)
  footer.addEventListener('focusin', (event) => {
    if (!(event.target instanceof Element) || !event.target.matches(':focus-visible')) return;
    if (revealing && lastShown < footerHeight) scrollTo({ top: root.scrollHeight, behavior: reduced.matches ? 'auto' : 'smooth' });
  });

  // While the mobile menu is open, Starlight makes the frame inert (its sidebar pane's toggle event), so focus stays in
  // the menu: the footer, outside the frame, follows it
  document.getElementById('starlight__sidebar')?.addEventListener('toggle', (event) => {
    footer.inert = (event as ToggleEvent).newState === 'open';
  });

  // The lockup and motif animations, loaded as the footer comes within a window's height of showing, and not while
  // motion is reduced (the still images stay)
  const animate = () => {
    if (reduced.matches) {
      reduced.addEventListener('change', animate, { once: true });
      return;
    }
    import('./footer-animation.ts')
      .then(({ animateFooter }) => animateFooter(footer, reduced))
      .then((started) => {
        animation = started;
        started.setVisible(lastShown > 0);
      })
      .catch(() => {
      // The still lockup and motif stay
    });
  };
  const near = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      near.disconnect();
      animate();
    },
    { rootMargin: '0px 0px 100% 0px' },
  );
  // The gap's top is where the footer starts to show either way (it has no height while the footer follows the page);
  // the footer itself, while fixed behind the page, is always in the window
  near.observe(spacer);
}
