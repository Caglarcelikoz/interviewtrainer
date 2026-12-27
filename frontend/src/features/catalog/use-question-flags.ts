import { type QueryClient, useMutation, useQueryClient } from "@tanstack/react-query";
import { PROGRESS_KEY } from "~/features/progress/queries";
import { setQuestionFlags } from "~/server/catalog.functions";
import type { Question, QuestionFlags } from "~/shared/api";
import { questionQuery, topicsQuery } from "./queries";

/** Shows the saved question at once, and refreshes every list and count it appears in. */
export function storeQuestion(queryClient: QueryClient, question: Question) {
  queryClient.setQueryData(questionQuery(question.id).queryKey, question);
  void queryClient.invalidateQueries({ queryKey: ["questions"] });
  void queryClient.invalidateQueries({ queryKey: topicsQuery.queryKey });
  void queryClient.invalidateQueries({ queryKey: PROGRESS_KEY });
}

export function useQuestionFlags(questionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (flags: QuestionFlags) => {
      const result = await setQuestionFlags({ data: { questionId, flags } });
      if (!result.ok) throw new Error("FLAGS_REFUSED");
      return result.data;
    },
    onSuccess: (question) => storeQuestion(queryClient, question),
  });
}
