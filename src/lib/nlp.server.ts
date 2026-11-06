import type { Article, Verdict } from "./types";

type EvidenceStance = "supports" | "contradicts" | "context";

export type NlpEvidenceIndex = {
  index: number;
  excerpt: string;
  stance: EvidenceStance;
};

export type NlpVerification = {
  verdict: Extract<Verdict, "SUPPORTED" | "CONTRADICTED" | "MISLEADING" | "UNVERIFIED">;
  why: string;
  evidence_indexes: NlpEvidenceIndex[];
  what_actually_happened: string | null;
};

const STOPWORDS = new Set(
  [
    "a",
    "an",
    "and",
    "are",
    "as",
    "at",
    "be",
    "been",
    "being",
    "but",
    "by",
    "can",
    "could",
    "did",
    "do",
    "does",
    "for",
    "from",
    "had",
    "has",
    "have",
    "he",
    "her",
    "hers",
    "him",
    "his",
    "how",
    "i",
    "in",
    "into",
    "is",
    "it",
    "its",
    "may",
    "might",
    "more",
    "most",
    "must",
    "of",
    "on",
    "or",
    "our",
    "ours",
    "shall",
    "she",
    "should",
    "so",
    "than",
    "that",
    "the",
    "their",
    "theirs",
    "them",
    "there",
    "these",
    "they",
    "this",
    "those",
    "to",
    "was",
    "we",
    "were",
    "what",
    "when",
    "where",
    "which",
    "who",
    "why",
    "will",
    "with",
    "would",
    "you",
    "your",
    "yours",
    "இது",
    "அது",
    "அந்த",
    "இந்த",
    "ஒரு",
    "மற்றும்",
    "ஆகிய",
    "என்று",
    "என",
    "உள்ள",
    "உள்ளது",
    "இருந்து",
    "இல்",
    "க்கு",
    "அவர்",
    "அவர்கள்",
  ].join(" "),
);

const NUMBER_WORDS: Record<string, string> = {
  zero: "0",
  one: "1",
  two: "2",
  three: "3",
  four: "4",
  five: "5",
  six: "6",
  seven: "7",
  eight: "8",
  nine: "9",
  ten: "10",
  eleven: "11",
  twelve: "12",
  thirteen: "13",
  fourteen: "14",
  fifteen: "15",
  sixteen: "16",
  seventeen: "17",
  eighteen: "18",
  nineteen: "19",
  twenty: "20",
  ஒன்று: "1",
  இரண்டு: "2",
  மூன்று: "3",
  நான்கு: "4",
  ஐந்து: "5",
  ஆறு: "6",
  ஏழு: "7",
  எட்டு: "8",
  ஒன்பது: "9",
  பத்து: "10",
};

const DENIAL_PATTERN =
  /\b(?:fake|false|hoax|debunked|den(?:y|ies|ied)|baseless|no evidence|misinformation|untrue|fabricated|not true)\b|பொய்|போலி|மறுப்பு|உண்மையல்ல/i;
const NEGATION_PATTERN =
  /\b(?:not|no|never|without|didn't|doesn't|don't|isn't|aren't|wasn't|weren't|cannot|can't|failed to|did not|does not|do not|is not|are not|was not|were not)\b|இல்லை|அல்ல|இல்லையென/i;
const OPPOSITE_OUTCOME_PATTERN =
  /\b(?:lost|loses|lose|was beaten by|were beaten by|did not win|failed to win|rejected|denied|closed)\b/i;
const POSITIVE_OUTCOME_PATTERN =
  /\b(?:won|wins|win|beat|beats|defeated|champion|approved|opened)\b/i;

function normalizeEntities(text: string): string {
  return text
    .replace(/[\u0BE6-\u0BEF]/g, (digit) =>
      String.fromCharCode("0".charCodeAt(0) + digit.charCodeAt(0) - 0x0be6),
    )
    .replace(/\bunited\s+nations\b|\bu\.?n\.?\b/gi, "unitednations")
    .replace(/(\d),(?=\d)/g, "$1");
}

function stem(token: string): string {
  const numberWord = NUMBER_WORDS[token];
  if (numberWord) return numberWord;

  const tamilSuffixes = [
    "களுக்கு",
    "களின்",
    "களால்",
    "களில்",
    "கள்",
    "உடைய",
    "இற்கு",
    "இல்",
    "க்கு",
    "ஆல்",
    "ஐ",
  ];
  for (const suffix of tamilSuffixes) {
    if (token.length > suffix.length + 2 && token.endsWith(suffix)) {
      return token.slice(0, -suffix.length);
    }
  }

  if (token.length > 5 && token.endsWith("ies")) return `${token.slice(0, -3)}y`;
  if (token.length > 6 && token.endsWith("ing")) {
    const root = token.slice(0, -3);
    return root.length > 1 && root.at(-1) === root.at(-2) ? root.slice(0, -1) : root;
  }
  if (token.length > 5 && token.endsWith("ed")) return token.slice(0, -2);
  if (token.length > 4 && token.endsWith("s")) return token.slice(0, -1);
  return token;
}

export function tokenizeClaim(text: string): string[] {
  const normalized = normalizeEntities(text.toLowerCase());
  const matches = normalized.match(/[a-z0-9]+|[\u0B80-\u0BFF]+/g) ?? [];
  return matches.map(stem).filter((token) => token.length > 1 && !STOPWORDS.has(token));
}

function extractNumbers(text: string): string[] {
  const normalized = normalizeEntities(text.toLowerCase());
  const numericLiterals = normalized.match(/\d[\d,]*(?:\.\d+)?/g) ?? [];
  const numberWords = (normalized.match(/[a-z]+|[\u0B80-\u0BFF]+/g) ?? [])
    .map((token) => NUMBER_WORDS[token])
    .filter((token): token is string => token !== undefined);
  return [...numericLiterals.map((token) => token.replace(/,/g, "")), ...numberWords];
}

function articleText(article: Article): string {
  return `${article.title} ${article.summary}`;
}

function describeArticle(article: Article): string {
  return `${article.title}${article.summary ? ` — ${article.summary.slice(0, 220)}` : ""}`;
}

function hasNegation(text: string): boolean {
  return NEGATION_PATTERN.test(text);
}

function hasOppositeOutcome(claim: string, passage: string): boolean {
  return POSITIVE_OUTCOME_PATTERN.test(claim) && OPPOSITE_OUTCOME_PATTERN.test(passage);
}

export function verifyClaimWithNlp(claim: string, articles: Article[]): NlpVerification {
  const claimTokens = [...new Set(tokenizeClaim(claim))];
  if (!claimTokens.length || !articles.length) {
    return {
      verdict: "UNVERIFIED",
      why: "No retrieved article covers enough of this claim to verify it. Missing evidence is not proof that the claim is false.",
      evidence_indexes: [],
      what_actually_happened: null,
    };
  }

  const articleTokens = articles.map((article) => new Set(tokenizeClaim(articleText(article))));
  const idf = new Map(
    claimTokens.map((token) => {
      const documentFrequency = articleTokens.filter((tokens) => tokens.has(token)).length;
      return [token, Math.log(1 + articles.length / (1 + documentFrequency))];
    }),
  );
  const totalWeight = claimTokens.reduce((sum, token) => sum + (idf.get(token) ?? 0), 0);

  const assessed = articles.map((article, index) => {
    const text = articleText(article);
    const tokens = articleTokens[index] ?? new Set<string>();
    const matched = claimTokens.filter((token) => tokens.has(token));
    const matchedWeight = matched.reduce((sum, token) => sum + (idf.get(token) ?? 0), 0);
    const coverage = totalWeight > 0 ? matchedWeight / totalWeight : 0;
    const nonNumericClaimTokens = claimTokens.filter((token) => !/^\d/.test(token));
    const nonNumericMatches = matched.filter((token) => !/^\d/.test(token));
    const numberCoverage =
      nonNumericClaimTokens.length > 0
        ? nonNumericMatches.length / nonNumericClaimTokens.length
        : coverage;
    const relevant =
      (coverage >= 0.18 && matched.length >= Math.min(2, claimTokens.length)) ||
      (numberCoverage >= 0.35 &&
        nonNumericMatches.length >= Math.min(2, nonNumericClaimTokens.length));

    const matchedSet = new Set(matched);
    const passages = [article.title, ...(article.summary.match(/[^.!?]+[.!?]?/g) ?? [])].filter(
      Boolean,
    );
    const relevantPassage =
      passages
        .map((passage, passageIndex) => ({
          passage,
          passageIndex,
          matchedCount: new Set(tokenizeClaim(passage).filter((token) => matchedSet.has(token)))
            .size,
        }))
        .sort(
          (left, right) =>
            right.matchedCount - left.matchedCount || left.passageIndex - right.passageIndex,
        )[0]?.passage ?? text;
    const claimNumbers = extractNumbers(claim);
    const articleNumbers = extractNumbers(relevantPassage);
    const numericMismatch =
      relevant &&
      claimNumbers.length > 0 &&
      articleNumbers.length > 0 &&
      claimNumbers.some((number) => !articleNumbers.includes(number));
    const numericUnreported = relevant && claimNumbers.length > 0 && articleNumbers.length === 0;
    const denial = relevant && DENIAL_PATTERN.test(relevantPassage);
    const negationMismatch =
      relevant &&
      (hasNegation(claim) !== hasNegation(relevantPassage) ||
        hasOppositeOutcome(claim, relevantPassage)) &&
      !denial &&
      !numericMismatch;
    const contradicts = denial || negationMismatch;
    const stance: EvidenceStance = numericMismatch
      ? "context"
      : contradicts
        ? "contradicts"
        : numericUnreported
          ? "context"
          : "supports";

    return {
      index,
      article,
      coverage,
      relevant,
      numericMismatch,
      numericUnreported,
      denial,
      contradicts,
      stance,
    };
  });

  const relevant = assessed
    .filter((item) => item.relevant)
    .sort((left, right) => {
      const recencyScore = (article: Article) => {
        if (!article.publishedAt) return 0;
        const ageInDays = (Date.now() - new Date(article.publishedAt).getTime()) / 86400000;
        return ageInDays <= 90 ? 0.05 : ageInDays <= 180 ? 0.02 : 0;
      };
      return (
        right.coverage + recencyScore(right.article) - (left.coverage + recencyScore(left.article))
      );
    });
  if (!relevant.length) {
    return {
      verdict: "UNVERIFIED",
      why: "No retrieved article covers enough of this claim to verify it. Missing evidence is not proof that the claim is false.",
      evidence_indexes: [],
      what_actually_happened: null,
    };
  }

  const hasSupport = relevant.some((item) => item.stance === "supports");
  const hasContradiction = relevant.some((item) => item.stance === "contradicts");
  const hasNumberMismatch = relevant.some((item) => item.numericMismatch);
  const hasNumericContext = relevant.some((item) => item.numericUnreported);
  let verdict: NlpVerification["verdict"];
  if (hasSupport && hasContradiction) verdict = "MISLEADING";
  else if (hasNumberMismatch) verdict = "MISLEADING";
  else if (hasContradiction) verdict = "CONTRADICTED";
  else if (!hasSupport && hasNumericContext) verdict = "UNVERIFIED";
  else verdict = "SUPPORTED";

  const evidence_indexes = relevant.map((item) => ({
    index: item.index,
    excerpt: (item.article.summary || item.article.title).slice(0, 260),
    stance: item.stance,
  }));
  const lead =
    relevant.find((item) => item.denial || item.numericMismatch || item.contradicts) ?? relevant[0];
  if (!lead) {
    return {
      verdict: "UNVERIFIED",
      why: "No retrieved article covers enough of this claim to verify it. Missing evidence is not proof that the claim is false.",
      evidence_indexes: [],
      what_actually_happened: null,
    };
  }
  const whatActuallyHappened =
    verdict === "MISLEADING" || verdict === "CONTRADICTED" ? describeArticle(lead.article) : null;
  const sourceNames = [...new Set(relevant.map((item) => item.article.source))].slice(0, 3);
  const why =
    verdict === "SUPPORTED"
      ? `Relevant retrieved reporting from ${sourceNames.join(", ")} supports the key details of this claim.`
      : verdict === "CONTRADICTED"
        ? `Relevant retrieved reporting from ${sourceNames.join(", ")} directly denies or negates this claim.`
        : verdict === "UNVERIFIED"
          ? "The retrieved article does not report the numerical detail in this claim, so there is not enough evidence to verify that number."
          : hasSupport && hasContradiction
            ? "Retrieved reports give conflicting accounts, so the claim is misleading on the available evidence."
            : `The retrieved reporting gives a different number or account: “${lead.article.title}”.`;

  return {
    verdict,
    why,
    evidence_indexes,
    what_actually_happened: whatActuallyHappened,
  };
}
