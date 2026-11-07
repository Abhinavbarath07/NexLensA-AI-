import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Loader2, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ResultView, VerdictPill, formatDate } from "@/components/news";
import {
  clearHistory,
  deleteEntry,
  loadHistory,
  recordCheck,
  type HistoryEntry,
} from "@/lib/history";
import { verifyClaim, type Verdict } from "@/lib/verify.functions";

export const Route = createFileRoute("/history")({
  head: () => ({
    meta: [
      { title: "Verification History — NexLensA AI" },
      {
        name: "description",
        content:
          "Every claim you have checked with NexLensA AI, with its verdict, evidence and how many times it was checked.",
      },
      { property: "og:title", content: "Verification History — NexLensA AI" },
      {
        property: "og:description",
        content: "Search, re-check and review your past news verifications.",
      },
    ],
  }),
  component: HistoryPage,
});

const FILTERS: ("All" | Verdict)[] = [
  "All",
  "SUPPORTED",
  "CONTRADICTED",
  "MISLEADING",
  "UNVERIFIED",
];

function HistoryPage() {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"All" | Verdict>("All");
  const [open, setOpen] = useState<HistoryEntry | null>(null);

  const verify = useServerFn(verifyClaim);

  useEffect(() => {
    const sync = () => setEntries(loadHistory());
    sync();
    window.addEventListener("truthcheck-history", sync);
    return () => window.removeEventListener("truthcheck-history", sync);
  }, []);

  const recheck = useMutation({
    mutationFn: (claim: string) => verify({ data: { text: claim, forceFresh: true } }),
    onSuccess: (res) => {
      const entry = recordCheck(res.claim, res, { headline: res.claim });
      setOpen(entry ?? null);
      toast.success("Re-checked with the latest reports.");
    },
    onError: () => toast.error("Could not re-check right now. Please try again."),
  });

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter(
      (e) =>
        (filter === "All" || e.verdict === filter) && (!q || e.claim.toLowerCase().includes(q)),
    );
  }, [entries, query, filter]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="font-display text-3xl font-bold">Search History</h1>
      <p className="mt-1 text-muted-foreground">
        Your checks stay saved on this device, even after you close the app.
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search previous checks..."
          className="min-w-60 flex-1 rounded-sm border border-input bg-background px-3 py-2 text-base outline-none focus:ring-2 focus:ring-ring md:text-sm"
        />
        {entries.length ? (
          <button
            type="button"
            onClick={() => {
              if (window.confirm("Clear all saved verification history on this device?")) {
                clearHistory();
              }
            }}
            className="rounded-sm border border-border px-3 py-2 font-sans text-sm hover:bg-muted"
          >
            Clear all
          </button>
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded-sm border px-3 py-1.5 font-sans text-sm ${
              filter === f
                ? "border-accent bg-accent text-accent-foreground"
                : "border-border hover:bg-muted"
            }`}
          >
            {f === "All" ? "All" : f.charAt(0) + f.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-3">
        {visible.length === 0 ? (
          <p className="text-muted-foreground">No checks saved yet.</p>
        ) : (
          visible.map((e) => (
            <article key={e.id} className="paper-panel rounded-sm p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-display text-lg leading-snug">📰 {e.claim}</p>
                  <p className="mt-1 font-sans text-xs text-muted-foreground">
                    First checked {formatDate(e.firstChecked)} · Last checked{" "}
                    {formatDate(e.lastChecked)} · Times checked: {e.timesChecked}
                  </p>
                  <p className="font-sans text-xs text-muted-foreground">
                    Sources used: {e.sourcesUsed.join(", ") || "—"}
                  </p>
                </div>
                <VerdictPill verdict={e.verdict} small />
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(open?.id === e.id ? null : e)}
                  className="rounded-sm border border-border px-3 py-1.5 font-sans text-sm hover:bg-muted"
                >
                  {open?.id === e.id ? "Hide" : "View"}
                </button>
                <button
                  type="button"
                  disabled={recheck.isPending}
                  onClick={() => recheck.mutate(e.claim)}
                  className="inline-flex items-center gap-1.5 rounded-sm bg-accent px-3 py-1.5 font-sans text-sm font-semibold text-accent-foreground disabled:opacity-60"
                >
                  {recheck.isPending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <RefreshCw className="size-4" />
                  )}
                  Re-check
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteEntry(e.id);
                    if (open?.id === e.id) setOpen(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-sm border border-border px-3 py-1.5 font-sans text-sm hover:bg-muted"
                >
                  <Trash2 className="size-4" /> Delete
                </button>
              </div>

              {e.previous.length ? (
                <p className="mt-2 font-sans text-xs text-muted-foreground">
                  Earlier results: {e.previous.map((p) => p.verdict).join(" → ")}
                </p>
              ) : null}

              {open?.id === e.id ? (
                <div className="mt-5 border-t border-border pt-5">
                  <ResultView result={open.result} />
                </div>
              ) : null}
            </article>
          ))
        )}
      </div>
    </div>
  );
}
