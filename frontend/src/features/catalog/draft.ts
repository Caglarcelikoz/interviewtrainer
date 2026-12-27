import type { AnswerBlock, Question, QuestionWrite } from "~/shared/api";

export const NEW_TOPIC = "new";

export type DraftBlock = { key: number; kind: AnswerBlock["kind"]; label: string; text: string; language?: string };

export type Draft = {
  /** The id of a topic, or NEW_TOPIC. */
  topicId: string;
  newTopicName: string;
  prompt: string;
  hint: string;
  sourceUrl: string;
  tags: string;
  blocks: DraftBlock[];
  /** Blocks need an identity that survives moving, and the content has none. */
  nextKey: number;
};

export type DraftAction =
  | { type: "change"; field: Exclude<keyof Draft, "blocks" | "nextKey">; value: string }
  | { type: "changeBlock"; key: number; change: Partial<Omit<DraftBlock, "key">> }
  | { type: "addBlock"; kind: DraftBlock["kind"] }
  | { type: "removeBlock"; key: number }
  | { type: "moveBlock"; key: number; by: -1 | 1 };

export function emptyDraft(topicId: string): Draft {
  const blocks: DraftBlock[] = [{ key: 0, kind: "text", label: "", text: "" }];
  return { topicId, newTopicName: "", prompt: "", hint: "", sourceUrl: "", tags: "", blocks, nextKey: 1 };
}

export function draftOf(question: Question): Draft {
  return {
    topicId: question.topicId,
    newTopicName: "",
    prompt: question.prompt,
    hint: question.hint,
    sourceUrl: question.sourceUrl ?? "",
    tags: question.tags.join(", "),
    blocks: question.blocks.map((block, key) => ({ ...block, key, label: block.label ?? "" })),
    nextKey: question.blocks.length,
  };
}

export function draftReducer(draft: Draft, action: DraftAction): Draft {
  switch (action.type) {
    case "change":
      return { ...draft, [action.field]: action.value };
    case "changeBlock":
      return {
        ...draft,
        blocks: draft.blocks.map((block) => (block.key === action.key ? { ...block, ...action.change } : block)),
      };
    case "addBlock":
      return {
        ...draft,
        blocks: [...draft.blocks, { key: draft.nextKey, kind: action.kind, label: "", text: "" }],
        nextKey: draft.nextKey + 1,
      };
    case "removeBlock":
      return { ...draft, blocks: draft.blocks.filter(({ key }) => key !== action.key) };
    case "moveBlock": {
      const from = draft.blocks.findIndex(({ key }) => key === action.key);
      const to = from + action.by;
      if (from === -1 || to < 0 || to >= draft.blocks.length) return draft;
      const blocks = [...draft.blocks];
      blocks.splice(to, 0, ...blocks.splice(from, 1));
      return { ...draft, blocks };
    }
  }
}

/** Only a term has a label. A label typed before choosing another kind is left out. */
const toBlock = ({ kind, label, text, language }: DraftBlock): AnswerBlock => ({
  kind,
  text,
  ...(kind === "term" && { label: label.trim() }),
  ...(language && { language }),
});

export function toWrite(draft: Draft): QuestionWrite {
  return {
    ...(draft.topicId === NEW_TOPIC ? { newTopicName: draft.newTopicName.trim() } : { topicId: draft.topicId }),
    prompt: draft.prompt.trim(),
    hint: draft.hint.trim(),
    blocks: draft.blocks.map(toBlock),
    sourceUrl: draft.sourceUrl.trim() || undefined,
    tags: draft.tags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean),
  };
}

/** The preview skips what is still empty. */
export const finishedBlocks = (draft: Draft): AnswerBlock[] =>
  draft.blocks.filter(({ kind, label, text }) => text.trim() && (kind !== "term" || label.trim())).map(toBlock);

export const isChanged = (draft: Draft, original: Draft) =>
  JSON.stringify(toWrite(draft)) !== JSON.stringify(toWrite(original));
