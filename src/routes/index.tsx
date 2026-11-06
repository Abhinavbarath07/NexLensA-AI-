import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { useLocation } from "@tanstack/react-router";
import { Loader2, Search, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import heroImage from "@/assets/hero-newspaper.jpg";
import { NewsCard, ResultView, VerdictPill, formatDate } from "@/components/news";
import { WeatherRow } from "@/components/WeatherRow";
import { SOURCES, TOPIC_LABELS, type Topic } from "@/lib/sources";
import { findSimilar, loadHistory, recordCheck, type HistoryEntry } from "@/lib/history";
import { latestNews, verifyClaim, type VerificationResult } from "@/lib/verify.functions";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "NexLensA AI — Is this news true?" },
      {
        name: "description",
        content:
          "Paste a headline, article, claim or link and check it against recent reports from Times of India, The Hindu, NDTV, Cricbuzz and more.",
      },
      { property: "og:title", content: "NexLensA AI — Is this news true?" },
      {
        property: "og:description",
        content:
          "Paste a headline, article, claim or link and check it against recent reports from trusted news sources.",
      },
    ],
  }),
  component: Home,
});

const TOPICS: Topic[] = [
  "general",
  "india",
  "world",
  "sports",
  "business",
  "technology",
  "cinema",
  "tamil",
];

function Home() {
  const location = useLocation();
  const [text, setText] = useState("");
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [previous, setPrevious] = useState<HistoryEntry | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [topic, setTopic] = useState<Topic>("general");

  const verify = useServerFn(verifyClaim);
  const fetchLatest = useServerFn(latestNews);

  const check = useMutation({
    mutationFn: (claim: string) =>
      verify({
        data: {
          text: claim,
          hints:
            "sports; general fact; historical; verify using the exact event and year; prefer official and specialist sources",
        },
      }),
    onSuccess: (res) => {
      setResult(res);
      recordCheck(res.claim, res, {
        headline: res.claim,
        articleText: "",
        newsUrl: "",
        hints: "",
      });
      setPrevious(null);
    },
    onError: () =>
      toast.error("The check could not be completed right now. Please try again in a moment."),
  });

  useEffect(() => {
    const sync = () => setHistory(loadHistory());
    sync();
    window.addEventListener("truthcheck-history", sync);
    return () => window.removeEventListener("truthcheck-history", sync);
  }, []);

  useEffect(() => {
    const routedClaim = (location.state as { checkClaim?: string } | undefined)?.checkClaim?.trim();
    if (!routedClaim) return;
    setText(routedClaim);
    setPrevious(null);
    check.mutate(routedClaim);
  }, [check, location.state]);

  const latest = useQuery({
    queryKey: ["latest", topic],
    queryFn: () => fetchLatest({ data: { topic } }),
    staleTime: 60 * 1000,
    refetchInterval: 60 * 1000,
    refetchOnWindowFocus: true,
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const claimValue = text.trim();
    if (claimValue.length < 4) {
      toast.error("Please paste a headline, claim, article text or URL.");
      return;
    }

    const similar = findSimilar(claimValue, loadHistory());
    if (similar && !previous) {
      setPrevious(similar);
      setResult(null);
      return;
    }
    setPrevious(null);
    check.mutate(claimValue);
  };

  const clearInput = () => {
    setText("");
    setResult(null);
    setPrevious(null);
  };

  const recent = useMemo(() => history.slice(0, 4), [history]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <section className="paper-panel overflow-hidden rounded-sm">
        <img
          src={heroImage}
          alt="A newspaper on a desk with a magnifying glass resting over the headline"
          width={1536}
          height={1024}
          className="h-52 w-full object-cover sm:h-72"
        />
        <div className="p-6">
          <h1 className="font-display text-3xl font-bold sm:text-5xl">NexLensA AI</h1>
          <p className="mt-1 max-w-2xl text-sm font-medium uppercase tracking-[0.12em] text-muted-foreground">
            Verify before you trust.
          </p>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            AI-powered lens for understanding and verifying news.
          </p>

          <form onSubmit={submit} className="mt-5">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={4}
              placeholder="Paste a news headline, article, claim, URL or hints here..."
              className="w-full rounded-sm border border-input bg-background p-3 text-base outline-none focus:ring-2 focus:ring-ring"
            />
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={check.isPending}
                className="inline-flex items-center gap-2 rounded-sm bg-accent px-6 py-3 font-sans text-sm font-semibold uppercase tracking-wide text-accent-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {check.isPending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" /> Checking recent reports…
                  </>
                ) : (
                  <>
                    <Search className="size-4" /> Check News
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={clearInput}
                className="rounded-sm border border-border bg-background px-4 py-3 font-sans text-sm font-medium hover:bg-muted"
              >
                Clear
              </button>
              <Link
                to="/today-news"
                className="rounded-sm border border-border bg-background px-4 py-3 font-sans text-sm font-medium hover:bg-muted"
              >
                Today’s News
              </Link>
            </div>
          </form>
        </div>
      </section>

      {previous ? (
        <section className="paper-panel mt-8 rounded-sm p-5">
          <p className="kicker">Previously Checked</p>
          <h2 className="mt-1 font-display text-xl">
            This or a similar claim was checked earlier.
          </h2>
          <p className="mt-2 flex flex-wrap items-center gap-2">
            <VerdictPill verdict={previous.verdict} small /> Previous result · checked{" "}
            {formatDate(previous.lastChecked)}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setResult(previous.result);
                setPrevious(null);
              }}
              className="rounded-sm border border-border px-4 py-2 font-sans text-sm hover:bg-muted"
            >
              View Previous Result
            </button>
            <button
              type="button"
              onClick={() => {
                const claimValue = text.trim();
                setPrevious(null);
                check.mutate(claimValue);
              }}
              className="inline-flex items-center gap-2 rounded-sm bg-accent px-4 py-2 font-sans text-sm font-semibold text-accent-foreground hover:opacity-90"
            >
              <RefreshCw className="size-4" /> Check Latest
            </button>
          </div>
        </section>
      ) : null}

      {check.isPending ? (
        <p className="mt-8 text-center text-muted-foreground">
          Searching recent reports from trusted news sources…
        </p>
      ) : null}

      {result ? (
        <div className="mt-10">
          <ResultView result={result} />
          <div className="mt-4">
            <button
              type="button"
              onClick={() => check.mutate(result.claim)}
              className="inline-flex items-center gap-2 rounded-sm border border-border px-4 py-2 font-sans text-sm hover:bg-muted"
            >
              <RefreshCw className="size-4" /> Check Latest again
            </button>
          </div>
        </div>
      ) : null}

      {recent.length ? (
        <section className="rule-top mt-12 pt-6">
          <h2 className="font-display text-2xl">Recent Checks</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {recent.map((h) => (
              <Link
                key={h.id}
                to="/history"
                className="paper-panel rounded-sm p-3 transition-colors hover:bg-muted"
              >
                <VerdictPill verdict={h.verdict} small />
                <p className="mt-2 line-clamp-2 font-display text-base">{h.claim}</p>
                <p className="mt-1 font-sans text-xs text-muted-foreground">
                  {formatDate(h.lastChecked)} · checked {h.timesChecked}×
                </p>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="rule-top mt-12 pt-6">
        <WeatherRow />
      </section>

      <section className="rule-top mt-12 pt-6">
        <h2 className="font-display text-2xl">News Categories</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {TOPICS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTopic(t)}
              className={`rounded-sm border px-3 py-1.5 font-sans text-sm transition-colors ${
                topic === t
                  ? "border-accent bg-accent text-accent-foreground"
                  : "border-border hover:bg-muted"
              }`}
            >
              {TOPIC_LABELS[t]}
            </button>
          ))}
        </div>

        <h2 className="mt-8 font-display text-2xl">Latest News</h2>
        {latest.isLoading ? (
          <p className="mt-2 text-muted-foreground">Loading latest reports…</p>
        ) : latest.data?.length ? (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {latest.data.map((a) => (
              <NewsCard key={a.url} article={a} />
            ))}
          </div>
        ) : (
          <p className="mt-2 text-muted-foreground">No live articles available right now.</p>
        )}
      </section>

      <section className="rule-top mt-12 pt-6">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-2xl">Trusted Sources</h2>
          <Link to="/sources" className="font-sans text-sm text-accent hover:underline">
            See all →
          </Link>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {SOURCES.slice(0, 14).map((s) => (
            <span
              key={s.id}
              className="paper-panel rounded-sm px-3 py-1.5 font-sans text-sm text-muted-foreground"
            >
              {s.name}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
