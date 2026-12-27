import { expect, test } from "vitest";
import { findWords } from "./use-search-highlight";

test("finds every word in any case, also inside nested text", () => {
  const root = document.createElement("div");
  root.innerHTML = "<p>Een Index op <b>index_a</b></p><p>niets</p>";
  expect(findWords(root, ["index", "op"]).map(String)).toEqual(["Index", "op", "index"]);
});
