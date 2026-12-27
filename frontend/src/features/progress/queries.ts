import { queryOptions } from "@tanstack/react-query";
import { getProgressSummary, getQuestionProgress, getReviews, getTopicProgress } from "~/server/progress.functions";

/** Every review makes all of these out of date. */
export const PROGRESS_KEY = ["progress"];

/** Always asked again, because questions become due while time passes. */
export const summaryQuery = queryOptions({
  queryKey: [...PROGRESS_KEY, "summary"],
  queryFn: () => getProgressSummary(),
  staleTime: 0,
});

export const topicProgressQuery = queryOptions({
  queryKey: [...PROGRESS_KEY, "topics"],
  queryFn: () => getTopicProgress(),
  staleTime: 0,
});

export const questionProgressQuery = queryOptions({
  queryKey: [...PROGRESS_KEY, "questions"],
  queryFn: () => getQuestionProgress(),
});

export const reviewsQuery = (questionId: string) =>
  queryOptions({
    queryKey: [...PROGRESS_KEY, "reviews", questionId],
    queryFn: () => getReviews({ data: { questionId } }),
  });
