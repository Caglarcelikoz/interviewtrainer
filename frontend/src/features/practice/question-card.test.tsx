import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import type { Item } from "~/shared/api";
import { QuestionCard } from "./question-card";

afterEach(cleanup);

const hidden: Item = {
  id: "1",
  questionId: "q1",
  position: 1,
  topicName: "React",
  prompt: "Wat doet useEffect?",
  hint: "Buiten React",
  designExercise: false,
  revealedAt: null,
  explanation: null,
};

const revealed: Item = {
  ...hidden,
  revealedAt: "2027-01-01T10:00:00Z",
  explanation: {
    blocks: [{ kind: "text", text: "<img src=x onerror=alert(1)> koppelt met iets buiten React" }],
    diagram: null,
    sourceUrl: null,
  },
};

function show(item: Item, busy = false) {
  const onReveal = vi.fn();
  const onRate = vi.fn();
  const view = render(<QuestionCard item={item} busy={busy} error={null} onReveal={onReveal} onRate={onRate} />);
  return { ...view, onReveal, onRate, user: userEvent.setup() };
}

test("shows the hint only when asked", async () => {
  const { user } = show(hidden);
  expect(screen.queryByText("Buiten React")).toBeNull();
  await user.keyboard("h");
  expect(screen.getByText("Buiten React")).toBeTruthy();
});

test("cannot be rated before the explanation is open", async () => {
  const { user, onRate, onReveal } = show(hidden);
  await user.keyboard("3");
  expect(onRate).not.toHaveBeenCalled();
  expect(screen.queryByRole("button", { name: /Goed/ })).toBeNull();
  await user.keyboard(" ");
  expect(onReveal).toHaveBeenCalledTimes(1);
});

test("space on a focused button does only what that button does", async () => {
  const { user, onReveal } = show(hidden);
  screen.getByRole("button", { name: /Hint/ }).focus();
  await user.keyboard(" ");
  expect(screen.getByText("Buiten React")).toBeTruthy();
  expect(onReveal).not.toHaveBeenCalled();
});

test("keys typed in the note do not rate, and the note goes along with the rating", async () => {
  const { user, onRate } = show(revealed);
  await user.type(screen.getByRole("textbox"), "les 3 h");
  expect(onRate).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: /Twijfel/ }));
  expect(onRate).toHaveBeenCalledExactlyOnceWith("HARD", "les 3 h");
});

test("a key that is held down does not rate again", () => {
  const { onRate } = show(revealed);
  fireEvent.keyDown(document.body, { key: "3" });
  fireEvent.keyDown(document.body, { key: "3", repeat: true });
  expect(onRate).toHaveBeenCalledTimes(1);
});

test("ignores ratings while one is being saved", async () => {
  const { user, onRate } = show(revealed, true);
  await user.keyboard("1");
  await user.click(screen.getByRole("button", { name: /Goed/ }));
  expect(onRate).not.toHaveBeenCalled();
});

test("shows content as text, never as HTML", () => {
  const { container } = show(revealed);
  expect(container.querySelector("img")).toBeNull();
  expect(screen.getByText(/<img src=x/)).toBeTruthy();
});
