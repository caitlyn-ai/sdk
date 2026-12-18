// The numbers behind caitlyn.ai's footer reveal (../scripts/footer.ts), kept apart from the page so they can be tested.
//
// On caitlyn.ai the footer is fixed at the bottom of the window, behind the page, and the page ends with a gap as tall
// as the footer, so scrolling to the end slides the page up off it. Over the last stretch of the scroll, the footer's
// content rises from half the footer's height below its place to its place, and a black layer over it fades from
// opaque to clear (caitlyn.ai's footer component, measured against its scroll progress from 0 at the top to 1 at the
// end). The stretch starts where the gap starts to show: a footer's height before the end, or half of it for a footer
// taller than the window.

/**
 * Where the reveal is at a scroll position: `y`, how far below its place the footer's content sits (px), and
 * `opacity`, the black layer's.
 */
export function footerReveal({ scrollY, scrollHeight, innerHeight, footerHeight }) {
  const range = scrollHeight - innerHeight;
  if (!(range > 0) || !(footerHeight > 0)) return { y: 0, opacity: 0 };
  const progress = Math.min(1, Math.max(0, scrollY / range));
  const start = (range - (footerHeight > innerHeight ? footerHeight / 2 : footerHeight)) / range;
  // caitlyn.ai maps [start, 1] onto the reveal and holds either end outside it
  const t = start >= 1 ? 1 : Math.min(1, Math.max(0, (progress - start) / (1 - start)));
  return { y: 0.5 * footerHeight * (1 - t), opacity: 1 - t };
}

/**
 * How far to raise the Ask Caitlyn launcher (bottom right) so it sits above the footer rather than over it: by as much
 * of the footer as shows, but never so far that the launcher (`launcher` px tall, `inset` px from the window's edges)
 * reaches the fixed bars at the top of the window (`top`, where they end: the site's top bar, and its "On this page"
 * bar), whose buttons it would cover.
 */
export function launcherLift({ shown, innerHeight, top = 0, launcher = 56, inset = 16 }) {
  return Math.round(Math.max(0, Math.min(shown, innerHeight - top - launcher - 2 * inset)));
}
