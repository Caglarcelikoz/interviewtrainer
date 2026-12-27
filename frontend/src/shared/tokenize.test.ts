import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { tokenize } from "./tokenize";

const kinds = (code: string) =>
  tokenize(code)
    .filter(({ kind }) => kind !== "plain")
    .map(({ kind, text }) => `${kind}: ${text}`);

test("colours Java, TypeScript and SQL", () => {
  expect(kinds('@Service class A { int n = 5; } // "klaar"')).toEqual([
    "keyword: @Service",
    "keyword: class",
    "keyword: int",
    "number: 5",
    'comment: // "klaar"',
  ]);
  expect(kinds("const url = 'https://a.be'; i--;")).toEqual(["keyword: const", "string: 'https://a.be'"]);
  expect(kinds("SELECT id -- alleen de sleutel\nFROM topic")).toEqual([
    "keyword: SELECT",
    "comment: -- alleen de sleutel",
    "keyword: FROM",
  ]);
});

test("an open quote or a number inside a name does not colour the rest", () => {
  expect(kinds("foto's van item1")).toEqual([]);
});

test("never changes the code of a sample question", () => {
  const lines = readFileSync("../seed/sample/questions.jsonl", "utf8").trim().split("\n");
  const examples = lines
    .flatMap((line) => JSON.parse(line).blocks as { kind: string; text: string }[])
    .filter(({ kind }) => kind === "code");
  expect(examples.length).toBeGreaterThan(5);
  for (const { text } of examples) {
    expect(tokenize(text).map((token) => token.text).join("")).toBe(text);
  }
});
