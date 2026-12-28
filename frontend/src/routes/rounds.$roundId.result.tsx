import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { messageFor, resultQuery } from "~/features/practice/queries";
import { RATINGS, ratingOf } from "~/features/practice/ratings";
import { startRound } from "~/server/practice.functions";
import { formatMoment } from "~/shared/format";
import { Tally } from "~/shared/tally";

export const Route = createFileRoute("/rounds/$roundId/result")({
  loader: async ({ context, params }) => {
    await context.queryClient.query({ ...resultQuery(params.roundId), staleTime: "static" });
  },
  component: ResultPage,
});

function ResultPage() {
  const { roundId } = Route.useParams();
  const navigate = Route.useNavigate();
  const { data: result } = useSuspenseQuery(resultQuery(roundId));
  const weakCount = result.counts.AGAIN + result.counts.HARD;
  // Repeating needs a completed round. After an early stop the Weak mode does the same job.
  const canRetry = weakCount > 0 && result.status === "COMPLETED";

  const retry = useMutation({
    mutationFn: () => startRound({ data: { mode: "RETRY", size: weakCount, sourceRoundId: roundId } }),
    onSuccess: (started) => {
      if (started.ok) navigate({ to: "/rounds/$roundId", params: { roundId: started.data.id } });
    },
  });
  const error = retry.isError
    ? "De ronde kon niet starten. Probeer het opnieuw."
    : retry.data && !retry.data.ok && messageFor(retry.data.problem);

  return (
    <div className="page">
      <h1 className="title">{headline(result.status === "COMPLETED", weakCount, result.items.length)}</h1>
      <p className="mt-4 text-soft">
        {result.items.length} van {result.size} vragen beoordeeld. Dit is je eigen oordeel, geen score.
      </p>

      <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4">
        {RATINGS.map(({ value, label, color }) => (
          <div key={value} style={{ color }}>
            <dt className="font-semibold">{label}</dt>
            <dd className="mt-2 flex min-h-9 items-center">
              {result.counts[value] > 0 ? (
                <Tally total={result.counts[value]} color={color} label={String(result.counts[value])} />
              ) : (
                <span>geen</span>
              )}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-10 flex flex-wrap gap-3">
        {canRetry && (
          <button
            type="button"
            className="button button-primary"
            aria-disabled={retry.isPending}
            onClick={() => !retry.isPending && retry.mutate()}
          >
            {weakCount === 1 ? "Oefen de lastige vraag opnieuw" : `Oefen de ${weakCount} lastige vragen opnieuw`}
          </button>
        )}
        <Link to="/practice" className={canRetry ? "button" : "button button-primary"}>
          Nieuwe ronde
        </Link>
      </div>
      <p role="alert" className="mt-4 text-marker-red">
        {error}
      </p>

      {result.items.length > 0 && (
        <ol className="mt-10 border-t border-line">
          {result.items.map((item) => {
            const rating = ratingOf(item.rating);
            return (
              <li key={item.itemId} className="border-b border-line py-5">
                <div className="flex items-baseline justify-between gap-6">
                  <h2 className="font-semibold">
                    <Link to="/questions/$questionId" params={{ questionId: item.questionId }} className="link">
                      {item.prompt}
                    </Link>
                  </h2>
                  <span className="shrink-0 font-semibold" style={{ color: rating.color }}>
                    {rating.label}
                  </span>
                </div>
                {item.note && <p className="marker mt-1 text-[1.4rem]">{item.note}</p>}
                <p className="mt-1 text-soft">
                  {item.topicName}, opnieuw vanaf {formatMoment(item.nextDueAt)}
                </p>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

function headline(completed: boolean, weak: number, reviewed: number): string {
  if (!completed) return "Ronde gestopt.";
  if (weak === 0) return "Alles zat goed.";
  if (weak === reviewed) return "Lastige ronde. Alles komt terug.";
  return weak === 1 ? "Eén vraag om nog eens te oefenen." : `${weak} vragen om nog eens te oefenen.`;
}
