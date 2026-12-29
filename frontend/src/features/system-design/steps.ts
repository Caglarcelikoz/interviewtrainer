import { type Decision, type Frame, framesOf } from "~/shared/diagram/frames";
import lesson from "./base-diagram.json";
import situations from "./base-situations.json";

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

export type BaseExercise = { key: string; name: string; frames: Frame[] };

/** The same start with other requirements, so other parts are the best choice. The first one has an explanation page. */
export const BASE_EXERCISES: BaseExercise[] = [
  { key: "basis", name: "Ticketverkoop", frames: BASE_FRAMES },
  ...situations.map(({ key, name, diagram }) => ({
    key,
    name,
    // The exercise asks the prompt of the decision, so these steps have no question of their own.
    frames: framesOf({ ...diagram, steps: diagram.steps.map((step) => ({ ...step, question: "" })) }),
  })),
];

export function randomOtherExercise(key: string, random = Math.random): BaseExercise {
  const others = BASE_EXERCISES.filter((exercise) => exercise.key !== key);
  return others[Math.floor(random() * others.length)]!;
}
