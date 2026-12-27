import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { activeRoundQuery } from "~/features/practice/queries";
import { Tally } from "~/shared/tally";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.fetchQuery(activeRoundQuery),
  component: HomePage,
});

function HomePage() {
  const { data: round } = useSuspenseQuery(activeRoundQuery);

  if (round) {
    return (
      <div className="page">
        <h1 className="title">Je oefenronde staat nog op het bord.</h1>
        <div className="mt-8">
          <Tally
            total={round.size}
            done={round.reviewedCount}
            label={`${round.reviewedCount} van ${round.size} vragen beoordeeld`}
          />
        </div>
        <p className="mt-3 text-soft">
          {round.reviewedCount} van {round.size} vragen beoordeeld
        </p>
        <Link to="/rounds/$roundId" params={{ roundId: round.id }} className="button button-primary mt-8">
          Verder oefenen
        </Link>
      </div>
    );
  }

  return (
    <div className="page">
      <h1 className="title">Tien minuten hardop oefenen voor je volgende interview.</h1>
      <p className="mt-5 max-w-prose">
        Beantwoord een vraag alsof er iemand tegenover je zit. Vergelijk je antwoord met de uitleg en beoordeel jezelf.
        Wat lastig was, komt later terug.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/practice" className="button button-primary">
          Kies je vragen
        </Link>
        <Link to="/system-design/basis" className="button">
          Teken het basisdiagram
        </Link>
      </div>
    </div>
  );
}
