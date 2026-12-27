import { useEffect, useRef, useState } from "react";

const PAUSE_MS = 150;
export const SEARCH_FIELD_ID = "question-search";

type SearchFieldProps = {
  value: string;
  onSearch: (value: string) => void;
  /** Enter was pressed. The search itself has already started. */
  onSubmit: (value: string) => void;
};

/** Searches when the typing stops, and follows the address when that changes in another way. */
export function SearchField({ value, onSearch, onSubmit }: SearchFieldProps) {
  const [text, setText] = useState(value);
  const sent = useRef(value);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    if (value === sent.current) return;
    clearTimeout(timer.current);
    sent.current = value;
    setText(value);
  }, [value]);
  useEffect(() => () => clearTimeout(timer.current), []);

  function search(next: string) {
    clearTimeout(timer.current);
    sent.current = next.trim();
    if (sent.current !== value) onSearch(sent.current);
  }

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        search(text);
        onSubmit(text.trim());
      }}
    >
      <label>
        <span className="font-semibold">Zoek in vraag en uitleg</span> <kbd className="text-soft">/</kbd>
        <input
          id={SEARCH_FIELD_ID}
          type="search"
          value={text}
          maxLength={100}
          autoComplete="off"
          onChange={(event) => {
            const next = event.target.value;
            setText(next);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => search(next), PAUSE_MS);
          }}
          className="field mt-2"
        />
      </label>
    </form>
  );
}
