/**
 * Lets the browser blend the old and the new state.
 * TanStack Query tells React about new data in a timer, so the browser waits for the timer after that one.
 */
export function withViewTransition(update: () => void) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!document.startViewTransition || reduced) {
    update();
    return;
  }
  document.startViewTransition(async () => {
    update();
    await new Promise((resolve) => setTimeout(resolve));
  });
}
