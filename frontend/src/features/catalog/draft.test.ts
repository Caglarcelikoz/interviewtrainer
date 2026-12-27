import { expect, test } from "vitest";
import { type Draft, draftReducer, emptyDraft, finishedBlocks, isChanged, NEW_TOPIC, toWrite } from "./draft";

const start = emptyDraft("java");
const withThree = [1, 2].reduce<Draft>((draft) => draftReducer(draft, { type: "addBlock", kind: "bullet" }), start);
const keys = (draft: Draft) => draft.blocks.map(({ key }) => key);

test("moving a block keeps its identity and stops at the ends", () => {
  expect(keys(draftReducer(withThree, { type: "moveBlock", key: 2, by: -1 }))).toEqual([0, 2, 1]);
  expect(draftReducer(withThree, { type: "moveBlock", key: 0, by: -1 })).toBe(withThree);
  expect(draftReducer(withThree, { type: "moveBlock", key: 2, by: 1 })).toBe(withThree);
});

test("a new block never reuses the key of a removed one", () => {
  const removed = draftReducer(withThree, { type: "removeBlock", key: 2 });
  expect(keys(draftReducer(removed, { type: "addBlock", kind: "code" }))).toEqual([0, 1, 3]);
});

test("only a term sends its label", () => {
  const term = draftReducer(start, { type: "changeBlock", key: 0, change: { kind: "term", label: " Pod ", text: "x" } });
  expect(toWrite(term).blocks).toEqual([{ kind: "term", label: "Pod", text: "x" }]);
  const text = draftReducer(term, { type: "changeBlock", key: 0, change: { kind: "text" } });
  expect(toWrite(text).blocks).toEqual([{ kind: "text", text: "x" }]);
});

test("sends either an existing topic or a new name", () => {
  expect(toWrite(start)).toMatchObject({ topicId: "java" });
  const created = toWrite({ ...start, topicId: NEW_TOPIC, newTopicName: " Kafka " });
  expect(created.newTopicName).toBe("Kafka");
  expect(created.topicId).toBeUndefined();
});

test("the preview leaves out unfinished blocks", () => {
  const draft = draftReducer(withThree, { type: "changeBlock", key: 1, change: { text: "klaar" } });
  expect(finishedBlocks(draft)).toEqual([{ kind: "bullet", text: "klaar" }]);
});

test("undoing a change by hand counts as unchanged", () => {
  const changed = draftReducer(start, { type: "change", field: "prompt", value: "Wat?" });
  expect(isChanged(changed, start)).toBe(true);
  expect(isChanged(draftReducer(changed, { type: "change", field: "prompt", value: "" }), start)).toBe(false);
});
