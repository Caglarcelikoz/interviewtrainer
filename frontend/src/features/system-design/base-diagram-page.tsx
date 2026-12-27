import { Link } from "@tanstack/react-router";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { ArchitectureDiagram } from "~/shared/diagram/architecture-diagram";
import lesson from "./base-diagram.json";
import { newNodes, STEPS } from "./steps";

type BaseDiagramPageProps = { step: number; onStepChange: (step: number) => void };

/** Works without the backend and never changes study progress. */
export function BaseDiagramPage({ step, onStepChange }: BaseDiagramPageProps) {
  const [enlarged, setEnlarged] = useState(false);
  useArrowKeys(step, onStepChange);

  return (
    <div className="page page-wide">
      <h1 className="title">Van één request naar een schaalbaar ontwerp</h1>
      <p className="mt-5 max-w-prose">{lesson.intro}</p>

      <section aria-label="Basisdiagram" className="mt-10">
        <Board step={step} onStepChange={onStepChange} />
        <button type="button" className="button mt-5" onClick={() => setEnlarged(true)}>
          Vergroot het diagram
        </button>
      </section>
      {enlarged && (
        <BoardDialog onClose={() => setEnlarged(false)}>
          <Board step={step} onStepChange={onStepChange} />
        </BoardDialog>
      )}

      <div className="max-w-3xl">
        <h2 className="mt-16 text-2xl font-semibold">Zo open je het gesprek</h2>
        <p className="mt-3">“{lesson.opening}”</p>

        <h2 className="mt-12 text-2xl font-semibold">Wanneer voeg je iets toe?</h2>
        <div className="mt-4 border-t border-line">
          {lesson.rules.map((rule) => (
            <details key={rule.name} className="border-b border-line py-4">
              <summary className="cursor-pointer">
                <span className="font-semibold">{rule.name}.</span> {rule.question}
              </summary>
              <p className="mt-3">{rule.reason}</p>
              <p className="mt-3">
                <strong className="font-semibold">Voorbeeld: </strong>
                {rule.example}
              </p>
            </details>
          ))}
        </div>

        <h2 className="mt-12 text-2xl font-semibold">Hetzelfde diagram, een andere vraag</h2>
        <dl className="mt-4 space-y-4">
          {lesson.applications.map((application) => (
            <div key={application.name}>
              <dt className="font-semibold">{application.name}</dt>
              <dd>{application.advice}</dd>
            </div>
          ))}
        </dl>

        <h2 className="mt-12 text-2xl font-semibold">Als er iets uitvalt</h2>
        <p className="mt-3">“{lesson.failure}”</p>

        <h2 className="mt-12 text-2xl font-semibold">Altijd meenemen</h2>
        <p className="mt-3">{lesson.checklist}</p>

        <Link
          to="/practice"
          search={{ mode: "RANDOM", size: 1, topics: [], tag: "classic-case" }}
          className="button button-primary mt-12"
        >
          Oefen een klassieke case
        </Link>
      </div>
    </div>
  );
}

function Board({ step, onStepChange }: BaseDiagramPageProps) {
  const current = STEPS[step - 1]!;
  const added = newNodes(step);
  return (
    <>
      <div className="steps" role="group" aria-label="Kies een stap">
        {STEPS.map(({ title }, index) => (
          <button
            key={title}
            type="button"
            className="button"
            aria-current={index + 1 === step ? "step" : undefined}
            onClick={() => onStepChange(index + 1)}
          >
            {index + 1}. {title}
          </button>
        ))}
      </div>
      <div aria-live="polite" className="my-6 max-w-prose">
        <p>{current.explanation}</p>
        {added.length > 0 && (
          <p className="mt-2 font-semibold text-new">Nieuw: {added.map((node) => node.title).join(", ")}</p>
        )}
      </div>
      <ArchitectureDiagram
        diagram={current.diagram}
        label={`Basisdiagram, stap ${step} van ${STEPS.length}: ${current.diagram.nodes.map((node) => node.title).join(", ")}`}
        newNodeIds={added.map((node) => node.id)}
      />
    </>
  );
}

function BoardDialog({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  // The browser keeps the focus inside, closes on Escape and returns the focus afterwards.
  useEffect(() => dialog.current?.showModal(), []);
  return (
    <dialog ref={dialog} className="board-dialog" aria-label="Basisdiagram, vergroot" onClose={onClose}>
      <div className="mb-4 flex justify-end">
        <button type="button" className="button" onClick={() => dialog.current?.close()}>
          Sluiten
        </button>
      </div>
      {children}
    </dialog>
  );
}

/** Left and right go through the steps, except where those keys already do something. */
function useArrowKeys(step: number, onStepChange: (step: number) => void) {
  const handle = useEffectEvent((event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    if ((event.target as HTMLElement).closest("input, textarea, select, .diagram-scroll")) return;
    const next = step + (event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0);
    if (next !== step && next >= 1 && next <= STEPS.length) onStepChange(next);
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => handle(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
}
