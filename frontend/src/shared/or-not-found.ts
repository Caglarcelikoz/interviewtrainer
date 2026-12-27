import { notFound } from "@tanstack/react-router";
import type { Result } from "./api";

/** An unknown or malformed id in the address leads to the "not found" page. */
export function orNotFound<T>(result: Result<T>): T {
  if (result.ok) return result.data;
  if (result.problem.status === 404 || result.problem.status === 400) throw notFound();
  throw new Error(result.problem.code ?? "BACKEND_FAILED");
}
