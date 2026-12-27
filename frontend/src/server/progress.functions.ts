import { createServerFn } from "@tanstack/react-start";
import type { ProgressSummary, QuestionProgress, TopicProgress } from "~/shared/api";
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
