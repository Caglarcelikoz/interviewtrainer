import type { TopicProgress } from "~/shared/api";
import { formatPercent } from "~/shared/format";

export const countQuestions = (count: number) => (count === 1 ? "1 vraag" : `${count} vragen`);

/** Mastery never appears without coverage: one good answer out of twenty is not a topic you master. */
export function describeTopic({ active, practiced, masteryPercent }: TopicProgress): string {
  if (masteryPercent === null) return `Nog geen van de ${countQuestions(active)} geoefend`;
  return `${practiced} van ${active} geoefend, daarvan ${formatPercent(masteryPercent)} beheerst`;
}

/** What asks for work, or nothing. */
export function describeWork({ weak, dueNow }: TopicProgress): string {
  return [weak > 0 && `${weak} lastig`, dueNow > 0 && `${dueNow} aan de beurt`].filter(Boolean).join(", ");
}
