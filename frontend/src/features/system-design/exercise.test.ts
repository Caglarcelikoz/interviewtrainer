import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import type { Diagram } from "~/shared/api";
import { describe as describeFrame, framesOf } from "~/shared/diagram/frames";
import { exerciseReducer, isSolved, optionsOf, scoreOf, shuffledOrder, startExercise } from "./exercise";
import { BASE_EXERCISES, randomOtherExercise } from "./steps";

const [BEST, PARTLY, WRONG] = [0, 1, 2];
const start = () => startExercise([[2, 0, 1], [0, 1, 2]]);
const choose = (decision: number, option: number) => ({ type: "choose", decision, option }) as const;

test("only a first choice that is right gives a point", () => {
  let state = start();
  for (const option of [PARTLY, WRONG, BEST, BEST]) state = exerciseReducer(state, choose(0, option));
  expect(state.attempts[0]).toEqual([PARTLY, WRONG, BEST]);
  state = exerciseReducer(state, { type: "next" });
  state = exerciseReducer(state, choose(1, BEST));
  expect(scoreOf(state)).toBe(1);
});

test("cannot go on without the right choice", () => {
  const state = exerciseReducer(start(), choose(0, WRONG));
  expect(exerciseReducer(state, { type: "next" })).toBe(state);
  expect(isSolved(state.attempts[0]!)).toBe(false);
});

test("a late click on the previous decision changes nothing", () => {
  let state = exerciseReducer(start(), choose(0, BEST));
  state = exerciseReducer(state, { type: "next" });
  expect(exerciseReducer(state, choose(0, WRONG))).toBe(state);
});

test("starting again clears every choice", () => {
  const state = exerciseReducer(start(), choose(0, BEST));
  expect(exerciseReducer(state, { type: "restart", orders: [[0, 1, 2], [2, 1, 0]] })).toEqual({
    current: 0,
    orders: [[0, 1, 2], [2, 1, 0]],
    attempts: [[], []],
  });
});

test("the best option can end up in every place", () => {
  const places = new Set([0, 0.4, 0.8].map((value) => shuffledOrder(3, () => value).indexOf(BEST)));
  expect(places.size).toBeGreaterThan(1);
  expect(shuffledOrder(3).toSorted()).toEqual([0, 1, 2]);
});

const cases = readFileSync("../seed/sample/questions.jsonl", "utf8")
  .split("\n")
  .filter(Boolean)
  .map((line) => JSON.parse(line) as { diagram?: Diagram })
  .flatMap(({ diagram }) => (diagram ? [framesOf(diagram)] : []));

test("there are 67 decisions with 201 different options", () => {
  const options = [...BASE_EXERCISES.map(({ frames }) => frames), ...cases].flatMap((frames) =>
    frames.slice(1).map((frame) => optionsOf(frame.decision!, frame.explanation)),
  );
  expect(options).toHaveLength(67);
  expect(options.flat()).toHaveLength(201);
  for (const choices of options) {
    expect(choices.map(({ verdict }) => verdict)).toEqual(["best", "partly", "wrong"]);
    expect(new Set(choices.map(({ label }) => label)).size).toBe(3);
  }
});

test("every case ends with its full diagram", () => {
  expect(cases).toHaveLength(12);
  for (const frames of cases) {
    const last = frames.at(-1)!;
    expect(last.visibleIds.toSorted()).toEqual(last.diagram.nodes.map(({ id }) => id).toSorted());
    expect(describeFrame(frames[0]!).length).toBeLessThan(describeFrame(last).length);
  }
});

test("another situation is never the one you just did", () => {
  for (const { key } of BASE_EXERCISES) {
    const offered = [0, 0.5, 0.999].map((value) => randomOtherExercise(key, () => value).key);
    expect(offered).not.toContain(key);
  }
});
