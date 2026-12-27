import { useEffect, useEffectEvent } from "react";
import type { Rating } from "~/shared/api";
import { RATINGS } from "./ratings";

type Actions = { onHint: () => void; onReveal: () => void; onRate: (rating: Rating) => void };

/** H shows the hint, space opens the explanation and 1 to 4 rate the answer. */
export function useRoundShortcuts({ onHint, onReveal, onRate }: Actions) {
  const handle = useEffectEvent((event: KeyboardEvent) => {
    // A key that is held down must never answer two questions.
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target as HTMLElement;
    if (target.closest("input, textarea, select, [contenteditable]")) return;
    // The rating buttons are out of reach behind an enlarged diagram.
    if (document.querySelector("dialog[open]")) return;

    if (event.key.toLowerCase() === "h") onHint();
    // Space already activates buttons and links, and scrolls a focused code block.
    if (event.key === " " && !target.closest("button, a, summary, pre")) {
      event.preventDefault();
      onReveal();
    }
    const rating = RATINGS[Number(event.key) - 1];
    if (rating) onRate(rating.value);
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => handle(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
}
