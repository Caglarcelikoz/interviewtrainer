import { afterEach, expect, test, vi } from "vitest";
import { callBackend } from "./backend.server";

afterEach(() => vi.unstubAllGlobals());

const answer = (response: Response) => vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));

test("passes a refusal on with its code", async () => {
  const problem = { status: 409, title: "Conflict", code: "ROUND_ACTIVE", activeRoundId: "r1" };
  answer(Response.json(problem, { status: 409 }));
  expect(await callBackend("POST", "/rounds", {})).toEqual({ ok: false, problem });
});

test("gives null when there is no content", async () => {
  answer(new Response(null, { status: 204 }));
  expect(await callBackend("GET", "/rounds/active")).toEqual({ ok: true, data: null });
});

test("does not leak details of a server failure", async () => {
  answer(new Response("SQL password secret", { status: 500 }));
  await expect(callBackend("GET", "/topics")).rejects.toThrow(/^BACKEND_FAILED$/);
});

test("says so when the backend is not running", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
  await expect(callBackend("GET", "/topics")).rejects.toThrow("BACKEND_UNAVAILABLE");
});
