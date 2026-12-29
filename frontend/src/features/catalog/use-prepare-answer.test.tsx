import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { getQuestion } from "~/server/catalog.functions";
import { usePrepareAnswer } from "./use-prepare-answer";

vi.mock("~/server/catalog.functions", () => ({
  getQuestion: vi.fn(async ({ data }) => ({ ok: true, data: { id: data.questionId } })),
}));

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.useRealTimers();
});

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

function Row({ id }: { id: string }) {
  return (
    <button type="button" {...usePrepareAnswer(id)}>
      {id}
    </button>
  );
}

function showRows() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Row id="first" />
      <Row id="second" />
    </QueryClientProvider>,
  );
  return { first: screen.getByText("first"), second: screen.getByText("second") };
}

test("fetches only the question the pointer rests on", async () => {
  const { first, second } = showRows();
  fireEvent.pointerEnter(first);
  await wait(50);
  fireEvent.pointerLeave(first);
  fireEvent.pointerEnter(second);
  await wait(100);
  expect(getQuestion).toHaveBeenCalledExactlyOnceWith({ data: { questionId: "second" } });
});

test("keeps an answer for five minutes", async () => {
  const { first } = showRows();
  const visit = async () => {
    fireEvent.pointerEnter(first);
    await wait(100);
    fireEvent.pointerLeave(first);
  };
  await visit();
  await wait(4 * 60_000);
  await visit();
  expect(getQuestion).toHaveBeenCalledTimes(1);
  await wait(60_000);
  await visit();
  expect(getQuestion).toHaveBeenCalledTimes(2);
});
