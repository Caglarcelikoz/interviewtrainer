import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { Question, QuestionPage, Topic } from "~/shared/api";
import { callBackend, unwrap } from "./backend.server";

// These schemas only guard the shape of the request. Spring Boot decides what is allowed.
const questionWrite = z.object({
  topicId: z.uuid().optional(),
  newTopicName: z.string().optional(),
  prompt: z.string(),
  hint: z.string().optional(),
  blocks: z.array(
    z.object({
      kind: z.enum(["term", "difference", "heading", "text", "bullet", "code", "note", "flow"]),
      text: z.string(),
      label: z.string().optional(),
      language: z.string().optional(),
    }),
  ),
  sourceUrl: z.string().optional(),
  tags: z.array(z.string()).optional(),
});

export const getTopics = createServerFn({ method: "GET" }).handler(async () =>
  unwrap(await callBackend<Topic[]>("GET", "/topics")),
);

export const searchQuestions = createServerFn({ method: "GET" })
  .validator(
    z.object({
      q: z.string().max(100),
      topicId: z.uuid().optional(),
      tag: z.string().max(50).optional(),
      show: z.enum(["favorites", "archived"]).optional(),
      page: z.number().int().min(0),
    }),
  )
  .handler(async ({ data }) => {
    const params = new URLSearchParams({ q: data.q, page: String(data.page) });
    if (data.topicId) params.set("topicId", data.topicId);
    if (data.tag) params.set("tag", data.tag);
    if (data.show === "favorites") params.set("favorite", "true");
    if (data.show === "archived") params.set("archived", "true");
    return unwrap(await callBackend<QuestionPage>("GET", `/questions?${params}`));
  });

export const getQuestion = createServerFn({ method: "GET" })
  .validator(z.object({ questionId: z.string() }))
  .handler(({ data }) => callBackend<Question>("GET", `/questions/${encodeURIComponent(data.questionId)}`));

export const createQuestion = createServerFn({ method: "POST" })
  .validator(questionWrite)
  .handler(({ data }) => callBackend<Question>("POST", "/questions", data));

export const editQuestion = createServerFn({ method: "POST" })
  .validator(z.object({ questionId: z.uuid(), version: z.number().int(), question: questionWrite }))
  .handler(({ data: { questionId, version, question } }) =>
    callBackend<Question>("PUT", `/questions/${questionId}`, { version, question }),
  );

export const setQuestionFlags = createServerFn({ method: "POST" })
  .validator(
    z.object({
      questionId: z.uuid(),
      flags: z.object({ favorite: z.boolean().optional(), archived: z.boolean().optional() }),
    }),
  )
  .handler(({ data: { questionId, flags } }) =>
    callBackend<Question>("PATCH", `/questions/${questionId}/flags`, flags),
  );

export const deleteQuestion = createServerFn({ method: "POST" })
  .validator(z.object({ questionId: z.uuid() }))
  .handler(({ data }) => callBackend<null>("DELETE", `/questions/${data.questionId}`));
