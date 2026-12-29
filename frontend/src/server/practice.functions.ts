import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { DirectReview, Item, Preview, Result, Round, RoundResult } from "~/shared/api";
import { callBackend, unwrap } from "./backend.server";

// These schemas only guard the shape of the request. Spring Boot decides what is allowed.
const roundId = z.object({ roundId: z.uuid() });
const itemId = roundId.extend({ itemId: z.uuid() });
const rating = z.enum(["AGAIN", "HARD", "GOOD", "EASY"]);
const review = itemId.extend({
  rating,
  note: z.string().max(2000),
});
const roundRequest = z.object({
  mode: z.enum(["MIXED", "DUE", "WEAK", "RANDOM", "RETRY"]),
  size: z.number().int(),
  topicIds: z.array(z.uuid()).optional(),
  tags: z.array(z.string().max(50)).optional(),
  favoriteOnly: z.boolean().optional(),
  sourceRoundId: z.uuid().optional(),
});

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

/** Rates a question without a round. */
export const rateQuestion = createServerFn({ method: "POST" })
  .validator(z.object({ questionId: z.uuid(), rating }))
  .handler(({ data }) =>
    callBackend<DirectReview>("POST", `/questions/${data.questionId}/reviews`, { rating: data.rating }),
  );

export const abandonRound = createServerFn({ method: "POST" })
  .validator(roundId)
  .handler(({ data }) => callBackend<Round>("POST", `/rounds/${data.roundId}/abandon`));

export const getRoundResult = createServerFn({ method: "GET" })
  .validator(roundId)
  .handler(({ data }) => callBackend<RoundResult>("GET", `/rounds/${data.roundId}/result`));
