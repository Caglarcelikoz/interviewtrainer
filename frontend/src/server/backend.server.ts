import type { Problem, Result } from "~/shared/api";

const BASE_URL = `${process.env.BACKEND_URL ?? "http://localhost:8080"}/api/v1`;
const TIMEOUT_MS = 10_000;

/** The only place that talks to Spring Boot. Passes answers through and adds no rules of its own. */
export async function callBackend<T>(method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<Result<T>> {
  let response: Response;
  try {
    response = await fetch(BASE_URL + path, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new Error("BACKEND_UNAVAILABLE");
  }

  if (response.ok) {
    return { ok: true, data: (response.status === 204 ? null : await response.json()) as T };
  }
  if (response.status < 500) {
    return { ok: false, problem: (await response.json()) as Problem };
  }
  throw new Error("BACKEND_FAILED");
}

/** For reads that are only refused when something is wrong with our own request. */
export function unwrap<T>(result: Result<T>): T {
  if (!result.ok) throw new Error("BACKEND_FAILED");
  return result.data;
}
