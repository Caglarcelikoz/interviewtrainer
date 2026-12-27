import type { Decision } from "~/shared/diagram/frames";

export type Option = { label: string; verdict: "best" | "partly" | "wrong"; feedback: string };

/** The best option comes first. The screen shows them in the shuffled order of the state. */
export function optionsOf(decision: Decision, explanation: string): Option[] {
  return [
    { label: decision.answer, verdict: "best", feedback: explanation },
    ...decision.alternatives.map(({ label, partlyRight, feedback }): Option => ({
      label,
      verdict: partlyRight ? "partly" : "wrong",
      feedback,
    })),
  ];
}

const BEST = 0;

export type ExerciseState = {
  /** The decision on the screen. Equal to the number of decisions when the exercise is done. */
  current: number;
  /** For every decision the order in which its options are shown. */
  orders: number[][];
  /** For every decision the options that were chosen, first one first. */
  attempts: number[][];
};

export type ExerciseAction =
  | { type: "choose"; decision: number; option: number }
  | { type: "next" }
  | { type: "restart"; orders: number[][] };

export const startExercise = (orders: number[][]): ExerciseState => ({
  current: 0,
  orders,
  attempts: orders.map(() => []),
});

export const isSolved = (attempts: number[]) => attempts.includes(BEST);

/** Only the first choice counts. */
export const scoreOf = ({ attempts }: ExerciseState) => attempts.filter(([first]) => first === BEST).length;

export function exerciseReducer(state: ExerciseState, action: ExerciseAction): ExerciseState {
  switch (action.type) {
    case "choose": {
      const chosen = state.attempts[state.current];
      // A second click, or a click that belongs to an earlier decision, changes nothing.
      if (!chosen || action.decision !== state.current || isSolved(chosen) || chosen.includes(action.option)) {
        return state;
      }
      return { ...state, attempts: state.attempts.with(state.current, [...chosen, action.option]) };
    }
    case "next":
      return isSolved(state.attempts[state.current] ?? []) ? { ...state, current: state.current + 1 } : state;
    case "restart":
      return startExercise(action.orders);
  }
}

/** Fisher-Yates, on a new list. */
export function shuffledOrder(length: number, random = Math.random): number[] {
  const order = Array.from({ length }, (_, index) => index);
  for (let last = length - 1; last > 0; last--) {
    const other = Math.floor(random() * (last + 1));
    [order[last], order[other]] = [order[other]!, order[last]!];
  }
  return order;
}
