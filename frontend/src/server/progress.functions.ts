import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { PastReview, ProgressSummary, QuestionProgress, TopicProgress } from "~/shared/api";
import { callBackend, unwrap } from "./backend.server";

export const getProgressSummary = createServerFn({ method: "GET" }).handler(async () =>
  unwrap(await callBackend<ProgressSummary>("GET", "/progress/summary")),
);

export const getTopicProgress = createServerFn({ method: "GET" }).handler(async () =>
  unwrap(await callBackend<TopicProgress[]>("GET", "/progress/topics")),
);

export const getQuestionProgress = createServerFn({ method: "GET" }).handler(async () =>
  unwrap(await callBackend<QuestionProgress[]>("GET", "/progress/questions")),
);

export const getReviews = createServerFn({ method: "GET" })
  .validator(z.object({ questionId: z.uuid() }))
  .handler(async ({ data }) =>
    unwrap(await callBackend<PastReview[]>("GET", `/progress/questions/${data.questionId}/reviews`)),
  );
