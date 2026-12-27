import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { SEARCH_FIELD_ID } from "./search-field";

/** "/" and Cmd+K or Ctrl+K go to the search field from every page, except while typing something else. */
export function useSearchShortcut() {
  const router = useRouter();
  useEffect(() => {
    async function handle(event: KeyboardEvent) {
      const isSlash = event.key === "/" && !event.metaKey && !event.ctrlKey && !event.altKey;
      const isCommand = event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey);
      if (!isSlash && !isCommand) return;

      const target = event.target as HTMLElement;
      const isSearch = target.id === SEARCH_FIELD_ID;
      if (target.closest("input, textarea, select") && !(isSearch && isCommand)) return;
      if (document.querySelector("dialog[open]")) return;

      event.preventDefault();
      if (!searchField()) await router.navigate({ to: "/questions" });
      searchField()?.focus();
      searchField()?.select();
    }
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [router]);
}

const searchField = () => document.getElementById(SEARCH_FIELD_ID) as HTMLInputElement | null;
