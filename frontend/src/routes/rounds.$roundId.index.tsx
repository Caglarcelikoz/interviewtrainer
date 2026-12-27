import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { QuestionCard } from "~/features/practice/question-card";
import { messageFor, roundQuery } from "~/features/practice/queries";
import { PROGRESS_KEY } from "~/features/progress/queries";
import { abandonRound, revealItem, reviewItem } from "~/server/practice.functions";
import type { Rating, Result, Round } from "~/shared/api";
import { Tally } from "~/shared/tally";
import { withViewTransition } from "~/shared/view-transition";

export const Route = createFileRoute("/rounds/$roundId/")({
  loader: async ({ context, params }) => {
    const round = await context.queryClient.fetchQuery({ ...roundQuery(params.roundId), staleTime: 0 });
    if (round.status !== "ACTIVE") throw redirect({ to: "/rounds/$roundId/result", params });
  },
  component: RoundPage,
});

const CONNECTION_ERROR = "Geen verbinding. Er is niets verloren, probeer het opnieuw.";

function RoundPage() {
  const { roundId } = Route.useParams();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const { data: round } = useSuspenseQuery(roundQuery(roundId));
  const [stopping, setStopping] = useState(false);
  const item = round.currentItem;

  const setRound = (next: Round) =>
    withViewTransition(() => queryClient.setQueryData(roundQuery(roundId).queryKey, next));

  const reveal = useMutation({
    mutationFn: (itemId: string) => revealItem({ data: { roundId, itemId } }),
    onSuccess: (result) => {
      if (result.ok) setRound({ ...round, currentItem: result.data });
    },
  });

  // Rating again after a lost answer is safe: the backend recognises the same review.
  const review = useMutation({
    mutationFn: (input: { itemId: string; rating: Rating; note: string }) =>
      reviewItem({ data: { roundId, ...input } }),
    onSuccess: async (result) => {
      if (!result.ok) return;
      void queryClient.invalidateQueries({ queryKey: PROGRESS_KEY });
      if (result.data.status === "ACTIVE") setRound(result.data);
      else await navigate({ to: "/rounds/$roundId/result", params: { roundId } });
    },
  });

  const stop = useMutation({
    mutationFn: () => abandonRound({ data: { roundId } }),
    onSuccess: async (result) => {
      if (result.ok) await navigate({ to: "/rounds/$roundId/result", params: { roundId } });
    },
  });

  // The round has just ended and the result page is loading.
  if (!item) return null;

  return (
    <div className="page">
      <div className="mb-10 flex items-center justify-between gap-6">
        <div className="flex min-w-0 items-center gap-4">
          <Tally
            total={round.size}
            done={round.reviewedCount}
            label={`${round.reviewedCount} van ${round.size} vragen beoordeeld`}
          />
          <span className="whitespace-nowrap text-soft">
            {item.position} van {round.size}
          </span>
        </div>
        {!stopping && (
          <button type="button" className="link shrink-0" onClick={() => setStopping(true)}>
            Stop ronde
          </button>
        )}
      </div>

      {stopping && (
        <div role="group" aria-label="Ronde stoppen" className="mb-10 border-y border-line py-5">
          <p>Je kunt deze ronde daarna niet hervatten. Je beoordelingen tot nu toe blijven bewaard.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" className="button" aria-disabled={stop.isPending} onClick={() => stop.mutate()}>
              Ja, stop de ronde
            </button>
            <button type="button" autoFocus className="button" onClick={() => setStopping(false)}>
              Ga door
            </button>
          </div>
          <p role="alert" className="mt-3 text-marker-red">
            {errorOf(stop)}
          </p>
        </div>
      )}

      <QuestionCard
        key={item.id}
        item={item}
        busy={reveal.isPending || review.isPending}
        error={errorOf(review) ?? errorOf(reveal)}
        designLink={
          item.designExercise && (
            <Link
              to="/system-design/oefenen/$key"
              params={{ key: item.questionId }}
              search={{ round: roundId }}
              className="button"
            >
              Ontwerp zelf
            </Link>
          )
        }
        onReveal={() => reveal.mutate(item.id)}
        onRate={(rating, note) => review.mutate({ itemId: item.id, rating, note })}
      />
    </div>
  );
}

function errorOf(mutation: { isError: boolean; data: Result<unknown> | undefined }): string | null {
  if (mutation.isError) return CONNECTION_ERROR;
  return mutation.data && !mutation.data.ok ? messageFor(mutation.data.problem) : null;
}
