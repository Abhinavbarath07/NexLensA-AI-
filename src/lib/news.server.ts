import { SOURCES, sourcesForTopic, type NewsSource, type Topic } from "./sources.ts";
import type { Article } from "./types.ts";

export type { Article };

const UA = "Mozilla/5.0 (compatible; TruthCheckAI/1.0; +https://truthcheck.ai) news-feed-reader";

function decode(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;|&rsquo;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, " ")
    .trim();
}

function tag(block: string, name: string): string | null {
  const m = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "i"));
  return m ? decode(m[1] ?? "") : null;
}

function feedLink(block: string): string | null {
  const textLink = tag(block, "link");
  if (textLink && /^https?:/i.test(textLink)) return textLink;

  const links = [...block.matchAll(/<link\b([^>]*)\/?>/gi)];
  for (const match of links) {
    const attributes = match[1] ?? "";
    const relation = attributes.match(/\brel=["']([^"']+)["']/i)?.[1];
    const href = attributes.match(/\bhref=["']([^"']+)["']/i)?.[1];
    if ((!relation || relation.toLowerCase() === "alternate") && href && /^https?:/i.test(href)) {
      return decode(href);
    }
  }
  return null;
}

function findImage(block: string): string | null {
  const patterns = [
    /<media:content[^>]+url=["']([^"']+)["']/i,
    /<media:thumbnail[^>]+url=["']([^"']+)["']/i,
    /<enclosure[^>]+url=["']([^"']+\.(?:jpg|jpeg|png|webp)[^"']*)["']/i,
    /<image[^>]*>[\s\S]*?<url>([\s\S]*?)<\/url>/i,
    /src=["'](https?:\/\/[^"']+\.(?:jpg|jpeg|png|webp)[^"']*)["']/i,
  ];
  for (const p of patterns) {
    const m = block.match(p);
    if (m) return decode(m[1] ?? "");
  }
  return null;
}

function parseFeed(xml: string, source: NewsSource): Article[] {
  if (!/<(?:rss|feed|rdf:RDF)\b/i.test(xml) || !/<\/(?:rss|feed|rdf:RDF)\s*>/i.test(xml)) {
    return [];
  }
  const blocks = [
    ...(xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? []),
    ...(xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) ?? []),
  ];
  const out: Article[] = [];
  for (const block of blocks) {
    const title = tag(block, "title");
    const url = feedLink(block);
    if (!title || !url || !/^https?:/i.test(url)) continue;
    const dateRaw =
      tag(block, "pubDate") ??
      tag(block, "dc:date") ??
      tag(block, "published") ??
      tag(block, "updated");
    const parsed = dateRaw ? new Date(dateRaw) : null;
    const summary =
      tag(block, "description") ??
      tag(block, "summary") ??
      tag(block, "content:encoded") ??
      tag(block, "content") ??
      "";
    out.push({
      title,
      url,
      source: source.name,
      sourceId: source.id,
      publishedAt: parsed && !isNaN(parsed.getTime()) ? parsed.toISOString() : null,
      summary: summary.slice(0, 400),
      image: findImage(block),
    });
  }
  return out;
}

async function fetchFeed(url: string, source: NewsSource): Promise<Article[]> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "application/rss+xml, application/xml, text/xml, */*" },
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) {
      if (process.env["NODE_ENV"] === "development") {
        console.warn("[verification] topic feed failed", { source: source.id, status: res.status });
      }
      return [];
    }
    const xml = await res.text();
    return parseFeed(xml, source);
  } catch (error) {
    if (process.env["NODE_ENV"] === "development") {
      console.warn("[verification] topic feed request failed", {
        source: source.id,
        error: error instanceof Error ? error.message : "unknown error",
      });
    }
    return [];
  }
}

function dedupe(articles: Article[]): Article[] {
  const seen = new Set<string>();
  const out: Article[] = [];
  for (const a of articles) {
    const key = a.title
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim()
      .replace(/\s+/g, " ")
      .slice(0, 120);
    if (seen.has(key) || !key) continue;
    seen.add(key);
    out.push(a);
  }
  return out;
}

export type SearchQueryStatus = {
  query: string;
  status: "ok" | "http_error" | "network_error";
  resultCount: number;
};

function parseGoogleNewsFeed(xml: string): Article[] {
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? [];
  return blocks.flatMap((block) => {
    const title = tag(block, "title");
    const url = tag(block, "link");
    if (!title || !url || !/^https?:/i.test(url)) return [];

    const publisher = tag(block, "source") || "Google News";
    const sourceId = publisher
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const rawDate = tag(block, "pubDate");
    const date = rawDate ? new Date(rawDate) : null;
    return [
      {
        title,
        url,
        source: publisher,
        sourceId: sourceId || "google-news",
        publishedAt: date && !Number.isNaN(date.getTime()) ? date.toISOString() : null,
        summary: tag(block, "description")?.slice(0, 1600) ?? "",
        image: null,
      },
    ];
  });
}

function isExcludedSearchPublisher(source: string): boolean {
  return /\b(?:facebook|youtube|reddit|twitter|tiktok|instagram|telegram|pinterest|medium|substack|blogspot)\b/i.test(
    source,
  );
}

/** Search Google News RSS for claim-specific reporting without requiring a client-side secret. */
export async function searchNewsArticles(
  queries: string[],
  limitPerQuery = 12,
): Promise<{ articles: Article[]; statuses: SearchQueryStatus[] }> {
  const uniqueQueries = [...new Set(queries.map((query) => query.trim()).filter(Boolean))].slice(
    0,
    4,
  );
  const results = await Promise.all(
    uniqueQueries.map(async (query) => {
      const params = new URLSearchParams({
        q: query,
        hl: "en-US",
        gl: "US",
        ceid: "US:en",
      });
      const url = `https://news.google.com/rss/search?${params.toString()}`;
      try {
        const response = await fetch(url, {
          headers: { "User-Agent": UA, Accept: "application/rss+xml, application/xml, text/xml" },
          signal: AbortSignal.timeout(9000),
        });
        if (!response.ok) {
          if (process.env["NODE_ENV"] === "development") {
            console.warn("[verification] claim search returned an HTTP error", {
              status: response.status,
            });
          }
          return {
            articles: [] as Article[],
            status: { query, status: "http_error" as const, resultCount: 0 },
          };
        }
        const articles = parseGoogleNewsFeed(await response.text())
          .filter((article) => !isExcludedSearchPublisher(article.source))
          .slice(0, limitPerQuery);
        return {
          articles,
          status: { query, status: "ok" as const, resultCount: articles.length },
        };
      } catch (error) {
        if (process.env["NODE_ENV"] === "development") {
          console.warn("[verification] claim search request failed", {
            error: error instanceof Error ? error.message : "unknown error",
          });
        }
        return {
          articles: [] as Article[],
          status: { query, status: "network_error" as const, resultCount: 0 },
        };
      }
    }),
  );
  return {
    articles: dedupe(results.flatMap((result) => result.articles)),
    statuses: results.map((result) => result.status),
  };
}

export type DateWindow = {
  requestedYear?: number;
  from?: Date;
  to?: Date;
  isHistorical: boolean;
};

export function parseQueryDateWindow(query: string): DateWindow {
  const text = query.toLowerCase();
  const currentYear = new Date().getFullYear();
  const monthNames = [
    "jan",
    "january",
    "feb",
    "february",
    "mar",
    "march",
    "apr",
    "april",
    "may",
    "jun",
    "june",
    "jul",
    "july",
    "aug",
    "august",
    "sep",
    "sept",
    "september",
    "oct",
    "october",
    "nov",
    "november",
    "dec",
    "december",
  ];

  const explicitCurrent =
    /\b(?:latest|today|current|breaking|live|this week|this month|this year|now)\b/.test(text);
  const explicitHistorical =
    /\b(?:historical|archive|old news|past|earlier|previous|before|yesterday|last year|last month)\b/.test(
      text,
    );

  const explicitYearMatch = text.match(/\b(19\d{2}|20\d{2}|21\d{2})\b/);
  const monthYearMatch = text.match(
    new RegExp(
      `\\b(?:${monthNames.join("|")})\\s+(?:[0-9]{1,2},?\\s+)?(19\\d{2}|20\\d{2}|21\\d{2})\\b`,
      "i",
    ),
  );
  const yearMonthMatch = text.match(
    new RegExp(`\\b(19\\d{2}|20\\d{2}|21\\d{2})\\s+(?:of\\s+)?(?:${monthNames.join("|")})\\b`, "i"),
  );
  const isoDateMatch = text.match(
    /\b(19\d{2}|20\d{2}|21\d{2})[-/](0?[1-9]|1[0-2])[-/](0?[1-9]|[12]\d|3[01])\b/,
  );

  const yearFromMatch = isoDateMatch ?? monthYearMatch ?? yearMonthMatch ?? explicitYearMatch;
  if (!yearFromMatch) {
    return {
      isHistorical: false,
    };
  }

  const year = Number.parseInt(yearFromMatch[1] ?? yearFromMatch[0], 10);
  if (Number.isNaN(year)) {
    return { isHistorical: false };
  }

  const isHistorical = year < currentYear || explicitHistorical;
  const from = new Date(Date.UTC(year, 0, 1, 0, 0, 0, 0));
  const to = year === currentYear ? new Date() : new Date(Date.UTC(year, 11, 31, 23, 59, 59, 999));

  if (explicitCurrent && !isHistorical) {
    return { isHistorical: false };
  }

  return {
    requestedYear: year,
    from,
    to,
    isHistorical,
  };
}

export function filterArticlesWithinRange(
  articles: Article[],
  fromDate: Date = new Date("2020-01-01T00:00:00.000Z"),
  toDate: Date = new Date(),
): Article[] {
  return articles.filter((article) => {
    if (!article.publishedAt) return false;
    const published = new Date(article.publishedAt);
    if (Number.isNaN(published.getTime())) return false;
    return published >= fromDate && published <= toDate;
  });
}

export function filterArticlesWithinOneYear(
  articles: Article[],
  currentDate = new Date(),
): Article[] {
  const cutoff = new Date(currentDate);
  cutoff.setFullYear(cutoff.getFullYear() - 1);

  return filterArticlesWithinRange(articles, cutoff, currentDate);
}

export function filterArticlesForVerificationWindow(
  articles: Article[],
  dateRange?: { from: Date; to: Date },
): Article[] {
  return dateRange
    ? filterArticlesWithinRange(articles, dateRange.from, dateRange.to)
    : filterArticlesWithinOneYear(articles);
}

/** Fetch topic articles across trusted sources, retaining older dates for historical checks. */
export async function fetchTopicArticles(
  topic: Topic,
  maxSources = 14,
  dateRange?: { from: Date; to: Date },
  maxFeedsPerSource = 2,
): Promise<Article[]> {
  const sources = sourcesForTopic(topic).slice(0, maxSources);
  const jobs: Promise<Article[]>[] = [];
  for (const s of sources) {
    const sportsFeeds =
      topic === "sports" ? (s.feeds.cricket ?? s.feeds.general ?? s.feeds.india ?? []) : [];
    const feeds =
      topic === "sports" ? sportsFeeds : (s.feeds[topic] ?? s.feeds.general ?? s.feeds.india ?? []);
    for (const f of feeds.slice(0, maxFeedsPerSource)) jobs.push(fetchFeed(f, s));
  }
  const results = await Promise.all(jobs);
  const articles = dedupe(results.flat());
  return dateRange
    ? filterArticlesWithinRange(articles, dateRange.from, dateRange.to)
    : filterArticlesWithinRange(articles);
}

export async function fetchBroadArticles(topics: Topic[]): Promise<Article[]> {
  const all = await Promise.all(topics.map((t) => fetchTopicArticles(t)));
  return dedupe(all.flat());
}

const STOP = new Set(
  "the a an and or but of in on at to for from by with is are was were be been being that this these those it its as has have had not no do does did will would can could should say says said after over into about new news today latest report reports claim claims".split(
    " ",
  ),
);

export function keywords(text: string): string[] {
  const words = text
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[^a-z0-9\u0B80-\u0BFF\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w));
  return [...new Set(words)];
}

const TOKEN_EQUIVALENTS: Record<string, string> = {
  established: "found",
  founded: "found",
  founding: "found",
  launch: "launch",
  launched: "launch",
  launches: "launch",
  launching: "launch",
  defeated: "beat",
  defeats: "beat",
  beats: "beat",
  won: "win",
  wins: "win",
  winner: "win",
  winners: "win",
  united: "un",
  nations: "un",
  organization: "organisation",
  organizations: "organisation",
  organisation: "organisation",
  companies: "company",
  company: "company",
  announced: "announce",
  announces: "announce",
  announcement: "announce",
  approved: "approve",
  approves: "approve",
  rejected: "reject",
  rejects: "reject",
};

export function normalizedKeywords(text: string): string[] {
  const withEntityAliases = text
    .replace(/\bunited\s+nations\b/gi, "unitednations")
    .replace(/\bu\.?n\.?\b/gi, "unitednations");
  return [
    ...new Set(
      keywords(withEntityAliases).map((word) => {
        const equivalent = TOKEN_EQUIVALENTS[word];
        if (equivalent) return equivalent;
        if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
        if (word.length > 4 && word.endsWith("s")) return word.slice(0, -1);
        if (word.length > 5 && word.endsWith("ed")) return word.slice(0, -2);
        return word;
      }),
    ),
  ];
}

function ageDays(a: Article): number {
  if (!a.publishedAt) return 400;
  return (Date.now() - new Date(a.publishedAt).getTime()) / 86400000;
}

/** Score and rank articles with date-awareness, deduplication, and TOP 7 limit. */
export function rankArticles(articles: Article[], query: string, limit = 24): Article[] {
  const dateWindow = parseQueryDateWindow(query);
  const sourceNameHints = query
    .toLowerCase()
    .match(
      /\b(?:the\s+hindu|times\s+of\s+india|india\s+today|hindustan\s+times|bbc|reuters|cnn|al\s+jazeera|nytimes|dinamalar|daily\s+thanthi|dinamani|maalaimalar|cricbuzz|espncricinfo|boom|factly|piB|pib)\b/g,
    )
    ?.map((name) => name.replace(/\s+/g, " ").trim());
  const queryWords = normalizedKeywords(query);
  const sourceOnlyQuery =
    sourceNameHints?.some((source) => {
      const sourceWords = normalizedKeywords(source);
      return queryWords.length > 0 && queryWords.every((word) => sourceWords.includes(word));
    }) ?? false;
  const sourceWords = new Set((sourceNameHints ?? []).flatMap(normalizedKeywords));
  const kws = normalizedKeywords(query).filter((word) => !sourceWords.has(word));

  const requestedYear = dateWindow.requestedYear;
  const filtered =
    requestedYear !== undefined
      ? articles.filter((article) => {
          if (!article.publishedAt) return !dateWindow.isHistorical;
          const year = new Date(article.publishedAt).getUTCFullYear();
          if (dateWindow.isHistorical) {
            return year === requestedYear || Math.abs(year - requestedYear) <= 1;
          }
          return year === requestedYear || year >= requestedYear;
        })
      : articles;

  if (!kws.length) {
    const sourceFiltered =
      sourceOnlyQuery && sourceNameHints?.length
        ? filtered.filter((article) =>
            article.source.toLowerCase().includes(sourceNameHints[0] ?? ""),
          )
        : filtered;
    return dedupe(sourceFiltered)
      .sort((a, b) => {
        const aDate = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
        const bDate = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
        return bDate - aDate;
      })
      .slice(0, limit);
  }

  const scored = filtered.map((a) => {
    const titleWords = normalizedKeywords(a.title);
    const hay = new Set([...titleWords, ...normalizedKeywords(a.summary)]);
    let score = 0;
    for (const k of kws) {
      if (titleWords.includes(k)) score += 3;
      else if (hay.has(k)) score += 1.5;
    }
    const contentScore = score;

    const sourcePriority = [
      "bbc",
      "reuters",
      "the hindu",
      "times of india",
      "india today",
      "hindustan times",
      "cricbuzz",
      "espncricinfo",
      "factly",
      "boom",
      "pib",
      "dinamalar",
      "daily thanthi",
      "dinamani",
      "maalaimalar",
    ].findIndex((name) => a.source.toLowerCase().includes(name));
    if (sourceNameHints?.length) {
      const requestedSource = sourceNameHints[0];
      if (
        requestedSource &&
        (contentScore > 0 || sourceOnlyQuery) &&
        a.source.toLowerCase().includes(requestedSource)
      ) {
        score += 1.5;
      }
    }

    if (contentScore > 0 && requestedYear !== undefined && a.publishedAt) {
      const pubYear = new Date(a.publishedAt).getUTCFullYear();
      if (pubYear === requestedYear) {
        score += 12;
      } else if (dateWindow.isHistorical && Math.abs(pubYear - requestedYear) > 1) {
        score -= 8;
      }
    } else {
      const days = ageDays(a);
      const recency = days <= 90 ? 3 : days <= 180 ? 1.5 : 0;
      score += contentScore > 0 || sourceOnlyQuery ? recency : 0;
    }

    return { a, score, sourcePriority: sourcePriority < 0 ? 999 : sourcePriority };
  });

  const deduplicated = dedupe(
    scored
      .filter((s) => s.score > 1.5)
      .sort((x, y) => y.score - x.score || x.sourcePriority - y.sourcePriority)
      .map((s) => s.a),
  );

  return deduplicated.slice(0, limit);
}

/** Rank TOP 7 most relevant search results for Today News search bar. */
export function rankSearchResults(articles: Article[], query: string, limit = 7): Article[] {
  return rankArticles(articles, query, limit);
}

export function recencyBucket(publishedAt: string | null): "recent" | "relevant" | "background" {
  if (!publishedAt) return "background";
  const days = (Date.now() - new Date(publishedAt).getTime()) / 86400000;
  if (days <= 90) return "recent";
  if (days <= 180) return "relevant";
  return "background";
}

/** Pull readable text from a pasted news URL (title + description + body snippet). */
export async function fetchUrlText(url: string): Promise<{
  url: string;
  title: string;
  text: string;
  publisher: string | null;
  publishedAt: string | null;
} | null> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "text/html" },
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) {
      if (process.env["NODE_ENV"] === "development") {
        console.warn("[verification] article retrieval returned an HTTP error", {
          host: new URL(url).hostname,
          status: res.status,
        });
      }
      return null;
    }
    const html = await res.text();
    const metaContent = (name: string) => {
      const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const tag = html.match(
        new RegExp(`<meta\\b(?=[^>]*(?:property|name)=["']${escapedName}["'])[^>]*>`, "i"),
      )?.[0];
      return tag?.match(/\bcontent=["']([^"']+)["']/i)?.[1] ?? null;
    };
    const title =
      metaContent("og:title") ?? html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "";
    const desc = metaContent("description") ?? "";
    const publisher = metaContent("og:site_name");
    const publishedAt =
      metaContent("article:published_time") ??
      metaContent("datePublished") ??
      metaContent("pubdate");
    const readableHtml = html.replace(
      /<(script|style|noscript|svg|iframe)\b[^>]*>[\s\S]*?<\/\1>/gi,
      " ",
    );
    const body = decode(
      (readableHtml.match(/<p[^>]*>[\s\S]*?<\/p>/gi) ?? []).slice(0, 8).join(" "),
    ).slice(0, 1200);
    const cleanTitle = decode(title);
    if (!cleanTitle && !body) return null;
    return {
      url: res.url || url,
      title: cleanTitle,
      text: `${cleanTitle}. ${decode(desc)} ${body}`.trim(),
      publisher: publisher ? decode(publisher) : null,
      publishedAt:
        publishedAt && !Number.isNaN(new Date(publishedAt).getTime())
          ? new Date(publishedAt).toISOString()
          : null,
    };
  } catch (error) {
    if (process.env["NODE_ENV"] === "development") {
      let host = "unknown";
      try {
        host = new URL(url).hostname;
      } catch {
        // The URL may be malformed; do not log its full value.
      }
      console.warn("[verification] article retrieval failed", {
        host,
        error: error instanceof Error ? error.message : "unknown error",
      });
    }
    return null;
  }
}

export const ALL_SOURCE_NAMES = SOURCES.map((s) => s.name);
