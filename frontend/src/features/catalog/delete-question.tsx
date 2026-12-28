import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { PROGRESS_KEY } from "~/features/progress/queries";
import { deleteQuestion } from "~/server/catalog.functions";
import type { Question } from "~/shared/api";
import { ConfirmDialog } from "~/shared/confirm-dialog";
import { questionQuery, topicsQuery } from "./queries";

type DeleteQuestionProps = { question: Question; className: string; onDeleted?: () => Promise<void> };

export function DeleteQuestion({ question, className, onDeleted }: DeleteQuestionProps) {
  const queryClient = useQueryClient();
  const [asking, setAsking] = useState(false);

  const remove = useMutation({
    mutationFn: async () => {
      const result = await deleteQuestion({ data: { questionId: question.id } });
      // Already deleted in another tab is just as good.
      if (!result.ok && result.problem.code !== "NOT_FOUND") throw new Error("DELETE_REFUSED");
    },
    onSuccess: async () => {
      setAsking(false);
      // First everything that shows the question goes away, then the question itself. It must not be asked for again.
      await onDeleted?.();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["questions"], predicate: ({ queryKey }) => queryKey[1] !== question.id }),
        queryClient.invalidateQueries({ queryKey: topicsQuery.queryKey }),
        queryClient.invalidateQueries({ queryKey: PROGRESS_KEY }),
      ]);
      queryClient.removeQueries({ queryKey: questionQuery(question.id).queryKey });
    },
  });

  return (
    <>
      <button type="button" className={className} onClick={() => setAsking(true)}>
        Verwijder
      </button>
      {asking && (
        <ConfirmDialog
          title="Deze vraag definitief verwijderen?"
          cancelLabel="Behoud de vraag"
          confirmLabel={remove.isPending ? "Bezig met verwijderen" : "Verwijder definitief"}
          onCancel={() => setAsking(false)}
          onConfirm={() => !remove.isPending && remove.mutate()}
        >
          <p>
            Je kunt dit niet ongedaan maken. Ook je voortgang voor deze vraag verdwijnt. Oude rondes blijven leesbaar.
          </p>
          {!question.archived && <p className="mt-2">Wil je ze later misschien terug? Archiveer ze dan.</p>}
          <p role="alert" className="mt-2 text-marker-red">
            {remove.isError && "Verwijderen is niet gelukt. Probeer het opnieuw."}
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}
