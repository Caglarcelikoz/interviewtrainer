import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, HeadContent, Link, Outlet, Scripts } from "@tanstack/react-router";
import { useSearchShortcut } from "~/features/catalog/use-search-shortcut";
import { ThemeButton, ThemeScript } from "~/shared/theme";
import styles from "~/styles.css?url";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Interviewtrainer" },
    ],
    links: [
      { rel: "stylesheet", href: styles },
      { rel: "icon", type: "image/svg+xml", href: "/icon.svg" },
    ],
  }),
  component: RootDocument,
});

function RootDocument() {
  useSearchShortcut();
  return (
    // The script sets the theme on this element before React starts.
    <html lang="nl" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <ThemeScript />
        <a href="#main" className="skip-link">
          Naar de inhoud
        </a>
        <header className="site-header">
          <Link to="/" className="text-lg font-semibold">
            Interviewtrainer
          </Link>
          <nav aria-label="Hoofdmenu" className="order-last flex w-full flex-wrap gap-x-3 gap-y-1 sm:order-none sm:ml-auto sm:w-auto sm:gap-x-5">
            <Link to="/practice" className="link" activeProps={{ "aria-current": "page" }}>
              Oefenen
            </Link>
            <Link to="/questions" className="link" activeProps={{ "aria-current": "page" }}>
              Vragen
            </Link>
            <Link to="/system-design" className="link" activeProps={{ "aria-current": "page" }}>
              System design
            </Link>
            <Link to="/progress" className="link" activeProps={{ "aria-current": "page" }}>
              Voortgang
            </Link>
          </nav>
          <ThemeButton />
        </header>
        <main id="main">
          <Outlet />
        </main>
        <Scripts />
      </body>
    </html>
  );
}
