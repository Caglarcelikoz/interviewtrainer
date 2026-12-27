import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { SearchField } from "./search-field";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const type = (value: string) => fireEvent.change(screen.getByRole("searchbox"), { target: { value } });
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

test("searches once, after the typing stops", () => {
  const onSearch = vi.fn();
  render(<SearchField value="" onSearch={onSearch} onSubmit={() => {}} />);
  type("re");
  wait(100);
  type("react ");
  wait(300);
  expect(onSearch).toHaveBeenCalledExactlyOnceWith("react");
});

test("does not overwrite what is typed while an earlier search arrives", () => {
  const { rerender } = render(<SearchField value="" onSearch={() => {}} onSubmit={() => {}} />);
  type("re");
  wait(300);
  type("react");
  rerender(<SearchField value="re" onSearch={() => {}} onSubmit={() => {}} />);
  expect(screen.getByRole<HTMLInputElement>("searchbox").value).toBe("react");
});

test("follows the address when the user goes back", () => {
  const { rerender } = render(<SearchField value="react" onSearch={() => {}} onSubmit={() => {}} />);
  rerender(<SearchField value="" onSearch={() => {}} onSubmit={() => {}} />);
  expect(screen.getByRole<HTMLInputElement>("searchbox").value).toBe("");
});
