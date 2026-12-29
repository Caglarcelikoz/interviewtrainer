import { noop, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { questionQuery } from "./queries";

const DELAY = 100;

/** Fetches the answer once the pointer or the focus rests on a question. Just passing by costs no request. */
export function usePrepareAnswer(questionId: string) {
  const queryClient = useQueryClient();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const cancel = () => clearTimeout(timer.current);
  const start = () => {
    cancel();
    timer.current = setTimeout(() => void queryClient.query(questionQuery(questionId)).catch(noop), DELAY);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  return { onPointerEnter: start, onPointerLeave: cancel, onFocus: start, onBlur: cancel };
}
