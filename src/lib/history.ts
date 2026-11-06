import type { VerificationResult } from "./verify.functions";

export type HistoryEntry = {
  id: string;
  userId: string;
  claim: string;
  headline: string;
  articleText: string;
  newsUrl: string;
  hints: string;
  normalized: string;
  verdict: VerificationResult["verdict"];
  explanation: string;
  evidence: VerificationResult["evidence"];
  firstChecked: string;
  lastChecked: string;
  timesChecked: number;
  sourcesUsed: string[];
  result: VerificationResult;
  previous: {
    checkedAt: string;
    verdict: VerificationResult["verdict"];
    result: VerificationResult;
  }[];
};

const GUEST_USER_ID = "guest";
const HISTORY_KEY = "truthcheck.history.guest.v1";
const LEGACY_HISTORY_KEY_PREFIX = "truthcheck.history.user.";

const STOP = new Set(
  "the a an and or but of in on at to for from by with is are was were be been being that this these those it its as has have had not no do does did will would can could should say says said".split(
    " ",
  ),
);

/** Normalized claim fingerprint used to detect repeated / similar claims. */
export function normalizeClaim(text: string): string {
  const synonyms: Record<string, string> = {
    beat: "defeat",
    beats: "defeat",
    beaten: "defeat",
    defeated: "defeat",
    defeats: "defeat",
    won: "win",
    wins: "win",
    ten: "10",
    nine: "9",
    eight: "8",
    seven: "7",
    six: "6",
    five: "5",
    four: "4",
    three: "3",
    two: "2",
    one: "1",
  };
  return [
    ...new Set(
      text
        .toLowerCase()
        .replace(/https?:\/\/\S+/g, " ")
        .replace(/[^a-z0-9\u0B80-\u0BFF\s]/g, " ")
        .split(/\s+/)
        .filter((w) => w && !STOP.has(w))
        .map((w) => synonyms[w] ?? w),
    ),
  ]
    .sort()
    .join(" ");
}

export function similarity(a: string, b: string): number {
  const A = new Set(a.split(" ").filter(Boolean));
  const B = new Set(b.split(" ").filter(Boolean));
  if (!A.size || !B.size) return 0;
  let inter = 0;
  A.forEach((w) => {
    if (B.has(w)) inter += 1;
  });
  return inter / new Set([...A, ...B]).size;
}

function migrateLegacyHistory(): HistoryEntry[] {
  const entries = new Map<string, HistoryEntry>();

  for (let index = 0; index < window.localStorage.length; index += 1) {
    const key = window.localStorage.key(index);
    if (!key?.startsWith(LEGACY_HISTORY_KEY_PREFIX) || !key.endsWith(".v1")) continue;

    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as HistoryEntry[];
      if (!Array.isArray(parsed)) continue;
      for (const entry of parsed) {
        if (entry && typeof entry.id === "string") {
          entries.set(entry.id, entry);
        }
      }
    } catch {
      continue;
    }
  }

  return [...entries.values()];
}

export function loadHistory(): HistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (raw !== null) return JSON.parse(raw) as HistoryEntry[];

    const migrated = migrateLegacyHistory();
    if (migrated.length) {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(migrated.slice(0, 200)));
    }
    return migrated.slice(0, 200);
  } catch {
    return [];
  }
}

function save(entries: HistoryEntry[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(HISTORY_KEY, JSON.stringify(entries.slice(0, 200)));
  window.dispatchEvent(new Event("truthcheck-history"));
}

export function findSimilar(claim: string, entries = loadHistory()): HistoryEntry | null {
  const n = normalizeClaim(claim);
  let best: HistoryEntry | null = null;
  let bestScore = 0;
  for (const e of entries) {
    const s = e.normalized === n ? 1 : similarity(n, e.normalized);
    if (s > bestScore) {
      bestScore = s;
      best = e;
    }
  }
  return bestScore >= 0.62 ? best : null;
}

export function recordCheck(
  claim: string,
  result: VerificationResult,
  meta: { headline?: string; articleText?: string; newsUrl?: string; hints?: string } = {},
): HistoryEntry | null {
  const entries = loadHistory();
  const normalized = normalizeClaim(claim);
  const existing = findSimilar(claim, entries);
  const now = new Date().toISOString();
  const sourcesUsed = [...new Set(result.evidence.map((e) => e.source))];

  let entry: HistoryEntry;
  if (existing) {
    entry = {
      ...existing,
      claim,
      headline: meta.headline ?? existing.headline ?? "",
      articleText: meta.articleText ?? existing.articleText ?? "",
      newsUrl: meta.newsUrl ?? existing.newsUrl ?? "",
      hints: meta.hints ?? existing.hints ?? "",
      verdict: result.verdict,
      explanation: result.why,
      evidence: result.evidence,
      lastChecked: now,
      timesChecked: existing.timesChecked + 1,
      sourcesUsed,
      result,
      previous: [
        { checkedAt: existing.lastChecked, verdict: existing.verdict, result: existing.result },
        ...existing.previous,
      ].slice(0, 10),
    };
    save([entry, ...entries.filter((e) => e.id !== existing.id)]);
  } else {
    entry = {
      id: crypto.randomUUID(),
      userId: GUEST_USER_ID,
      claim,
      headline: meta.headline ?? "",
      articleText: meta.articleText ?? "",
      newsUrl: meta.newsUrl ?? "",
      hints: meta.hints ?? "",
      normalized,
      verdict: result.verdict,
      explanation: result.why,
      evidence: result.evidence,
      firstChecked: now,
      lastChecked: now,
      timesChecked: 1,
      sourcesUsed,
      result,
      previous: [],
    };
    save([entry, ...entries]);
  }
  return entry;
}

export function deleteEntry(id: string) {
  save(loadHistory().filter((e) => e.id !== id));
}

export function clearHistory() {
  save([]);
}
