import { expect, test } from "vitest";
import type { TopicProgress } from "~/shared/api";
import { describeTopic, describeWork } from "./describe";

const topic: TopicProgress = {
  topicId: "t",
  name: "Java",
  active: 10,
  practiced: 3,
  dueNow: 0,
  weak: 1,
  masteryPercent: 66.7,
  counts: { AGAIN: 1, HARD: 0, GOOD: 2, EASY: 0 },
};

test("mastery is shown together with coverage", () => {
  expect(describeTopic(topic)).toBe("3 van 10 geoefend, daarvan 66,7% beheerst");
});

test("a topic without practice has no percentage", () => {
  expect(describeTopic({ ...topic, practiced: 0, masteryPercent: null })).toBe("Nog geen van de 10 vragen geoefend");
});

test("names only the work that exists", () => {
  expect(describeWork(topic)).toBe("1 lastig");
  expect(describeWork({ ...topic, dueNow: 2 })).toBe("1 lastig, 2 aan de beurt");
  expect(describeWork({ ...topic, weak: 0 })).toBe("");
});
