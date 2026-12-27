import type { KeyboardEvent } from "react";
import { SEARCH_FIELD_ID } from "./search-field";

/** Up and down move from the search field through the questions. Enter and space already open a button. */
export function moveBetweenRows(event: KeyboardEvent<HTMLElement>) {
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
  const search = document.getElementById(SEARCH_FIELD_ID);
  const stops = [search, ...event.currentTarget.querySelectorAll<HTMLElement>(".question-row")];
  const current = stops.indexOf(event.target as HTMLElement);
  if (current === -1) return;
  event.preventDefault();
  stops[current + (event.key === "ArrowDown" ? 1 : -1)]?.focus();
}
