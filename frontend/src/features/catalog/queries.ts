import { queryOptions } from "@tanstack/react-query";
import { getQuestion, getTopics, searchQuestions } from "~/server/catalog.functions";
import { orNotFound } from "~/shared/or-not-found";

export const topicsQuery = queryOptions({ queryKey: ["topics"], queryFn: () => getTopics() });

/** Without `show` the list has all active questions. */
export type QuestionListSearch = {
  q: string;
  topicId?: string;
  tag?: string;
  show?: "favorites" | "archived";
  page: number;
};

/** Pages count from 1 in the address and from 0 in the API. */
export const questionsQuery = ({ q, topicId, tag, show, page }: QuestionListSearch) =>
  queryOptions({
    queryKey: ["questions", { q, topicId, tag, show, page }],
    queryFn: () => searchQuestions({ data: { q, topicId, tag, show, page: page - 1 } }),
  });

/** An answer rarely changes, and saving one in the app refreshes it at once. */
export const questionQuery = (questionId: string) =>
  queryOptions({
    queryKey: ["questions", questionId],
    queryFn: async () => orNotFound(await getQuestion({ data: { questionId } })),
    staleTime: 5 * 60_000,
  });
