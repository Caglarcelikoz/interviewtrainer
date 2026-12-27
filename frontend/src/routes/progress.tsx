import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { RATINGS } from "~/features/practice/ratings";
import { countQuestions } from "~/features/progress/describe";
import { summaryQuery, topicProgressQuery } from "~/features/progress/queries";
import { RecentRounds } from "~/features/progress/recent-rounds";
import { TallyLegend, TopicRow } from "~/features/progress/topic-row";
import type { Rating, TopicProgress } from "~/shared/api";
import { formatDay } from "~/shared/format";

const PLANNED_DAYS = 7;

export const Route = createFileRoute("/progress")({
  loader: ({ context: { queryClient } }) =>
    Promise.all([queryClient.fetchQuery(summaryQuery), queryClient.fetchQuery(topicProgressQuery)]),
  component: ProgressPage,
});

function ProgressPage() {
  const { data: summary } = useSuspenseQuery(summaryQuery);
  const { data: topics } = useSuspenseQuery(topicProgressQuery);
  const later = summary.planned.slice(PLANNED_DAYS).reduce((sum, { count }) => sum + count, 0);

  return (
    <div className="page">
      <h1 className="title">
        {summary.practiced} van {countQuestions(summary.active)} geoefend.
      </h1>
      <p className="mt-4 max-w-prose text-soft">
        Je laatste oordeel per vraag telt. Beheerst betekent dat je laatst Goed of Makkelijk koos.
      </p>

      {summary.practiced > 0 && (
        <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-4">
          {RATINGS.map(({ value, label, color }) => (
            <div key={value}>
              <dt className="font-semibold" style={{ color }}>
                {label}
              </dt>
              <dd className="text-3xl font-semibold">{totalOf(topics, value)}</dd>
            </div>
          ))}
        </dl>
      )}

      <section className="mt-12">
        <h2 className="text-xl font-semibold">Per onderwerp</h2>
        <p className="mt-1 text-soft">Elke streep is een vraag.</p>
        <TallyLegend />
        <ul className="mt-4 border-t border-line">
          {topics.map((topic) => (
            <TopicRow key={topic.topicId} topic={topic} />
          ))}
        </ul>
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-semibold">Wat komt terug</h2>
        {summary.dueNow > 0 && (
          <p className="mt-3">
            <Link to="/practice" search={{ mode: "DUE", size: 5, topics: [] }} className="link">
              Nu aan de beurt: {countQuestions(summary.dueNow)}
            </Link>
          </p>
        )}
        {summary.planned.length > 0 && (
          <ul className="mt-3 border-t border-line">
            {summary.planned.slice(0, PLANNED_DAYS).map(({ day, count }) => (
              <li key={day} className="flex justify-between gap-6 border-b border-line py-2">
                <span>{formatDay(day)}</span>
                <span>{countQuestions(count)}</span>
              </li>
            ))}
          </ul>
        )}
        {later > 0 && <p className="mt-3 text-soft">Daarna nog {countQuestions(later)}.</p>}
        {summary.dueNow === 0 && summary.planned.length === 0 && (
          <p className="mt-3">Er staat nog niets gepland. Dat begint na je eerste beoordeling.</p>
        )}
      </section>

      {summary.recentRounds.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-semibold">Laatste rondes</h2>
          <RecentRounds rounds={summary.recentRounds} />
        </section>
      )}
    </div>
  );
}

const totalOf = (topics: TopicProgress[], rating: Rating) =>
  topics.reduce((sum, { counts }) => sum + counts[rating], 0);
