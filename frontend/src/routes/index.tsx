import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { activeRoundQuery } from "~/features/practice/queries";
import { countQuestions } from "~/features/progress/describe";
import { summaryQuery } from "~/features/progress/queries";
import { RecentRounds } from "~/features/progress/recent-rounds";
import { TallyLegend, TopicRow } from "~/features/progress/topic-row";
import type { ProgressSummary, Round } from "~/shared/api";
import { Tally } from "~/shared/tally";

export const Route = createFileRoute("/")({
  loader: ({ context: { queryClient } }) =>
    Promise.all([queryClient.fetchQuery(activeRoundQuery), queryClient.fetchQuery(summaryQuery)]),
  component: HomePage,
});

function HomePage() {
  const { data: round } = useSuspenseQuery(activeRoundQuery);
  const { data: summary } = useSuspenseQuery(summaryQuery);
  const hasPractised = summary.practiced > 0 || summary.recentRounds.length > 0;

  return (
    <div className="page">
      {round ? <OpenRound round={round} /> : hasPractised ? <NextRound summary={summary} /> : <Welcome />}

      {summary.attention.length > 0 && (
        <section className="mt-14">
          <h2 className="text-xl font-semibold">Vraagt je aandacht</h2>
          <TallyLegend />
          <ul className="mt-3 border-t border-line">
            {summary.attention.map((topic) => (
              <TopicRow key={topic.topicId} topic={topic} />
            ))}
          </ul>
        </section>
      )}

      {summary.recentRounds.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-semibold">Laatste rondes</h2>
          <RecentRounds rounds={summary.recentRounds} />
        </section>
      )}
    </div>
  );
}

function OpenRound({ round }: { round: Round }) {
  return (
    <>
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
    </>
  );
}

function NextRound({ summary: { dueNow, practiced, active } }: { summary: ProgressSummary }) {
  return (
    <>
      <h1 className="title">
        {dueNow === 0
          ? "Niets te herhalen. Tijd voor iets nieuws."
          : `${countQuestions(dueNow)} ${dueNow === 1 ? "is" : "zijn"} aan de beurt.`}
      </h1>
      <p className="mt-5">
        Je oefende al {practiced} van de {countQuestions(active)}.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          to="/practice"
          search={{ mode: dueNow > 0 ? "DUE" : "MIXED", size: 5, topics: [] }}
          className="button button-primary"
        >
          {dueNow > 0 ? "Herhaal nu" : "Kies je vragen"}
        </Link>
        <Link to="/progress" className="button">
          Bekijk je voortgang
        </Link>
      </div>
    </>
  );
}

function Welcome() {
  return (
    <>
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
    </>
  );
}
