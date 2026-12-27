import { type ReactNode, type RefObject, useEffect, useEffectEvent, useRef, useState } from "react";
import { ArchitectureDiagram } from "./architecture-diagram";
import { describe, type Frame } from "./frames";

type StepBoardProps = {
  name: string;
  frames: Frame[];
  /** Counts from 1. */
  step: number;
  onStepChange: (step: number) => void;
};

/** Builds up a design one step at a time. The enlarged version shows the same step. */
export function StepBoard(props: StepBoardProps) {
  const [enlarged, setEnlarged] = useState(false);
  const section = useRef<HTMLElement>(null);
  useArrowKeys(section, props);
  return (
    <section ref={section} aria-label={props.name} data-step-board>
      <Board {...props} />
      <button type="button" className="button mt-5" onClick={() => setEnlarged(true)}>
        Vergroot het diagram
      </button>
      {enlarged && (
        <BoardDialog name={props.name} onClose={() => setEnlarged(false)}>
          <Board {...props} />
        </BoardDialog>
      )}
    </section>
  );
}

function Board({ name, frames, step, onStepChange }: StepBoardProps) {
  const frame = frames[step - 1]!;
  return (
    <>
      <div className="steps" role="group" aria-label="Kies een stap">
        {frames.map(({ title }, index) => (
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
        {frame.question && <p className="mb-2 font-semibold">{frame.question}</p>}
        <p>{frame.explanation}</p>
        <NewBlocks frame={frame} />
      </div>
      <ArchitectureDiagram
        diagram={frame.diagram}
        visibleIds={frame.visibleIds}
        newNodeIds={frame.added.map((node) => node.id)}
        label={`${name}, stap ${step} van ${frames.length}: ${describe(frame)}`}
      />
    </>
  );
}

export function NewBlocks({ frame }: { frame: Frame }) {
  if (frame.added.length === 0) return null;
  return <p className="mt-2 font-semibold text-new">Nieuw: {frame.added.map((node) => node.title).join(", ")}</p>;
}

function BoardDialog({ name, onClose, children }: { name: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  // The browser keeps the focus inside, closes on Escape and returns the focus afterwards.
  useEffect(() => dialog.current?.showModal(), []);
  return (
    <dialog ref={dialog} className="board-dialog" aria-label={`${name}, vergroot`} onClose={onClose}>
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
function useArrowKeys(section: RefObject<HTMLElement | null>, { frames, step, onStepChange }: StepBoardProps) {
  const handle = useEffectEvent((event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    if ((event.target as HTMLElement).closest("input, textarea, select, pre, .diagram-scroll")) return;
    // With several boards on the page, only the one that has the focus moves.
    const isOnlyBoard = document.querySelectorAll("[data-step-board]").length === 1;
    if (!isOnlyBoard && !section.current?.contains(event.target as Node)) return;
    const next = step + (event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0);
    if (next !== step && next >= 1 && next <= frames.length) onStepChange(next);
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => handle(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
}
