import type { Dispatch, RefObject } from "react";
import type { Draft, DraftAction, DraftBlock } from "./draft";

const KINDS: { value: DraftBlock["kind"]; label: string }[] = [
  { value: "text", label: "Tekst" },
  { value: "term", label: "Begrip" },
  { value: "difference", label: "Het verschil" },
  { value: "heading", label: "Tussenkop" },
  { value: "bullet", label: "Opsomming" },
  { value: "code", label: "Code" },
  { value: "flow", label: "Stappen" },
  { value: "note", label: "Let op" },
];

const KIND_OPTIONS = KINDS.map(({ value, label }) => (
  <option key={value} value={value}>
    {label}
  </option>
));

type BlockFieldsProps = {
  blocks: DraftBlock[];
  nextKey: Draft["nextKey"];
  dispatch: Dispatch<DraftAction>;
  /** The id of the element that gets the focus after the next render. */
  focusNext: RefObject<string | null>;
};

export function BlockFields({ blocks, nextKey, dispatch, focusNext }: BlockFieldsProps) {
  function move(key: number, by: -1 | 1) {
    focusNext.current = `block-${key}-${by === -1 ? "up" : "down"}`;
    dispatch({ type: "moveBlock", key, by });
  }

  return (
    <fieldset className="mt-8">
      <legend className="font-semibold">Uitleg</legend>
      <ol className="mt-3 space-y-5">
        {blocks.map(({ key, kind, label, text }, index) => {
          const name = `Blok ${index + 1}`;
          return (
            <li key={key} className="border-t border-line pt-4">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <select
                  aria-label={`${name}, soort`}
                  value={kind}
                  onChange={(event) =>
                    dispatch({
                      type: "changeBlock",
                      key,
                      change: { kind: event.target.value as DraftBlock["kind"] },
                    })
                  }
                  className="field field-fit"
                >
                  {KIND_OPTIONS}
                </select>
                <button
                  type="button"
                  id={`block-${key}-up`}
                  className="link"
                  aria-label={`${name} omhoog`}
                  aria-disabled={index === 0}
                  onClick={() => move(key, -1)}
                >
                  Omhoog
                </button>
                <button
                  type="button"
                  id={`block-${key}-down`}
                  className="link"
                  aria-label={`${name} omlaag`}
                  aria-disabled={index === blocks.length - 1}
                  onClick={() => move(key, 1)}
                >
                  Omlaag
                </button>
                {blocks.length > 1 && (
                  <button
                    type="button"
                    className="link"
                    aria-label={`${name} verwijderen`}
                    onClick={() => {
                      focusNext.current = "add-block";
                      dispatch({ type: "removeBlock", key });
                    }}
                  >
                    Verwijder
                  </button>
                )}
              </div>
              {kind === "term" && (
                <input
                  aria-label={`${name}, begrip`}
                  placeholder="Begrip"
                  required
                  value={label}
                  onChange={(event) => dispatch({ type: "changeBlock", key, change: { label: event.target.value } })}
                  className="field mt-3"
                />
              )}
              <textarea
                id={`block-${key}-text`}
                aria-label={`${name}, inhoud`}
                placeholder={kind === "flow" ? "Eerste stap → tweede stap → derde stap" : undefined}
                required
                rows={kind === "code" ? 6 : 2}
                maxLength={20_000}
                spellCheck={kind !== "code"}
                value={text}
                onChange={(event) => dispatch({ type: "changeBlock", key, change: { text: event.target.value } })}
                className={kind === "code" ? "field field-grow mt-3 font-mono text-sm" : "field field-grow mt-3"}
              />
            </li>
          );
        })}
      </ol>
      <button
        type="button"
        id="add-block"
        className="button mt-5"
        onClick={() => {
          focusNext.current = `block-${nextKey}-text`;
          dispatch({ type: "addBlock", kind: "text" });
        }}
      >
        Blok toevoegen
      </button>
    </fieldset>
  );
}
