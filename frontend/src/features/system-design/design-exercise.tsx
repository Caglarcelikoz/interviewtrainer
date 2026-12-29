import { type ReactNode, useEffect, useReducer, useRef } from "react";
import { ArchitectureDiagram } from "~/shared/diagram/architecture-diagram";
import { describe, type Frame } from "~/shared/diagram/frames";
import { NewBlocks } from "~/shared/diagram/step-board";
import { Tally } from "~/shared/tally";
import { exerciseReducer, isSolved, type Option, optionsOf, scoreOf, shuffledOrder, startExercise } from "./exercise";

const VERDICTS: Record<Option["verdict"], { text: string; color: string }> = {
  best: { text: "Goede keuze", color: "var(--color-marker-green)" },
  partly: { text: "Past deels", color: "var(--color-marker-amber)" },
  wrong: { text: "Past hier niet", color: "var(--color-marker-red)" },
};

type DesignExerciseProps = {
  name: string;
  frames: Frame[];
  /** Where the candidate came from. */
  backLink: ReactNode;
  /** Another exercise to go on with, shown with the result. */
  nextLink?: ReactNode;
};

/** Choose the next part of a design yourself. Nothing is saved, and study progress does not change. */
export function DesignExercise({ name, frames, backLink, nextLink }: DesignExerciseProps) {
  // The first frame is given, every next one is the answer to a decision.
  const decisions = frames.slice(1).map((frame) => ({
    prompt: frame.decision!.prompt,
    options: optionsOf(frame.decision!, frame.explanation),
  }));
  const newOrders = () => decisions.map(({ options }) => shuffledOrder(options.length));
  const [state, dispatch] = useReducer(exerciseReducer, undefined, () => startExercise(newOrders()));
  const heading = useRef<HTMLHeadingElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const previous = useRef(state);

  const decision = decisions[state.current];
  const attempts = state.attempts[state.current] ?? [];
  const solved = isSolved(attempts);

  useEffect(() => {
    if (previous.current === state) return;
    const movedOn = previous.current.current !== state.current || attempts.length === 0;
    previous.current = state;
    if (movedOn) heading.current?.focus();
    else feedback.current?.focus({ preventScroll: true });
  }, [state, attempts.length]);

  if (!decision) {
    const score = scoreOf(state);
    return (
      <div className="page">
        <p className="text-soft">{name}</p>
        <h1 ref={heading} tabIndex={-1} className="title mt-3 outline-none">
          {score} van {decisions.length} meteen goed
        </h1>
        <p className="mt-4 text-soft">Alleen je eerste keuze telt. Dit verandert niets aan je voortgang.</p>
        <div className="mt-8 flex flex-wrap items-center gap-5">
          <button
            type="button"
            className="button button-primary"
            onClick={() => dispatch({ type: "restart", orders: newOrders() })}
          >
            Opnieuw oefenen
          </button>
          {nextLink}
          {backLink}
        </div>
        <ol className="mt-10 border-t border-line">
          {decisions.map(({ prompt, options }, index) => {
            const first = options[state.attempts[index]![0]!]!;
            const best = options[0]!;
            return (
              <li key={prompt} className="border-b border-line py-5">
                <h2 className="font-semibold">{prompt}</h2>
                <Verdict option={first} />
                {first !== best && (
                  <p className="mt-3">
                    <strong className="font-semibold">Beter: {best.label}. </strong>
                    {best.feedback}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    );
  }

  const frame = frames[solved ? state.current + 1 : state.current]!;
  const latest = decision.options[attempts.at(-1) ?? -1];
  const isLast = state.current === decisions.length - 1;

  return (
    <div className="page page-wide">
      <div className="flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <Tally total={decisions.length} done={state.current} label={`${state.current} keuzes gemaakt`} />
          <span className="text-soft">
            Keuze {state.current + 1} van {decisions.length}
          </span>
        </div>
        {backLink}
      </div>

      <p className="mt-8 text-soft">{name}</p>
      <h1 ref={heading} tabIndex={-1} className="mt-2 max-w-prose text-2xl font-semibold outline-none">
        {decision.prompt}
      </h1>

      <div role="group" aria-label="Wat voeg je toe?" className="mt-6 grid gap-3 md:grid-cols-3">
        {state.orders[state.current]!.map((index) => {
          const option = decision.options[index]!;
          const chosen = attempts.includes(index);
          return (
            <button
              key={option.label}
              type="button"
              className="button option"
              aria-disabled={chosen || solved}
              style={chosen ? { borderColor: VERDICTS[option.verdict].color } : undefined}
              onClick={() => dispatch({ type: "choose", decision: state.current, option: index })}
            >
              {option.label}
              {chosen && (
                <span className="font-normal" style={{ color: VERDICTS[option.verdict].color }}>
                  {VERDICTS[option.verdict].text}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div ref={feedback} tabIndex={-1} className="mt-6 max-w-prose outline-none">
        {latest && <Verdict option={latest} />}
        {latest && !solved && <p className="mt-2 text-soft">Kies nog eens.</p>}
        {solved && (
          <>
            <NewBlocks frame={frame} />
            <details className="mt-4">
              <summary className="cursor-pointer font-semibold">Vergelijk de andere opties</summary>
              {decision.options.slice(1).map((option) => (
                <Verdict key={option.label} option={option} />
              ))}
            </details>
            <button type="button" className="button button-primary mt-5" onClick={() => dispatch({ type: "next" })}>
              {isLast ? "Bekijk het resultaat" : "Volgende keuze"}
            </button>
          </>
        )}
      </div>

      <div className="mt-8">
        <ArchitectureDiagram
          diagram={frame.diagram}
          visibleIds={frame.visibleIds}
          newNodeIds={solved ? frame.added.map((node) => node.id) : []}
          label={`Je ontwerp tot nu toe: ${describe(frame)}`}
        />
      </div>
    </div>
  );
}

function Verdict({ option }: { option: Option }) {
  const { text, color } = VERDICTS[option.verdict];
  return (
    <p className="mt-3">
      <strong className="font-semibold" style={{ color }}>
        {text}: {option.label}.{" "}
      </strong>
      {option.feedback}
    </p>
  );
}
