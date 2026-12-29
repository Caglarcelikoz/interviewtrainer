import { ScriptOnce } from "@tanstack/react-router";

const KEY = "theme";

/** Runs before the first paint, so a dark page never flashes white. Without a choice the CSS follows the system. */
const APPLY_CHOICE = `try {
  const theme = localStorage.getItem("${KEY}");
  if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme;
} catch {}`;

export const ThemeScript = () => <ScriptOnce>{APPLY_CHOICE}</ScriptOnce>;

/** Going back to what the system uses removes the choice, so the app follows the system again. */
function switchTheme() {
  const root = document.documentElement;
  const system = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  const next = (root.dataset.theme ?? system) === "dark" ? "light" : "dark";
  if (next === system) delete root.dataset.theme;
  else root.dataset.theme = next;
  try {
    if (next === system) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, next);
  } catch {
    // Without storage the choice lasts until the page is loaded again.
  }
}

/** Looks the same in both themes, because the server does not know which one the browser shows. */
export function ThemeButton() {
  return (
    <button type="button" className="theme-button" aria-label="Wissel tussen licht en donker" onClick={switchTheme}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" />
      </svg>
    </button>
  );
}
