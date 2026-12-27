import { useEffect, useRef } from "react";

type LeaveDialogProps = { onStay: () => void; onLeave: () => void };

export function LeaveDialog({ onStay, onLeave }: LeaveDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  return (
    <dialog ref={dialog} className="confirm-dialog" aria-labelledby="leave-title" onClose={onStay}>
      <h2 id="leave-title" className="text-xl font-semibold">
        Je wijzigingen zijn nog niet bewaard.
      </h2>
      <p className="mt-2">Als je nu weggaat, ben je ze kwijt.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" autoFocus className="button button-primary" onClick={() => dialog.current?.close()}>
          Verder schrijven
        </button>
        <button type="button" className="button" onClick={onLeave}>
          Weggaan zonder bewaren
        </button>
      </div>
    </dialog>
  );
}
