import { useEffect, useRef, useState } from "react";

const PAUSE_MS = 250;

type SearchFieldProps = { value: string; onSearch: (value: string) => void };

/** Searches when the typing stops, and follows the address when that changes in another way. */
export function SearchField({ value, onSearch }: SearchFieldProps) {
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
      }}
    >
      <label>
        <span className="font-semibold">Zoek in vraag en uitleg</span>
        <input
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
