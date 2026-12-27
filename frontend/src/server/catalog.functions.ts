import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { Question, QuestionPage, Topic } from "~/shared/api";
import { callBackend, unwrap } from "./backend.server";

export const getTopics = createServerFn({ method: "GET" }).handler(async () =>
  unwrap(await callBackend<Topic[]>("GET", "/topics")),
);

export const searchQuestions = createServerFn({ method: "GET" })
  .validator(
    z.object({
      q: z.string().max(100),
      topicId: z.uuid().optional(),
      tag: z.string().max(50).optional(),
      page: z.number().int().min(0),
    }),
  )
  .handler(async ({ data }) => {
    const params = new URLSearchParams({ q: data.q, page: String(data.page) });
    if (data.topicId) params.set("topicId", data.topicId);
    if (data.tag) params.set("tag", data.tag);
    return unwrap(await callBackend<QuestionPage>("GET", `/questions?${params}`));
  });

export const getQuestion = createServerFn({ method: "GET" })
  .validator(z.object({ questionId: z.string() }))
  .handler(({ data }) => callBackend<Question>("GET", `/questions/${encodeURIComponent(data.questionId)}`));
