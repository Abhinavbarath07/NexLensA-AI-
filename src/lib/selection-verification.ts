export type HistoricalContext = {
  year?: number;
  month?: string;
  period: string;
  isHistorical: boolean;
  eventDate?: string;
};

export type SelectionClaim = {
  id: string;
  text: string;
  historicalContext: HistoricalContext;
};

const MONTHS = [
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
] as const;

const MONTH_LABELS: Record<string, string> = Object.fromEntries([
  ["jan", "January"],
  ["january", "January"],
  ["feb", "February"],
  ["february", "February"],
  ["mar", "March"],
  ["march", "March"],
  ["apr", "April"],
  ["april", "April"],
  ["may", "May"],
  ["jun", "June"],
  ["june", "June"],
  ["jul", "July"],
  ["july", "July"],
  ["aug", "August"],
  ["august", "August"],
  ["sep", "September"],
  ["sept", "September"],
  ["september", "September"],
  ["oct", "October"],
  ["october", "October"],
  ["nov", "November"],
  ["november", "November"],
  ["dec", "December"],
  ["december", "December"],
]);

function cleanClaimFragment(value: string): string {
  return value.replace(/^[\s\-–—:;]+|[\s\-–—:;]+$/g, "").trim();
}

function monthName(value: string): string | undefined {
  return MONTH_LABELS[value.toLowerCase()];
}

function detectYear(text: string): { year?: number; month?: string; eventDate?: string } {
  const normalized = text.toLowerCase();
  const monthNames = [...MONTHS].sort((a, b) => b.length - a.length).join("|");
  const monthYear = normalized.match(
    new RegExp(`\\b(?:${monthNames})\\s+(?:[0-9]{1,2},?\\s+)?(19\\d{2}|20\\d{2}|21\\d{2})\\b`, "i"),
  );
  const yearMonth = normalized.match(
    new RegExp(`\\b(19\\d{2}|20\\d{2}|21\\d{2})\\s+(?:of\\s+)?(?:${monthNames})\\b`, "i"),
  );
  const isoDate = normalized.match(
    /\b(19\d{2}|20\d{2}|21\d{2})[-/](0?[1-9]|1[0-2])[-/](0?[1-9]|[12]\d|3[01])\b/,
  );
  const simpleYear = normalized.match(/\b(19\d{2}|20\d{2}|21\d{2})\b/);

  const month = monthYear?.[0].match(new RegExp(`\\b(${monthNames})\\b`, "i"))?.[1];
  const monthLabel = month ? monthName(month) : undefined;
  const parsedYear = Number.parseInt(
    isoDate?.[1] ?? yearMonth?.[1] ?? monthYear?.[1] ?? simpleYear?.[1] ?? "",
    10,
  );
  const year = Number.isFinite(parsedYear) && parsedYear > 0 ? parsedYear : undefined;

  if (isoDate) {
    const isoYear = isoDate[1];
    const isoMonth = isoDate[2];
    const isoDay = isoDate[3];
    if (isoYear && isoMonth && isoDay) {
      const monthNumber = Number.parseInt(isoMonth, 10);
      return {
        ...(year !== undefined ? { year } : {}),
        ...(year !== undefined
          ? {
              month: new Date(Date.UTC(year, monthNumber - 1, 1)).toLocaleString("en-US", {
                month: "long",
              }),
            }
          : {}),
        eventDate: `${isoYear}-${String(monthNumber).padStart(2, "0")}-${String(Number.parseInt(isoDay, 10)).padStart(2, "0")}`,
      };
    }
  }

  return {
    ...(year !== undefined ? { year } : {}),
    ...(monthLabel ? { month: monthLabel } : {}),
  };
}

export function detectHistoricalContext(text: string): HistoricalContext {
  const trimmed = text.trim();
  const detected = detectYear(trimmed);
  const year = detected.year;
  const explicitHistorical =
    /\b(?:historical|archive|old news|past|earlier|previous|before|last year|last month|yesterday)\b/i.test(
      trimmed,
    );
  const becauseCurrent =
    /\b(?:latest|today|current|breaking|live|this week|this month|this year|now)\b/i.test(trimmed);
  const isHistorical =
    Boolean(year && (year < new Date().getFullYear() || explicitHistorical)) && !becauseCurrent;

  if (!year) {
    return {
      period:
        "Current evidence is preferred unless a historical period is established from the selection.",
      isHistorical: false,
    };
  }

  const month = detected.month;
  const period = month ? `${month} ${year}` : `the ${year} period`;

  return {
    ...(year !== undefined ? { year } : {}),
    ...(month ? { month } : {}),
    period,
    isHistorical,
    ...(detected.eventDate ? { eventDate: detected.eventDate } : {}),
  };
}

export function splitIndependentClaims(input: string): string[] {
  const cleaned = input.replace(/\s+/g, " ").trim();
  if (!cleaned) return [];

  const separators = /(?<=[.!?])\s+(?=[A-Z0-9])/g;
  const parts = cleaned.split(separators).map(cleanClaimFragment);
  if (parts.length <= 1) {
    return [cleaned];
  }

  const clauses = parts.flatMap((part) => {
    const split = part
      .split(/\s*;\s*|\s+and\s+(?=(?:[^"']|"[^"]*"|'[^']*')*$)/i)
      .map(cleanClaimFragment)
      .filter(Boolean);
    return split.length > 1 ? split : [part];
  });

  const claims = clauses
    .map(cleanClaimFragment)
    .filter((claim) => claim.length > 3)
    .filter((claim, index, array) => array.indexOf(claim) === index);

  return claims.length ? claims : [cleaned];
}

export function extractSelectionClaims(input: string): SelectionClaim[] {
  const claims = splitIndependentClaims(input);
  return claims.map((text, index) => ({
    id: `claim-${index + 1}`,
    text,
    historicalContext: detectHistoricalContext(text),
  }));
}
