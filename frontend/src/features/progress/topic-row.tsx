import { Link } from "@tanstack/react-router";
import type { CSSProperties } from "react";
import type { TopicProgress } from "~/shared/api";
import { Tally } from "~/shared/tally";
import { describeTopic, describeWork } from "./describe";

/** One stroke per question: red is weak, dark is mastered and faint is not practised yet. */
export function TopicRow({ topic }: { topic: TopicProgress }) {
  const work = describeWork(topic);
  return (
    <li className="grid gap-x-8 gap-y-2 border-b border-line py-4 sm:grid-cols-[minmax(0,1fr)_auto]">
      <div>
        <h3 className="font-semibold">
          <Link to="/questions" search={{ q: "", page: 1, topicId: topic.topicId }} className="link">
            {topic.name}
          </Link>
        </h3>
        <p className="text-soft">{describeTopic(topic)}</p>
        {work && <p>{work}</p>}
      </div>
      <div className="flex items-center gap-6 sm:justify-end">
        <Tally
          total={topic.active}
          done={topic.practiced}
          weak={topic.weak}
          label={`${topic.practiced - topic.weak} beheerst, ${topic.weak} lastig, ${topic.active - topic.practiced} niet geoefend`}
        />
        <Link
          to="/practice"
          search={{ mode: "MIXED", size: 5, topics: [topic.topicId] }}
          aria-label={`Oefen ${topic.name}`}
          className="link"
        >
          Oefen
        </Link>
      </div>
    </li>
  );
}

export function TallyLegend() {
  return (
    <ul className="legend">
      <li style={{ "--mark": "var(--color-marker-red)" } as CSSProperties}>Lastig</li>
      <li style={{ "--mark": "var(--color-ink)" } as CSSProperties}>Beheerst</li>
      <li style={{ "--mark": "var(--color-faint)" } as CSSProperties}>Nog niet geoefend</li>
    </ul>
  );
}
