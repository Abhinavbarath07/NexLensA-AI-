import { Link } from "@tanstack/react-router";
import { Moon, Sun } from "lucide-react";

import { useTheme } from "@/lib/theme";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/history", label: "History" },
  { to: "/sources", label: "Sources" },
  { to: "/settings", label: "Settings" },
] as const;

export function SiteHeader() {
  const { theme, toggle } = useTheme();

  return (
    <header className="masthead-rule bg-paper">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4">
        <Link to="/" className="flex items-center gap-2.5">
          <img
            src="/nexlensa-logo.svg"
            alt="NexLensA AI logo"
            className="size-8 shrink-0 rounded-md border border-border bg-card p-1 object-contain shadow-sm"
          />
          <span className="flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              NexLensA AI
            </span>
            <span className="hidden text-sm italic text-muted-foreground sm:inline">
              Verify before you trust.
            </span>
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-1">
          <nav className="flex items-center gap-0 font-sans text-xs sm:gap-1 sm:text-sm">
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                activeOptions={{ exact: item.to === "/" }}
                className="whitespace-nowrap rounded-sm px-1.5 py-1.5 transition-colors hover:bg-muted sm:px-2.5"
                activeProps={{ className: "bg-muted font-semibold underline underline-offset-4" }}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <button
            type="button"
            onClick={toggle}
            aria-label="Toggle light or dark mode"
            className="ml-1 rounded-sm border border-border p-2 transition-colors hover:bg-muted"
          >
            {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="rule-top mt-16 bg-paper">
      <div className="mx-auto max-w-5xl px-4 py-8 text-sm text-muted-foreground">
        <p className="font-display text-base text-foreground">NexLensA AI</p>
        <p className="mt-1">
          Evidence comes from recent published reports of established news organisations. We never
          invent articles, dates or links — if evidence is missing, the result stays unverified.
        </p>
      </div>
    </footer>
  );
}
