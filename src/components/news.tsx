import { ExternalLink, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import type { Article, EvidenceItem, VerificationResult, Verdict } from "@/lib/types";

export function formatDate(iso: string | null) {
  if (!iso) return "Date not published in feed";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const VERDICT_META: Record<
  Verdict,
  { label: string; dot: string; text: string; bg: string; border: string }
> = {
  SUPPORTED: {
    label: "✅ True",
    dot: "bg-supported",
    text: "text-supported",
    bg: "bg-supported-soft",
    border: "border-supported",
  },
  CONTRADICTED: {
    label: "❌ WRONG CLAIM",
    dot: "bg-contradicted",
    text: "text-contradicted",
    bg: "bg-contradicted-soft",
    border: "border-contradicted",
  },
  MISLEADING: {
    label: "⚠️ Misleading",
    dot: "bg-misleading",
    text: "text-misleading",
    bg: "bg-misleading-soft",
    border: "border-misleading",
  },
  UNVERIFIED: {
    label: "Unverified",
    dot: "bg-unverified",
    text: "text-unverified",
    bg: "bg-unverified-soft",
    border: "border-unverified",
  },
  VERIFIED: {
    label: "✅ True",
    dot: "bg-supported",
    text: "text-supported",
    bg: "bg-supported-soft",
    border: "border-supported",
  },
  FALSE: {
    label: "❌ WRONG CLAIM",
    dot: "bg-contradicted",
    text: "text-contradicted",
    bg: "bg-contradicted-soft",
    border: "border-contradicted",
  },
  "CONFLICTING REPORTS": {
    label: "⚠️ Partially True",
    dot: "bg-misleading",
    text: "text-misleading",
    bg: "bg-misleading-soft",
    border: "border-misleading",
  },
};

export function VerdictPill({ verdict, small }: { verdict: Verdict; small?: boolean }) {
  const m = VERDICT_META[verdict];
  return (
    <span
      className={`inline-flex items-center rounded-sm border ${m.border} ${m.bg} ${m.text} font-sans font-semibold tracking-wide ${
        small ? "px-2 py-0.5 text-xs" : "px-4 py-2 text-base"
      }`}
    >
      {m.label}
    </span>
  );
}

function BucketTag({ bucket }: { bucket: EvidenceItem["bucket"] }) {
  if (bucket === "recent")
    return <span className="kicker text-supported">Recent · last 3 months</span>;
  if (bucket === "relevant") return <span className="kicker">Relevant · last 6 months</span>;
  return <span className="kicker text-misleading">Background information</span>;
}

export function EvidenceCard({ item }: { item: EvidenceItem }) {
  return (
    <article className="paper-panel rounded-sm p-4">
      <BucketTag bucket={item.bucket} />
      {item.stance ? (
        <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {item.stance === "supports"
            ? "Evidence supporting the claim"
            : item.stance === "contradicts"
              ? "Evidence contradicting the claim"
              : "Related context"}
        </p>
      ) : null}
      <h3 className="mt-1 font-display text-lg leading-snug">{item.title}</h3>
      <p className="mt-1 font-sans text-xs text-muted-foreground">
        {item.source} · {formatDate(item.publishedAt)}
      </p>
      <p className="mt-2 text-sm leading-relaxed">{item.excerpt}</p>
      <a
        href={item.url}
        target="_blank"
        rel="noreferrer noopener"
        className="mt-3 inline-flex items-center gap-1 font-sans text-sm font-semibold text-accent hover:underline"
      >
        Read Article <ExternalLink className="size-3.5" />
      </a>
    </article>
  );
}

export function NewsCard({ article }: { article: Article }) {
  return (
    <article className="paper-panel flex min-w-0 gap-3 rounded-sm p-3">
      {article.image ? (
        <img
          src={article.image}
          alt=""
          loading="lazy"
          className="hidden size-24 shrink-0 rounded-sm object-cover sm:block"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
      ) : null}
      <div className="min-w-0">
        <h3 className="font-display text-base leading-snug">{article.title}</h3>
        <p className="mt-1 font-sans text-xs text-muted-foreground">
          {article.source} · {formatDate(article.publishedAt)}
        </p>
        {article.summary ? (
          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{article.summary}</p>
        ) : null}
        <a
          href={article.url}
          target="_blank"
          rel="noreferrer noopener"
          className="mt-2 inline-flex items-center gap-1 font-sans text-sm font-semibold text-accent hover:underline"
        >
          Read Article <ExternalLink className="size-3.5" />
        </a>
      </div>
    </article>
  );
}

function formatRangeLabel(from: string | null, to: string | null) {
  if (!from || !to) return "01 January 2020 – current date";
  const fromDate = new Date(from);
  const toDate = new Date(to);
  if (Number.isNaN(fromDate.getTime()) || Number.isNaN(toDate.getTime()))
    return "01 January 2020 – current date";
  const formatPart = (value: Date) =>
    value.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  return `${formatPart(fromDate)} – ${formatPart(toDate)}`;
}

function describeClaim(claim: string): string {
  const cleanClaim = claim
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleanClaim) {
    return "This claim is about the topic described in the report and is being checked against recent coverage.";
  }

  const summary = cleanClaim.length > 220 ? `${cleanClaim.slice(0, 217).trim()}…` : cleanClaim;
  return `This claim is about ${summary}. It describes the reported event, decision, or outcome being checked against recent reporting.`;
}

export function ResultView({ result }: { result: VerificationResult }) {
  const m = VERDICT_META[result.verdict];
  const articleCount = result.articlesChecked ?? Math.max(result.evidence.length, 0);
  const verificationRange = formatRangeLabel(
    result.verificationWindow?.from ?? null,
    result.verificationWindow?.to ?? null,
  );
  const claimContext = result.claimContext ?? describeClaim(result.claim);
  const [nlpOpen, setNlpOpen] = useState(false);
  const nlpAnalysis = result.nlpAnalysis;

  return (
    <section className="space-y-8">
      <div className={`rounded-sm border-l-4 ${m.border} paper-panel p-5`}>
        <p className="kicker">Verification Result</p>
        <h2 className="mt-1 font-display text-xl leading-snug">{result.claim}</h2>

        {nlpAnalysis ? (
          <div className="mt-4 rounded-sm border border-border bg-muted/20 p-3">
            <div className="flex items-center justify-between gap-3">
              <p className="font-sans text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Claim Verification
              </p>
              <button
                type="button"
                onClick={() => setNlpOpen((value) => !value)}
                className="inline-flex items-center gap-2 rounded-sm border border-border bg-background px-2 py-1 text-xs font-medium hover:bg-muted"
              >
                {nlpOpen ? "Hide Details" : "View Details"}
                {nlpOpen ? (
                  <ChevronUp className="size-3.5" />
                ) : (
                  <ChevronDown className="size-3.5" />
                )}
              </button>
            </div>

            <div className="mt-3 space-y-2 text-sm">
              <p>
                <span className="font-semibold text-foreground">Claim:</span> {result.claim}
              </p>
              <p>
                <span className="font-semibold text-foreground">Verdict:</span>{" "}
                {nlpAnalysis.verdictLabel}
              </p>
              <p>
                <span className="font-semibold text-foreground">Claim Explanation:</span>{" "}
                {nlpAnalysis.correctInformation ??
                  nlpAnalysis.explanation ??
                  "No corrective statement was available for this claim."}
              </p>
              <p>
                <span className="font-semibold text-foreground">Reliable sources:</span>{" "}
                {nlpAnalysis.reliableSources.length
                  ? nlpAnalysis.reliableSources.join(", ")
                  : "No source articles were returned as evidence."}
              </p>
            </div>

            <div className="mt-4 border-t border-border pt-3">
              <p className="font-sans text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                NLP: ✓ Claim · {nlpAnalysis.factVsOpinion} · {nlpAnalysis.subject || "Claim"}
              </p>
              {nlpOpen ? (
                <div className="mt-3 space-y-2 text-xs text-muted-foreground">
                  <p>Claim type: {nlpAnalysis.claimType}</p>
                  <p>
                    Subject / predicate / object: {nlpAnalysis.subject} / {nlpAnalysis.predicate} /{" "}
                    {nlpAnalysis.object}
                  </p>
                  <p>Named entities: {nlpAnalysis.entities.join(", ") || "None detected"}</p>
                  <p>Multiple claims: {nlpAnalysis.multipleClaims}</p>
                  <p>Fact vs opinion: {nlpAnalysis.factVsOpinion}</p>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}

        {result.actualNews ? (
          <div className="mt-4 rounded-sm border border-border bg-muted/20 p-3">
            <p className="font-sans text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              Actual News
            </p>
            <p className="mt-2 font-display text-base leading-snug">{result.actualNews.title}</p>
            {result.actualNews.publisher || result.actualNews.publishedAt ? (
              <p className="mt-1 text-xs text-muted-foreground">
                {result.actualNews.publisher ?? "Publisher not identified"}
                {result.actualNews.publishedAt
                  ? ` · Published ${formatDate(result.actualNews.publishedAt)}`
                  : ""}
              </p>
            ) : null}
            {result.actualNews.url ? (
              <a
                href={result.actualNews.url}
                target="_blank"
                rel="noreferrer noopener"
                className="mt-1 inline-block text-sm text-accent hover:underline"
              >
                {result.actualNews.url}
              </a>
            ) : null}
            <p className="mt-2 text-sm leading-relaxed">{result.actualNews.text}</p>
          </div>
        ) : null}
        {result.articleAccessNote ? (
          <p className="mt-4 rounded-sm border border-amber-500/40 bg-amber-500/5 p-3 text-sm text-amber-800 dark:text-amber-200">
            {result.articleAccessNote}
          </p>
        ) : null}

        <div className="mt-4">
          <p className="font-display text-lg">CLAIM CONTEXT:</p>
          <p className="mt-1 leading-relaxed">{claimContext}</p>
        </div>

        <div className="mt-4">
          <p className="font-display text-lg">VERDICT: {m.label}</p>
        </div>

        <div className="mt-4">
          <p className="font-display text-lg">EXPLANATION:</p>
          <p className="mt-1 leading-relaxed">{result.why}</p>
        </div>

        {(result.verdict === "CONTRADICTED" || result.verdict === "FALSE") && nlpAnalysis ? (
          <div className="mt-4 rounded-sm border border-red-200 bg-red-50 p-3 text-sm text-red-900 dark:border-red-900/60 dark:bg-red-950/20 dark:text-red-100">
            Rumor: This appears to be a false or misleading claim.
          </div>
        ) : null}

        <div className="mt-4">
          <p className="font-display text-lg">EVIDENCE:</p>
          {result.evidence.length ? (
            <ul className="mt-2 space-y-2 text-sm leading-relaxed">
              {result.evidence.slice(0, 7).map((e) => (
                <li key={e.url} className="rounded-sm border border-border p-2.5">
                  <span className="font-semibold">{e.source}</span> · {e.title} ·{" "}
                  {formatDate(e.publishedAt)}
                  {e.stance ? (
                    <span className="ml-2 text-xs font-semibold text-muted-foreground">
                      (
                      {e.stance === "supports"
                        ? "supports"
                        : e.stance === "contradicts"
                          ? "contradicts"
                          : "context"}
                      )
                    </span>
                  ) : null}
                  {e.excerpt ? (
                    <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                      {e.excerpt}
                    </p>
                  ) : null}
                  <a
                    href={e.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="mt-1 inline-block text-accent hover:underline text-xs"
                  >
                    {e.url}
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-muted-foreground">No evidence found.</p>
          )}
        </div>

        <div className="mt-4 grid gap-2 text-xs text-muted-foreground sm:grid-cols-2">
          <p>ARTICLES CHECKED: {articleCount}</p>
          <p>VERIFICATION PERIOD: {verificationRange}</p>
          <p>SOURCES: {result.sourcesSearched}</p>
          <p>CONFIDENCE: {result.confidence ?? "Low"}</p>
          <p>Checked on: {new Date(result.checkedAt).toLocaleString("en-IN")}</p>
        </div>
        {result.verificationNote ? (
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            {result.verificationNote}
          </p>
        ) : null}
      </div>

      {result.whatActuallyHappened ? (
        <div className="paper-panel rounded-sm p-5">
          <h3 className="font-display text-xl">📰 What Actually Happened?</h3>
          <p className="mt-2 leading-relaxed">{result.whatActuallyHappened}</p>
        </div>
      ) : result.verdict === "SUPPORTED" || result.verdict === "VERIFIED" ? (
        <div className="paper-panel rounded-sm p-5">
          <h3 className="font-display text-xl">Supported Information</h3>
          <p className="mt-2 leading-relaxed">
            Multiple independent reports support the main details of this claim.
          </p>
        </div>
      ) : null}

      <div>
        <h3 className="font-display text-xl">🔎 Evidence Articles</h3>
        {result.evidence.length ? (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {result.evidence.slice(0, 7).map((e) => (
              <EvidenceCard key={e.url} item={e} />
            ))}
          </div>
        ) : (
          <p className="mt-2 text-muted-foreground">No evidence found.</p>
        )}
      </div>

      <div>
        <h3 className="font-display text-xl">📰 Related Articles</h3>
        {result.related.length ? (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {result.related.slice(0, 7).map((a) => (
              <NewsCard key={a.url} article={a} />
            ))}
          </div>
        ) : (
          <p className="mt-2 text-muted-foreground">No related articles.</p>
        )}
      </div>
    </section>
  );
}
