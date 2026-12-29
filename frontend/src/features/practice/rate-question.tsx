import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useId } from "react";
import { PROGRESS_KEY, questionProgressQuery } from "~/features/progress/queries";
import { rateQuestion } from "~/server/practice.functions";
import type { Rating } from "~/shared/api";
import { formatMoment } from "~/shared/format";
import { RATINGS } from "./ratings";

/** Rates a question without a round. The backend treats a second rating shortly after as a correction. */
export function RateQuestion({ questionId }: { questionId: string }) {
  const labelId = useId();
  const queryClient = useQueryClient();
  const { data: allProgress } = useQuery(questionProgressQuery);
  const progress = allProgress?.find((item) => item.questionId === questionId);

  const rate = useMutation({
    mutationFn: async (rating: Rating) => {
      const result = await rateQuestion({ data: { questionId, rating } });
      if (!result.ok) throw new Error("RATING_REFUSED");
    },
    // Waits for the new progress, so the buttons go from the clicked rating straight to the stored one.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PROGRESS_KEY }),
  });
  const current = rate.isPending ? rate.variables : progress?.lastRating;

  return (
    <div>
      <p id={labelId} className="font-semibold">
        Hoe goed ken je deze vraag?
      </p>
      <div className="ratings ratings-inline" role="group" aria-labelledby={labelId}>
        {RATINGS.map(({ value, label, color }) => (
          <button
            key={value}
            type="button"
            className="button justify-center"
            aria-pressed={current === value}
            aria-disabled={rate.isPending}
            onClick={() => !rate.isPending && rate.mutate(value)}
            style={
              current === value
                ? { color: "var(--color-paper)", background: color, borderColor: color }
                : { color, borderColor: color }
            }
          >
            {label}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="text-soft">
        {progress
          ? `${progress.attempts} keer geoefend, opnieuw vanaf ${formatMoment(progress.nextDueAt)}`
          : "Nog niet geoefend"}
      </p>
      {rate.isError && (
        <p role="alert" className="mt-3 text-marker-red">
          Dat is niet gelukt. Probeer het opnieuw.
        </p>
      )}
    </div>
  );
}
