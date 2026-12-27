import { type RefObject, useEffect } from "react";

const NAME = "search";

/** Marks the words that were searched for. The browser paints them, so the content itself does not change. */
export function useSearchHighlight(container: RefObject<HTMLElement | null>, q: string) {
  useEffect(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const root = container.current;
    if (!root || words.length === 0 || !("highlights" in CSS)) return;

    const mark = () => CSS.highlights.set(NAME, new Highlight(...findWords(root, words)));
    mark();
    // An answer that unfolds or finishes loading brings new text.
    const observer = new MutationObserver(mark);
    observer.observe(root, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      CSS.highlights.delete(NAME);
    };
  }, [container, q]);
}

export function findWords(root: Node, words: string[]): Range[] {
  const ranges: Range[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const text = walker.currentNode.textContent!.toLowerCase();
    // Some letters change length in lower case. Then the positions would no longer fit.
    if (text.length !== walker.currentNode.textContent!.length) continue;
    for (const word of words) {
      for (let at = text.indexOf(word); at !== -1; at = text.indexOf(word, at + word.length)) {
        const range = document.createRange();
        range.setStart(walker.currentNode, at);
        range.setEnd(walker.currentNode, at + word.length);
        ranges.push(range);
      }
    }
  }
  return ranges;
}
