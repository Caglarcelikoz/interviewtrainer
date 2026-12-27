import type { Decision, Frame } from "~/shared/diagram/frames";
import lesson from "./base-diagram.json";

type LessonStep = {
  title: string;
  explanation: string;
  decision: Decision | null;
  diagram: Pick<Frame["diagram"], "nodes" | "edges">;
};

const steps: LessonStep[] = lesson.steps;

/** In the base diagram blocks change place between steps, so every step has its own complete drawing. */
export const BASE_FRAMES: Frame[] = steps.map(({ title, explanation, decision, diagram }, index) => {
  const known = new Set(steps[index - 1]?.diagram.nodes.map((node) => node.id));
  return {
    title,
    question: null,
    explanation,
    decision,
    diagram: { ...diagram, steps: null },
    visibleIds: diagram.nodes.map((node) => node.id),
    added: index === 0 ? [] : diagram.nodes.filter((node) => !known.has(node.id)),
  };
});
