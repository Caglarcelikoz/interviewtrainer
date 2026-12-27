import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { Item, Preview, Result, Round, RoundResult, Topic } from "~/shared/api";
import { callBackend } from "./backend.server";

// These schemas only guard the shape of the request. Spring Boot decides what is allowed.
const roundId = z.object({ roundId: z.uuid() });
const itemId = roundId.extend({ itemId: z.uuid() });
const review = itemId.extend({
  rating: z.enum(["AGAIN", "HARD", "GOOD", "EASY"]),
  note: z.string().max(2000),
});
const roundRequest = z.object({
  mode: z.enum(["MIXED", "DUE", "WEAK", "RANDOM", "RETRY"]),
  size: z.number().int(),
  topicIds: z.array(z.uuid()).optional(),
  tags: z.array(z.string().max(50)).optional(),
  sourceRoundId: z.uuid().optional(),
});

/** For reads that cannot be refused. */
function unwrap<T>(result: Result<T>): T {
  if (!result.ok) throw new Error("BACKEND_FAILED");
  return result.data;
}

export const getTopics = createServerFn({ method: "GET" }).handler(async () =>
  unwrap(await callBackend<Topic[]>("GET", "/topics")),
);

export const getActiveRound = createServerFn({ method: "GET" }).handler(async () =>
  unwrap(await callBackend<Round | null>("GET", "/rounds/active")),
);

export const previewRound = createServerFn({ method: "POST" })
  .validator(roundRequest)
  .handler(async ({ data }) => unwrap(await callBackend<Preview>("POST", "/rounds/preview", data)));

export const startRound = createServerFn({ method: "POST" })
  .validator(roundRequest)
  .handler(({ data }) => callBackend<Round>("POST", "/rounds", data));

export const getRound = createServerFn({ method: "GET" })
  .validator(roundId)
  .handler(({ data }) => callBackend<Round>("GET", `/rounds/${data.roundId}`));

export const revealItem = createServerFn({ method: "POST" })
  .validator(itemId)
  .handler(({ data }) => callBackend<Item>("PUT", `/rounds/${data.roundId}/items/${data.itemId}/reveal`));

/** Saves the review and returns the round with its next question, so the browser needs one request. */
export const reviewItem = createServerFn({ method: "POST" })
  .validator(review)
  .handler(async ({ data }): Promise<Result<Round>> => {
    const { roundId, itemId, rating, note } = data;
    const saved = await callBackend("PUT", `/rounds/${roundId}/items/${itemId}/review`, { rating, note });
    return saved.ok ? callBackend<Round>("GET", `/rounds/${roundId}`) : saved;
  });

export const abandonRound = createServerFn({ method: "POST" })
  .validator(roundId)
  .handler(({ data }) => callBackend<Round>("POST", `/rounds/${data.roundId}/abandon`));

export const getRoundResult = createServerFn({ method: "GET" })
  .validator(roundId)
  .handler(({ data }) => callBackend<RoundResult>("GET", `/rounds/${data.roundId}/result`));
