import type { components } from "./api-types.gen";

type Schemas = components["schemas"];

export type AnswerBlock = Schemas["AnswerBlock"];
export type Diagram = Schemas["Diagram"];
export type DirectReview = Schemas["DirectReviewView"];
export type Explanation = Schemas["ExplanationView"];
export type Item = Schemas["ItemView"];
export type PastReview = Schemas["PastReview"];
export type ProgressSummary = Schemas["ProgressSummaryView"];
export type Preview = Schemas["PreviewView"];
export type Problem = Schemas["Problem"];
export type Question = Schemas["QuestionView"];
export type QuestionFlags = Schemas["QuestionFlags"];
export type QuestionPage = Schemas["QuestionPage"];
export type QuestionProgress = Schemas["QuestionProgress"];
export type QuestionRow = Schemas["QuestionRow"];
export type QuestionWrite = Schemas["QuestionWrite"];
export type Rating = Schemas["Rating"];
export type RecentRound = Schemas["RecentRound"];
export type Round = Schemas["RoundView"];
export type RoundRequest = Schemas["RoundRequest"];
export type RoundResult = Schemas["RoundResultView"];
export type TopicProgress = Schemas["TopicProgressView"];
export type Topic = Schemas["TopicView"];

/** Expected refusals travel as data. Unexpected failures are thrown. */
export type Result<T> = { ok: true; data: T } | { ok: false; problem: Problem };
