import { type ReactNode, useEffect, useRef, useState } from "react";
import type { Item, Rating } from "~/shared/api";
import { Explanation } from "~/shared/explanation";
import { RATINGS } from "./ratings";
import { useRoundShortcuts } from "./use-round-shortcuts";

type QuestionCardProps = {
  item: Item;
  /** True while a request is running. */
  busy: boolean;
  error: string | null;
  /** Extra choice next to the buttons, before the explanation is open. */
  designLink?: ReactNode;
  onReveal: () => void;
  onRate: (rating: Rating, note: string) => void;
};

/** Give it a new key for every question, so the hint and the note start empty. */
export function QuestionCard({ item, busy, error, designLink, onReveal, onRate }: QuestionCardProps) {
  const [hintOpen, setHintOpen] = useState(false);
  const [note, setNote] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const answer = useRef<HTMLElement>(null);
  const openedHere = useRef(false);
  const revealed = item.explanation !== null;

  useEffect(() => {
    if (item.position > 1) heading.current?.focus();
  }, [item.position]);

  useEffect(() => {
    if (revealed && openedHere.current) answer.current?.focus({ preventScroll: true });
  }, [revealed]);

  function reveal() {
    if (busy || revealed) return;
    openedHere.current = true;
    onReveal();
  }

  function rate(rating: Rating) {
    if (!busy && revealed) onRate(rating, note);
  }

  useRoundShortcuts({ onHint: () => setHintOpen(true), onReveal: reveal, onRate: rate });

  return (
    <article>
      <div className="question">
        <p className="text-soft">{item.topicName}</p>
        <h1 ref={heading} tabIndex={-1} className="title mt-3 outline-none">
          {item.prompt}
        </h1>
        <div aria-live="polite">{hintOpen && <p className="marker mt-4">{item.hint}</p>}</div>
      </div>

      {!revealed && (
        <>
          <p className="mt-8 text-soft">Geef je antwoord hardop. Bekijk daarna pas de uitleg.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" className="button button-primary" aria-disabled={busy} onClick={reveal}>
              Toon uitleg <kbd>spatie</kbd>
            </button>
            {!hintOpen && (
              <button type="button" className="button" onClick={() => setHintOpen(true)}>
                Hint <kbd>H</kbd>
              </button>
            )}
            {designLink}
          </div>
        </>
      )}

      {item.explanation && (
        <section ref={answer} tabIndex={-1} aria-label="Uitleg" className="mt-8 outline-none">
          <svg viewBox="0 0 600 8" preserveAspectRatio="none" className="mb-7 block h-2 w-full" aria-hidden="true">
            <path
              className="draw"
              pathLength={1}
              d="M2 5C90 2 170 6 290 4S500 2 598 5"
              fill="none"
              stroke="var(--color-ink)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
          <Explanation explanation={item.explanation} />

          <label className="mt-10 block">
            <span className="font-semibold">Notitie voor jezelf</span> <span className="text-soft">(optioneel)</span>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={2000}
              rows={2}
              className="field mt-2"
            />
          </label>

          <div className="ratings" role="group" aria-label="Hoe goed was je antwoord?">
            {RATINGS.map(({ value, label, color }, index) => (
              <button
                key={value}
                type="button"
                aria-disabled={busy}
                onClick={() => rate(value)}
                className="button justify-center"
                style={{ color, borderColor: color }}
              >
                {label} <kbd>{index + 1}</kbd>
              </button>
            ))}
          </div>
        </section>
      )}

      <p role="alert" className="mt-4 text-marker-red ">
        {error}
      </p>
    </article>
  );
}
