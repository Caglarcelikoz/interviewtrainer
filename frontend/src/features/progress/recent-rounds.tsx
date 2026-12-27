import { Link } from "@tanstack/react-router";
import { RATINGS } from "~/features/practice/ratings";
import type { RecentRound } from "~/shared/api";
import { formatMoment } from "~/shared/format";
import { countQuestions } from "./describe";

export function RecentRounds({ rounds }: { rounds: RecentRound[] }) {
  return (
    <ul className="mt-3 border-t border-line">
      {rounds.map(({ id, endedAt, size, counts }) => (
        <li key={id} className="flex flex-wrap justify-between gap-x-8 gap-y-1 border-b border-line py-3">
          <Link to="/rounds/$roundId/result" params={{ roundId: id }} className="link">
            {formatMoment(endedAt)}
          </Link>
          <span className="flex flex-wrap gap-x-4">
            <span className="text-soft">{countQuestions(size)}</span>
            {RATINGS.filter(({ value }) => counts[value] > 0).map(({ value, label, color }) => (
              <span key={value} style={{ color }}>
                {counts[value]} {label.toLowerCase()}
              </span>
            ))}
          </span>
        </li>
      ))}
    </ul>
  );
}
