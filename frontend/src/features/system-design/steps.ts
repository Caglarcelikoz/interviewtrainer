import type { Diagram } from "~/shared/api";
import lesson from "./base-diagram.json";

export type Step = { title: string; explanation: string; diagram: Diagram };

export const STEPS: Step[] = lesson.steps;

/** The blocks that were not there in the previous step. The first step has nothing to compare with. */
export function newNodes(step: number) {
  const previous = STEPS[step - 2];
  if (!previous) return [];
  const known = new Set(previous.diagram.nodes.map((node) => node.id));
  return STEPS[step - 1]!.diagram.nodes.filter((node) => !known.has(node.id));
}
