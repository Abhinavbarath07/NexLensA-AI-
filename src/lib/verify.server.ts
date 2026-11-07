import { geminiVerify } from "./gemini.server.ts";
import {
  fetchTopicArticles,
  fetchUrlText,
  filterArticlesWithinOneYear,
  filterArticlesWithinRange,
  keywords,
  normalizedKeywords,
  parseQueryDateWindow,
  rankArticles,
  recencyBucket,
  searchNewsArticles,
} from "./news.server.ts";
import { detectTopic, SOURCES, sourcesForTopic, type Topic } from "./sources.ts";
import { verifyClaimWithNlp } from "./nlp.server.ts";
import type {
  Article,
  ClaimVerificationNlpDetails,
  EvidenceItem,
  VerificationResult,
  VerificationConfidence,
  Verdict,
} from "./types.ts";

function diagnostic(event: string, details: Record<string, unknown>): void {
  if (process.env["NODE_ENV"] === "development") {
    console.info(`[verification] ${event}`, details);
  }
}

function isAuthoritativePrimarySource(article: Article): boolean {
  const identity = `${article.source} ${article.sourceId} ${article.url}`.toLowerCase();
  return /(?:\.gov(?:\.|\/)|\.gov\.in(?:\/|$)|\.int(?:\/|$)|\bpib\b|\bnasa\b|\bnoaa\b|\bwho\b|\bunited nations\b|\belection commission\b|\breserve bank\b|\bministry\b|\bdepartment of\b|\bofficial\b|\bicc\b|\bbcci\b|\bfifa\b|\buefa\b|\bfih\b|\bhockey india\b|\besa\b|\bbwf\b|\bolympics?(?:\.com)?\b|\bformula ?1\b)/i.test(
    identity,
  );
}

function isReliablePublisher(article: Article): boolean {
  if (isAuthoritativePrimarySource(article)) return true;
  const identity = article.source.toLowerCase();
  return (
    SOURCES.some(
      (source) =>
        source.id === article.sourceId ||
        identity === source.name.toLowerCase() ||
        identity.includes(source.name.toLowerCase()),
    ) ||
    /\b(?:associated press|reuters|bbc|new york times|the guardian|al jazeera|cnn|npr|nature|science news|scientific american|bloomberg|financial times)\b/i.test(
      identity,
    )
  );
}

function hasSupportLanguage(text: string): boolean {
  return /\b(?:confirmed|reported|said|says|announced|revealed|found|founded|established|began|created|won|wins|beat|beats|defeated|approved|passed|signed|launched|elected|arrested|died|killed|opened|closed|released|named|is|are|was|were|boils?|melts?|reaches?|consists|contains|formed|occurred|located)\b/i.test(
    text,
  );
}

function hasContradictionLanguage(text: string): boolean {
  return /\b(?:lost to|loses to|lose to|outclassed|not true|false|denied|refuted|rejected|contradict|contradiction|misleading|unverified|no evidence|not confirmed|not backed|ruled out|withdrawn|disputed|overturned|did not|is not|are not|was not|were not|has no|have no|failed to|does not support|no clear evidence|was beaten by)\b/i.test(
    text,
  );
}

function extractNumbers(text: string): string[] {
  return (text.match(/\b\d[\d,]*(?:\.\d+)?%?\b/g) ?? []).map((value) => value.replace(/,/g, ""));
}

function numericDetailsMatch(claim: string, articleText: string): boolean {
  const claimNumbers = extractNumbers(claim);
  if (!claimNumbers.length) return true;

  const articleNumbers = extractNumbers(articleText);
  const claimYears = claimNumbers.filter((value) => /^(?:19|20|21)\d{2}$/.test(value));
  const articleYears = articleNumbers.filter((value) => /^(?:19|20|21)\d{2}$/.test(value));
  const claimStatistics = claimNumbers.filter((value) => !claimYears.includes(value));

  return (
    claimStatistics.every((value) => articleNumbers.includes(value)) &&
    (claimYears.length === 0 ||
      articleYears.length === 0 ||
      claimYears.some((value) => articleYears.includes(value)))
  );
}

function hasConflictingStatistic(claim: string, articleText: string): boolean {
  const statisticPattern =
    /\b(\d[\d,]*(?:\.\d+)?)\s*(runs?|wickets?|percent|%|million|billion|crore|lakh|km|kilomet(?:er|re)s?|deaths?|injuries|votes?|seats?|points?|degrees?)\b/gi;
  const claimStatistics = [...claim.matchAll(statisticPattern)];
  const articleStatistics = [...articleText.matchAll(statisticPattern)];

  return claimStatistics.some((claimMatch) => {
    const claimValue = claimMatch[1]?.replace(/,/g, "");
    const claimUnit = claimMatch[2]?.toLowerCase().replace(/s$/, "");
    return articleStatistics.some((articleMatch) => {
      const articleValue = articleMatch[1]?.replace(/,/g, "");
      const articleUnit = articleMatch[2]?.toLowerCase().replace(/s$/, "");
      return claimUnit === articleUnit && claimValue !== articleValue;
    });
  });
}

function getLeadSummary(articles: Article[]): string | null {
  const lead = articles[0];
  if (!lead) return null;
  return `${lead.title}${lead.summary ? ` — ${lead.summary.slice(0, 180)}` : ""}`;
}

function isArticleRelevantToClaim(claim: string, article: Article, hints?: string): boolean {
  const claimWords = normalizedKeywords(claim);
  if (!claimWords.length) return false;
  const contextWords = claimWords.length <= 3 ? normalizedKeywords(hints ?? "").slice(0, 8) : [];
  const haystack = new Set(normalizedKeywords(`${article.title} ${article.summary}`));
  const properNames = [
    ...new Set(
      (claim.match(/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\b/g) ?? [])
        .filter((name) => !/^(?:The|A|An|This|That|These|Those)$/.test(name))
        .flatMap(normalizedKeywords),
    ),
  ];
  if (properNames.length > 0 && !properNames.some((name) => haystack.has(name))) return false;
  const matchedClaimWords = claimWords.filter((word) => haystack.has(word));
  const matchedContextWords = contextWords.filter((word) => haystack.has(word));
  const matchedWords = [...new Set([...matchedClaimWords, ...matchedContextWords])];
  if (
    contextWords.length > 0 &&
    (matchedClaimWords.length === 0 || matchedContextWords.length === 0)
  ) {
    return false;
  }
  const numbersMatch = numericDetailsMatch(claim, `${article.title} ${article.summary}`);
  const claimEntities = claimWords.filter((word) => word.length >= 4 || /^\d{4}$/.test(word));
  const entityCoverage =
    claimEntities.length > 0
      ? claimEntities.filter((word) => haystack.has(word)).length / claimEntities.length
      : matchedWords.length / claimWords.length;
  const statisticConflict = hasConflictingStatistic(claim, `${article.title} ${article.summary}`);
  return (
    (numbersMatch || statisticConflict) &&
    matchedWords.length >= Math.min(2, claimWords.length) &&
    entityCoverage >= 0.2
  );
}

function calculateConfidence(verdict: Verdict, evidence: EvidenceItem[]): VerificationConfidence {
  const supportingSources = new Set(
    evidence.filter((item) => item.stance === "supports").map((item) => item.sourceId),
  );
  const contradictingSources = new Set(
    evidence.filter((item) => item.stance === "contradicts").map((item) => item.sourceId),
  );
  const sourceCount = new Set(evidence.map((item) => item.sourceId)).size;
  const allEvidenceDated = evidence.length > 0 && evidence.every((item) => item.publishedAt);
  const primaryEvidence = evidence.some(
    (item) =>
      (item.stance === "supports" || item.stance === "contradicts") &&
      isAuthoritativePrimarySource(item),
  );

  if (verdict !== "UNVERIFIED" && primaryEvidence && sourceCount === 1 && allEvidenceDated) {
    return "Medium";
  }
  if (
    verdict !== "UNVERIFIED" &&
    sourceCount >= 3 &&
    allEvidenceDated &&
    (supportingSources.size === 0 || contradictingSources.size === 0)
  ) {
    return "High";
  }
  if (
    verdict !== "UNVERIFIED" &&
    sourceCount >= 2 &&
    allEvidenceDated &&
    (supportingSources.size === 0 || contradictingSources.size === 0)
  ) {
    return "Medium";
  }
  return "Low";
}

function buildArticleResearchQuery(
  claim: string,
  actualNews: { title: string; url: string | null; text: string } | null,
): string {
  if (!actualNews) return claim;
  const articleContext = keywords(`${actualNews.title} ${actualNews.text}`).slice(0, 18);
  return [...new Set([claim, ...articleContext])].join(" ");
}

export function generateSearchQueries(claim: string): string[] {
  const cleanClaim = extractExactClaim(claim);
  const keywordQuery = normalizedKeywords(cleanClaim).slice(0, 10).join(" ");
  const alternatives = cleanClaim
    .replace(/\b(?:founded|established)\b/gi, "created")
    .replace(/\b(?:won|wins|beat|beats|defeated)\b/gi, "victory")
    .replace(/\b(?:said|announced|confirmed)\b/gi, "reports");
  const dateWindow = parseQueryDateWindow(cleanClaim);
  const historicalFilter =
    dateWindow.isHistorical && dateWindow.requestedYear
      ? `after:${dateWindow.requestedYear - 1}-12-31 before:${dateWindow.requestedYear + 1}-01-01`
      : "";
  return [
    ...new Set(
      [cleanClaim, keywordQuery, alternatives]
        .map((query) => `${query.trim()} ${historicalFilter}`.trim())
        .filter(Boolean),
    ),
  ].slice(0, 3);
}

export function extractUrlCandidates(text: string): string[] {
  return [
    ...new Set(
      (text.match(/https?:\/\/[^\s<>'")]+/gi) ?? []).map((url) => url.replace(/[),.;!?]+$/, "")),
    ),
  ];
}

function claimFromUrl(url: string | undefined): string | null {
  if (!url) return null;
  try {
    const path = new URL(url).pathname
      .replace(/\.[a-z0-9]{1,5}$/i, "")
      .split("/")
      .filter(Boolean)
      .at(-1);
    if (!path) return null;
    const words = decodeURIComponent(path)
      .replace(/[-_]+/g, " ")
      .replace(/\b(?:amp|html|news|article|story|live|updates?)\b/gi, " ")
      .replace(/\s+/g, " ")
      .trim();
    return words.length > 12 ? words : null;
  } catch {
    return null;
  }
}

export function normalizeClaimText(claim: string): string {
  return claim
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Extract the core factual claim being checked. */
export function extractExactClaim(rawInput: string, articleTitle?: string | null): string {
  const clean = normalizeClaimText(rawInput);

  const instructionOnly =
    /^(?:(?:please\s+)?(?:check|verify|fact\s*check|review|analyze|read)(?:\s+this)?(?:\s+(?:article|link|url|claim))?\s*:?\s*)$/i.test(
      clean,
    );

  // If long article text, extract the first main sentence
  if (clean.split(/\s+/).length > 25) {
    const sentences = clean
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 15);
    if (sentences.length > 0) {
      let firstSentence = sentences[0]!;
      firstSentence = firstSentence
        .replace(
          /^(?:according to reports?|sources say|breaking(?:\s+news)?:|reports suggest|officials said|it was reported that|just in:)\s*/i,
          "",
        )
        .trim();
      return firstSentence;
    }
  }

  if (clean && !instructionOnly) return clean;

  if (articleTitle && articleTitle.trim()) {
    const cleanTitle = articleTitle
      .replace(
        /\s*[-|–—]\s*(?:Times of India|The Hindu|NDTV|Hindustan Times|Indian Express|Cricbuzz|ESPNcricinfo|Daily Thanthi|Dinamalar|Business Standard|Firstpost|BOOM|Factly|News18).*/i,
        "",
      )
      .trim();
    if (cleanTitle.length > 5) return cleanTitle;
  }

  return rawInput.trim();
}

function toVerdictLabel(verdict: Verdict | string): ClaimVerificationNlpDetails["verdictLabel"] {
  switch (verdict) {
    case "SUPPORTED":
    case "VERIFIED":
      return "True";
    case "CONTRADICTED":
    case "FALSE":
    case "WRONG":
      return "Wrong";
    case "CONFLICTING REPORTS":
      return "Partially True";
    case "MISLEADING":
      return "Misleading";
    default:
      return "Unverified";
  }
}

function splitMultipleClaims(input: string): string[] {
  const chunks = input
    .split(/(?:\s*;\s*|\s+and\s+)(?=(?:[^"']|"[^"]*"|'[^']*')*$)/)
    .map((chunk) => chunk.trim())
    .filter(Boolean);
  return chunks.length > 1 ? chunks : [input];
}

function isFactualClaim(input: string): boolean {
  const clean = normalizeClaimText(input);
  if (!clean || clean.length > 260) return false;
  if (
    /^(?:what|who|when|where|why|how|which|is|are|do|does|did|can|could|would|should)\b/i.test(
      clean,
    ) &&
    !/^WHO\b/.test(clean)
  )
    return false;
  const knownVerb =
    /\b(?:is|are|was|were|has|have|had|does|do|did|won|beat|beats|defeated|lost|launched|landed|founded|established|opened|closed|approved|passed|elected|arrested|died|killed|contains|includes|supports|opposes|means|began|begun|started|became|occurred|reached|ruled out|returned|announced|confirmed|signed|created|formed|published|premiered|grossed|qualified|resigned|appointed|acquired|released|discovered|recorded|recovered|scored|surpassed|failed|grew|fell|rose|increased|decreased|was born|came into force)\b/i.test(
      clean,
    );
  const pastTenseVerb =
    /\b[a-z]{3,}ed\b|\b(?:went|came|took|made|gave|got|saw|held|built|sold|said|ran|flew|fought|led|met|paid|sent|set|struck|swept|wrote|broke|chose|drove|hit|put|shot|spoke|stole|threw|wore)\b/i.test(
      clean,
    );
  return knownVerb || (pastTenseVerb && clean.split(/\s+/).length >= 4);
}

function isClaimLikeText(input: string): boolean {
  const clean = normalizeClaimText(input);
  if (!clean || clean.length > 260) return false;
  const sentenceCount = clean.split(/[.!?]+/).filter(Boolean).length;
  if (sentenceCount > 2) return false;
  if (
    /\b(?:said|reported|according to|officials|authorities|government|ministry|article|headline|update|story|report)\b/i.test(
      clean,
    ) &&
    /\b(?:after|before|during|because|as|while|when|following|reviewed|met|funding|timelines)\b/i.test(
      clean,
    ) &&
    clean.length > 80
  ) {
    return false;
  }
  const claimPattern =
    /(?:\b(?:is|are|was|were|has|have|had|does|do|did|can|could|will|would|should|won|beat|beats|beaten|defeated|lost|loses|began|begun|started|became|occurred|reached|ruled out|returned|announced|confirmed|signed|created|formed|published|landed|premiered|grossed|qualified|resigned|appointed|acquired|released|discovered|recorded|recovered|scored|surpassed|failed|grew|fell|rose|increased|decreased)\b|\?)|(?:^|\s)[A-Z][A-Za-z0-9'’.-]*(?:\s+[A-Z][A-Za-z0-9'’.-]*){0,3}\s+(?:is|are|was|were|has|have|had|does|do|did|can|could|will|would|should|won|beat|beats|beaten|defeated|lost|loses|began|started|ruled out|announced|confirmed|released|landed|premiered|grossed|qualified|scored|signed)\b/i;
  const pastTenseVerb =
    /\b[a-z]{3,}ed\b|\b(?:went|came|took|made|gave|got|saw|held|built|sold|said|ran|flew|fought|led|met|paid|sent|set|struck|swept|wrote|broke|chose|drove|hit|put|shot|spoke|stole|threw|wore)\b/i.test(
      clean,
    );
  return claimPattern.test(clean) || (pastTenseVerb && clean.split(/\s+/).length >= 4);
}

export function buildClaimVerificationDetails(
  claim: string,
  verdict: Verdict | string,
  explanation?: string,
): ClaimVerificationNlpDetails | null {
  const cleanClaim = normalizeClaimText(claim);
  const isFactual = isFactualClaim(cleanClaim);
  if (!cleanClaim || !isFactual || !isClaimLikeText(cleanClaim)) {
    return null;
  }

  const subjectMatch = cleanClaim.match(
    /^([A-Z][A-Za-z0-9'’.-]*(?:\s+[A-Z][A-Za-z0-9'’.-]*){0,3})\s+(?:is|are|was|were|has|have|had|does|do|did|can|could|will|would|should|won|beat|beats|beaten|defeated|lost|loses|launched|opened|closed|named|contains|includes|belongs|supports|opposes|means)\b/i,
  );
  const subjectFromText =
    subjectMatch?.[1]?.trim() ??
    cleanClaim
      .split(
        /\s+(?:is|are|was|were|has|have|had|does|do|did|can|could|will|would|should|won|beat|beats|beaten|defeated|lost|loses|launched|opened|closed|named|contains|includes|belongs|supports|opposes|means)\b/i,
      )[0]
      ?.trim();
  const subject = subjectFromText || "Claim";
  const predicateMatch = cleanClaim.match(
    /\b(is|are|was|were|has|have|had|does|do|did|can|could|will|would|should|won|beat|beats|beaten|defeated|lost|loses|launched|opened|closed|named|contains|includes|belongs|supports|opposes|means)\b/i,
  );
  const predicate = predicateMatch?.[1]?.trim() || "is";
  const objectMatch = cleanClaim.match(
    /\b(?:is|are|was|were|has|have|had|does|do|did|can|could|will|would|should|won|beat|beats|beaten|defeated|lost|loses|launched|opened|closed|named|contains|includes|belongs|supports|opposes|means)\b\s+(.*?)(?:[.!?]|$)/i,
  );
  const object = objectMatch?.[1]?.replace(/\s+/g, " ").trim() || "the topic";
  const entities = [
    ...new Set(
      (cleanClaim.match(/\b[A-Z][A-Za-z0-9'’.-]+(?:\s+[A-Z][A-Za-z0-9'’.-]+)*\b/g) ?? []).slice(
        0,
        6,
      ),
    ),
  ];
  const multipleClaims = splitMultipleClaims(cleanClaim).filter((segment) =>
    isClaimLikeText(segment),
  ).length;
  const factVsOpinion =
    /\b(?:good|bad|beautiful|ugly|best|worst|right|wrong|fair|unfair|should|must|need|better|worse|important)\b/i.test(
      cleanClaim,
    )
      ? "Opinion"
      : /\b(?:is|are|was|were|has|have|had|does|do|did|won|beat|defeated|lost|launched|opened|closed|happened|created|approved|broke|found|passed|elected|arrested|died|killed)\b/i.test(
            cleanClaim,
          )
        ? "Factual"
        : "Unknown";

  const correctInformation: string | null = null;
  const falseClaim = ["CONTRADICTED", "FALSE"].includes(String(verdict).toUpperCase());

  const details = {
    claimDetected: true,
    subject,
    predicate,
    object,
    entities,
    multipleClaims,
    factVsOpinion,
    verdict: toVerdictLabel(verdict),
    context: cleanClaim,
  };

  return {
    isVerifiableClaim: true,
    claimType:
      factVsOpinion === "Opinion"
        ? "opinion"
        : factVsOpinion === "Unknown"
          ? "question"
          : "factual",
    factVsOpinion,
    subject: subject || "Claim",
    predicate,
    object: object || "the topic",
    entities: entities.length ? entities : [subject || "Claim"],
    multipleClaims: Math.max(1, multipleClaims),
    verdictLabel: toVerdictLabel(verdict),
    correctInformation,
    explanation:
      falseClaim && correctInformation
        ? correctInformation
        : explanation || "The available evidence does not support the claim as stated.",
    reliableSources: [],
    details,
  };
}

export function buildClaimContext(claim: string): string {
  const cleanClaim = normalizeClaimText(claim);

  if (!cleanClaim) {
    return "This claim is about the topic described in the report and is being checked against recent coverage.";
  }

  const summary = cleanClaim.length > 220 ? `${cleanClaim.slice(0, 217).trim()}…` : cleanClaim;
  return `This claim is about ${summary}. It describes the reported event, decision, or outcome being checked against recent reporting.`;
}

export function buildVerificationQuery(claim: string, hints?: string): string {
  const cleanClaim = claim.trim();
  const cleanHints = hints?.trim() ?? "";

  if (!cleanClaim && !cleanHints) return "";
  if (!cleanClaim) return cleanHints;
  if (!cleanHints) return cleanClaim;

  const shortClaim = cleanClaim.split(/\s+/).length <= 8;
  if (shortClaim) {
    return `${cleanClaim} ${cleanHints}`.trim();
  }

  return `${cleanClaim}\nHints: ${cleanHints}`.trim();
}

function isTopicClaim(text: string, topic: Topic): boolean {
  return topic !== "general" && detectTopic(text) === topic;
}

export function classifyClaimEvidence(
  claim: string,
  candidates: Article[],
  hints?: string,
): {
  verdict: Verdict;
  why: string;
  whatActuallyHappened: string | null;
  supportingSources: Set<string>;
  contradictingSources: Set<string>;
  evidenceStances: Map<string, "supports" | "contradicts" | "context">;
} {
  const exactClaim = extractExactClaim(claim);

  const claimWords = normalizedKeywords(exactClaim);
  if (claimWords.length <= 3 && hints) {
    claimWords.push(...normalizedKeywords(hints).slice(0, 4));
  }
  if (!claimWords.length || !candidates.length) {
    return {
      verdict: "UNVERIFIED",
      why: "Insufficient reliable evidence was found from trusted news sources to establish whether this claim is true or false.",
      whatActuallyHappened: null,
      supportingSources: new Set(),
      contradictingSources: new Set(),
      evidenceStances: new Map(),
    };
  }

  const scored = candidates
    .map((article) => {
      const hay = new Set(normalizedKeywords(`${article.title} ${article.summary}`));
      const hayText = `${article.title} ${article.summary}`;
      const overlap = claimWords.filter((word) => hay.has(word)).length;
      const numbersMatch = numericDetailsMatch(exactClaim, hayText);
      const recencyBoost =
        !article.publishedAt ||
        (Date.now() - new Date(article.publishedAt).getTime()) / 86400000 > 180
          ? 0
          : 1;

      const claimIsOutcome =
        /\b(?:won|win|beat|defeat|defeated|champion|final|trophy|title)\b/i.test(exactClaim);
      const oppositeOutcome =
        claimIsOutcome &&
        /\b(?:lost|loses|lose|did not win|failed to|outclassed|was beaten by|was not champion)\b/i.test(
          hayText,
        );
      const differentWinner =
        claimIsOutcome &&
        exactClaim.toLowerCase().includes("india") &&
        /\b(?:australia|new zealand|england|pakistan|sri lanka|bangladesh|south africa|afghanistan|canada|usa)\b/i.test(
          hayText,
        ) &&
        /\b(?:won|wins|beat|beats|beaten|defeated|champion)\b/i.test(hayText) &&
        /\bindia\b/i.test(hayText) &&
        !/\bindia\b.*\b(?:won|wins|beat|beats|defeated|champion)\b/i.test(hayText);

      const sourceReliable = isReliablePublisher(article);
      const supportSignal =
        sourceReliable &&
        numbersMatch &&
        overlap >= 2 &&
        !oppositeOutcome &&
        !differentWinner &&
        !hasContradictionLanguage(hayText) &&
        (hasSupportLanguage(`${article.title} ${article.summary}`) ||
          overlap >= 4 ||
          isAuthoritativePrimarySource(article));
      const misleadingSignal =
        sourceReliable &&
        !numbersMatch &&
        overlap >= 3 &&
        hasConflictingStatistic(exactClaim, hayText) &&
        hasSupportLanguage(hayText);
      const contradictionSignal =
        sourceReliable &&
        ((numbersMatch &&
          overlap >= 2 &&
          (hasContradictionLanguage(hayText) || oppositeOutcome || differentWinner)) ||
          misleadingSignal);
      const relevance = supportSignal || contradictionSignal || (numbersMatch && overlap >= 3);

      return {
        article,
        overlap,
        supportSignal,
        contradictionSignal,
        misleadingSignal,
        recencyBoost,
        relevant: relevance,
        score: overlap * 2 + recencyBoost,
      };
    })
    .filter((entry) => entry.relevant);

  const support = scored
    .filter((entry) => entry.supportSignal && !entry.contradictionSignal)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.article);

  const contradict = scored
    .filter((entry) => entry.contradictionSignal && !entry.supportSignal)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.article);

  const supportingSources = new Set(support.map((article) => article.sourceId));
  const contradictingSources = new Set(contradict.map((article) => article.sourceId));
  const misleadingSources = new Set(
    scored.filter((entry) => entry.misleadingSignal).map((entry) => entry.article.sourceId),
  );
  const evidenceStances = new Map(
    scored.map(
      (entry) =>
        [
          entry.article.url,
          entry.supportSignal && !entry.contradictionSignal
            ? "supports"
            : entry.contradictionSignal && !entry.supportSignal
              ? "contradicts"
              : "context",
        ] as const,
    ),
  );

  if (misleadingSources.size >= 2) {
    return {
      verdict: "MISLEADING",
      why: "The reports support the underlying event but give a materially different statistic from the claim.",
      whatActuallyHappened: getLeadSummary(
        scored.filter((entry) => entry.misleadingSignal).map((entry) => entry.article),
      ),
      supportingSources,
      contradictingSources: misleadingSources,
      evidenceStances,
    };
  }

  // Directly contradicted claims MUST be marked CONTRADICTED (WRONG CLAIM)
  if (contradict.length >= 1 && contradictingSources.size >= 2 && support.length === 0) {
    const lead = contradict[0]!;
    return {
      verdict: "CONTRADICTED",
      why: `Reliable reporting directly contradicts this claim. ${lead.source} reports: "${lead.title}".`,
      whatActuallyHappened: getLeadSummary(contradict),
      supportingSources,
      contradictingSources,
      evidenceStances,
    };
  }

  if (contradict.length > 0 && support.length === 0) {
    const lead = contradict[0]!;
    if (contradictingSources.size === 1 && isAuthoritativePrimarySource(lead)) {
      return {
        verdict: "CONTRADICTED",
        why: `The primary source ${lead.source} directly contradicts this claim: "${lead.title}".`,
        whatActuallyHappened: getLeadSummary(contradict),
        supportingSources,
        contradictingSources,
        evidenceStances,
      };
    }
    return {
      verdict: "UNVERIFIED",
      why: `Only one independent source, ${lead.source}, appears to contradict this claim; corroboration is needed before calling it false.`,
      whatActuallyHappened: getLeadSummary(contradict),
      supportingSources,
      contradictingSources,
      evidenceStances,
    };
  }

  // Unresolved disagreement does not establish that the claim is partially true.
  if (contradict.length >= 1 && support.length >= 1) {
    const suppLead = support[0]!;
    const contLead = contradict[0]!;
    return {
      verdict: "UNVERIFIED",
      why: `Sources disagree on this event: ${suppLead.source} reports that "${suppLead.title}", whereas ${contLead.source} reports that "${contLead.title}".`,
      whatActuallyHappened: getLeadSummary(contradict) ?? getLeadSummary(support),
      supportingSources,
      contradictingSources,
      evidenceStances,
    };
  }

  // A conclusive primary record can establish a straightforward fact on its own.
  if (
    support.length === 1 &&
    supportingSources.size === 1 &&
    isAuthoritativePrimarySource(support[0]!)
  ) {
    const lead = support[0]!;
    return {
      verdict: "SUPPORTED",
      why: `The primary source ${lead.source} directly supports the claim: "${lead.title}".`,
      whatActuallyHappened: null,
      supportingSources,
      contradictingSources,
      evidenceStances,
    };
  }

  if (support.length >= 1 && supportingSources.size >= 2) {
    return {
      verdict: "SUPPORTED",
      why: `Multiple independent reports from trusted news organizations align with the claim and confirm the details.`,
      whatActuallyHappened: null,
      supportingSources,
      contradictingSources,
      evidenceStances,
    };
  }

  // Single article report preserve uncertainty
  if (support.length === 1 && supportingSources.size === 1) {
    const lead = support[0]!;
    return {
      verdict: "UNVERIFIED",
      why: `Reported by ${lead.source}, but not yet independently confirmed by a second news organization. Multiple independent confirmations are required to establish this claim with certainty.`,
      whatActuallyHappened: null,
      supportingSources,
      contradictingSources,
      evidenceStances,
    };
  }

  return {
    verdict: "UNVERIFIED",
    why: "Insufficient reliable evidence was found from trusted news sources to establish whether this claim is true or false.",
    whatActuallyHappened: null,
    supportingSources,
    contradictingSources,
    evidenceStances,
  };
}

export function secondPassVerification(
  verdict: Verdict,
  supportingSources: Set<string>,
  contradictingSources: Set<string>,
  authoritativeSources: Set<string> = new Set(),
): Verdict {
  const supportCount = supportingSources.size;
  const conflictCount = contradictingSources.size;

  if (
    verdict === "SUPPORTED" &&
    supportCount < 2 &&
    ![...supportingSources].some((source) => authoritativeSources.has(source))
  ) {
    return "UNVERIFIED";
  }

  if (verdict === "CONTRADICTED") {
    if (supportCount >= 1) return "UNVERIFIED";
    if (
      conflictCount < 2 &&
      ![...contradictingSources].some((source) => authoritativeSources.has(source))
    ) {
      return "UNVERIFIED";
    }
    return "CONTRADICTED";
  }

  if (verdict === "MISLEADING" && supportCount === 0 && conflictCount === 0) {
    return "UNVERIFIED";
  }

  return verdict;
}

function buildFallbackResult(
  raw: string,
  topic: Topic,
  pool: Article[],
  candidates: Article[],
  hints: string | undefined,
  actualNews: {
    title: string;
    url: string | null;
    text: string;
    publisher?: string | null;
    publishedAt?: string | null;
  } | null,
  verificationWindow?: { from: string; to: string },
  articleAccessNote?: string | null,
  verificationNote?: string | null,
  retrievalFailed = false,
): VerificationResult {
  const now = new Date();
  const effectiveWindow = verificationWindow ?? {
    from: new Date("2020-01-01T00:00:00.000Z").toISOString(),
    to: now.toISOString(),
  };

  const exactClaim = extractExactClaim(actualNews?.text || raw, actualNews?.title);
  const nlpResult = verifyClaimWithNlp(exactClaim, candidates);
  const finalVerdict = nlpResult.verdict;
  const topEvidence = nlpResult.evidence_indexes.slice(0, 6).flatMap((item) => {
    const article = candidates[item.index];
    return article
      ? [
          {
            ...article,
            excerpt: item.excerpt,
            bucket: recencyBucket(article.publishedAt),
            stance: item.stance,
          },
        ]
      : [];
  });
  const supportingSources = new Set(
    topEvidence.filter((item) => item.stance === "supports").map((item) => item.sourceId),
  );
  const contradictingSources = new Set(
    topEvidence.filter((item) => item.stance === "contradicts").map((item) => item.sourceId),
  );

  const usedUrls = new Set(topEvidence.map((e) => e.url));
  const related = nlpResult.evidence_indexes
    .slice(6)
    .flatMap((item) => {
      const article = candidates[item.index];
      return article && !usedUrls.has(article.url) ? [article] : [];
    })
    .sort((x, y) => new Date(y.publishedAt ?? 0).getTime() - new Date(x.publishedAt ?? 0).getTime())
    .slice(0, 7);

  const articleCount = candidates.length;
  const claimAnalysis = buildClaimVerificationDetails(exactClaim, finalVerdict, nlpResult.why);
  if (claimAnalysis) {
    claimAnalysis.reliableSources = [...new Set(topEvidence.map((item) => item.source))];
  }
  diagnostic("evidence comparison completed", {
    claim: exactClaim,
    relevantPassages: topEvidence.length,
    supportingSources: supportingSources.size,
    contradictingSources: contradictingSources.size,
    verdict: finalVerdict,
    reason: nlpResult.why,
  });

  return {
    claim: exactClaim,
    claimContext: buildClaimContext(exactClaim),
    topic,
    verdict: finalVerdict,
    why:
      pool.length === 0 && retrievalFailed
        ? "The live search services could not be reached, so there is not enough retrieved evidence to verify this claim. This is a retrieval failure, not evidence that the claim is false."
        : pool.length === 0
          ? "The configured sources returned no relevant articles for this query, so available evidence is insufficient to verify the claim."
          : nlpResult.why,
    evidence: topEvidence,
    whatActuallyHappened:
      finalVerdict === "CONTRADICTED" || finalVerdict === "MISLEADING"
        ? nlpResult.what_actually_happened
        : null,
    actualNews,
    related,
    checkedAt: new Date().toISOString(),
    sourcesSearched: new Set(candidates.map((a) => a.sourceId)).size,
    articlesChecked: articleCount,
    confidence: calculateConfidence(finalVerdict, topEvidence),
    articleAccessNote: articleAccessNote ?? null,
    verificationNote: verificationNote ?? null,
    verificationWindow: effectiveWindow,
    nlpAnalysis: claimAnalysis,
  };
}

export type VerificationDependencies = {
  searchArticles: typeof searchNewsArticles;
  fetchTopicArticles: typeof fetchTopicArticles;
  fetchArticleText: typeof fetchUrlText;
  callModel?: (prompt: string) => Promise<string>;
};

export async function runVerification(
  rawInput: string,
  _legacyApiKey?: string,
  hints?: string,
  dependencies?: Partial<VerificationDependencies>,
): Promise<VerificationResult> {
  const searchArticles = dependencies?.searchArticles ?? searchNewsArticles;
  const getTopicArticles = dependencies?.fetchTopicArticles ?? fetchTopicArticles;
  const getArticleText = dependencies?.fetchArticleText ?? fetchUrlText;
  const raw = rawInput.trim();
  const hintText = hints?.trim() ?? "";
  let actualNews: {
    title: string;
    url: string | null;
    text: string;
    publisher?: string | null;
    publishedAt?: string | null;
  } | null = null;
  let pageTitleExtracted: string | null = null;
  let articleAccessNote: string | null = null;

  const urlCandidates = extractUrlCandidates(`${raw} ${hintText}`);
  for (const url of urlCandidates.slice(0, 3)) {
    const page = await getArticleText(url);
    if (!page) continue;
    pageTitleExtracted = page.title;
    actualNews = {
      title: page.title || "Article link",
      url,
      text: page.text.slice(0, 1200),
      publisher: page.publisher,
      publishedAt: page.publishedAt,
    };
    break;
  }

  if (!actualNews && urlCandidates.length > 0) {
    articleAccessNote =
      "The submitted article could not be retrieved. It has not been treated as authenticated or labeled fake; any verification uses the URL text and independent reports only.";
    pageTitleExtracted = claimFromUrl(urlCandidates[0]) ?? null;
  }

  if (!actualNews && raw && raw.split(/\s+/).length > 25) {
    actualNews = {
      title: "Provided Article Text",
      url: null,
      text: raw.slice(0, 1200),
    };
  }

  const exactClaim = extractExactClaim(actualNews?.text || raw, pageTitleExtracted);
  if (!isFactualClaim(exactClaim)) {
    return {
      claim: exactClaim,
      claimContext:
        "This input is not a factual statement and therefore requires no factual verdict.",
      topic: detectTopic(exactClaim),
      verdict: "UNVERIFIED",
      why: "No factual claim was identified. Opinions, questions, predictions, advertisements, and other non-factual text were not verified as facts.",
      evidence: [],
      whatActuallyHappened: null,
      related: [],
      checkedAt: new Date().toISOString(),
      sourcesSearched: 0,
      articlesChecked: 0,
      confidence: "Low",
      articleAccessNote,
      verificationWindow: {
        from: new Date("2020-01-01T00:00:00.000Z").toISOString(),
        to: new Date().toISOString(),
      },
      nlpAnalysis: null,
    };
  }

  const baseQuery = buildVerificationQuery(exactClaim, hintText);
  const claim = baseQuery || exactClaim;
  const researchQuery = buildArticleResearchQuery(claim, actualNews);
  const searchQueries = generateSearchQueries(researchQuery);
  const dateWindow = parseQueryDateWindow(researchQuery);
  diagnostic("verification started", { claim: exactClaim, queries: searchQueries });

  const topic = detectTopic(researchQuery);
  const topicClaim = isTopicClaim(researchQuery, topic);
  let rangeFrom = new Date("2020-01-01T00:00:00.000Z");
  let rangeTo = new Date();

  const searchResult = await searchArticles(searchQueries);
  diagnostic("claim search completed", {
    queries: searchResult.statuses,
    resultsRetrieved: searchResult.articles.length,
  });
  let pool: Article[] = [...searchResult.articles];
  const priorityTopics: Topic[] = [];

  if (dateWindow.requestedYear && dateWindow.isHistorical) {
    rangeFrom = new Date(Date.UTC(dateWindow.requestedYear, 0, 1, 0, 0, 0, 0));
    rangeTo = new Date(Date.UTC(dateWindow.requestedYear, 11, 31, 23, 59, 59, 999));
  }

  priorityTopics.push(topicClaim ? topic : "general");
  if (!priorityTopics.includes("general")) priorityTopics.push("general");
  if (!priorityTopics.includes("india")) priorityTopics.push("india");

  for (const candidateTopic of priorityTopics) {
    const articles = filterArticlesWithinRange(
      await getTopicArticles(
        candidateTopic,
        14,
        dateWindow.isHistorical ? { from: rangeFrom, to: rangeTo } : undefined,
      ),
      rangeFrom,
      rangeTo,
    );
    pool.push(...articles);
  }

  pool = [...new Map(pool.map((article) => [article.url, article])).values()];

  let candidates = rankArticles(pool, researchQuery, 24);
  if (candidates.length < 4) {
    const extra = pool
      .filter((a) => !candidates.includes(a))
      .sort(
        (x, y) => new Date(y.publishedAt ?? 0).getTime() - new Date(x.publishedAt ?? 0).getTime(),
      )
      .slice(0, 10);
    candidates = [...candidates, ...extra];
  }

  let forModel = candidates.slice(0, 20);
  let readableArticlesRetrieved = 0;
  const readableResults = await Promise.all(
    forModel.slice(0, 8).map(async (article) => {
      const page = await getArticleText(article.url);
      if (!page || page.text.length <= page.title.length + 20) return article;
      readableArticlesRetrieved += 1;
      return {
        ...article,
        url: page.url || article.url,
        summary: [...new Set([article.summary, page.text].filter(Boolean))]
          .join(" ")
          .slice(0, 4000),
      };
    }),
  );
  forModel = [...readableResults, ...forModel.slice(8)];
  diagnostic("evidence retrieval completed", {
    resultsRetrieved: pool.length,
    candidatesReviewed: forModel.length,
    readableArticlesRetrieved,
    relevantCandidates: forModel.filter((article) =>
      isArticleRelevantToClaim(exactClaim, article, hintText),
    ).length,
    sourceRelevance: forModel.slice(0, 12).map((article) => ({
      source: article.source,
      relevant: isArticleRelevantToClaim(exactClaim, article, hintText),
      authoritative: isAuthoritativePrimarySource(article),
      reliable: isReliablePublisher(article),
    })),
  });
  const verificationWindow = {
    from: rangeFrom.toISOString(),
    to: rangeTo.toISOString(),
  };
  const retrievalFailed =
    searchResult.statuses.length > 0 &&
    searchResult.statuses.every((status) => status.status !== "ok");
  const failedQueryCount = searchResult.statuses.filter((status) => status.status !== "ok").length;
  const searchFailureNote =
    failedQueryCount > 0
      ? `Claim-specific search failed for ${failedQueryCount} of ${searchResult.statuses.length} queries; verdicts use only evidence retrieved from the remaining sources.`
      : null;
  const base = buildFallbackResult(
    raw,
    topic,
    pool,
    forModel,
    hints,
    actualNews,
    verificationWindow,
    articleAccessNote,
    searchFailureNote,
    retrievalFailed,
  );

  const ai = await geminiVerify({ claim: exactClaim, hints: hintText, articles: forModel });
    const groundingOn = process.env["GEMINI_GROUNDING"] !== "off";
  if (!ai) return base;
  if (!groundingOn && forModel.length < 3) return base; // too little evidence: don't let the AI guess
  if (groundingOn && ai.sources.length === 0) return base; // search returned nothing // Gemini unavailable: keep the old rule-based result

  const stance =
    ai.verdict === "SUPPORTED"
      ? "supports"
      : ai.verdict === "CONTRADICTED"
        ? "contradicts"
        : "context";
  const aiEvidence = ai.sources.map((s) => ({
    title: s.title,
    url: s.url,
    source: s.title,
    sourceId: "google-search",
    summary: "",
    publishedAt: null,
    excerpt: s.title,
    bucket: recencyBucket(new Date().toISOString()),
    stance,
  })) as unknown as EvidenceItem[];

  const nlpAnalysis = buildClaimVerificationDetails(exactClaim, ai.verdict, ai.why);
  if (nlpAnalysis) {
    nlpAnalysis.reliableSources = ai.sources.map((s) => s.title);
  }
  return {
    ...base,
    verdict: ai.verdict,
    why: ai.why || base.why,
    whatActuallyHappened:
      ai.verdict === "CONTRADICTED" || ai.verdict === "MISLEADING" ? ai.whatActuallyHappened : null,
    confidence: ai.confidence,
    evidence: aiEvidence.length ? aiEvidence : base.evidence,
    verificationNote: "Checked with live Google Search (Gemini).",
    nlpAnalysis,
  };
}

type LatestCategory =
  | "General"
  | "Science"
  | "Sports"
  | "Space"
  | "World"
  | "Politics"
  | "Healthcare"
  | "Stock Market"
  | "Business"
  | "Education";

type LatestStory = {
  article: Article;
  category: LatestCategory;
  score: number;
};

const LATEST_CATEGORY_TOPICS: Record<LatestCategory, Topic[]> = {
  General: [
    "general",
    "world",
    "sports",
    "cricket",
    "football",
    "hockey",
    "otherSports",
    "science",
    "health",
    "politics",
    "business",
    "stockMarket",
    "education",
  ],
  Science: ["science"],
  Sports: ["sports", "cricket", "football", "hockey", "otherSports"],
  Space: ["science"],
  World: ["world"],
  Politics: ["politics"],
  Healthcare: ["health"],
  "Stock Market": ["stockMarket"],
  Business: ["business"],
  Education: ["education"],
};

const LATEST_CATEGORY_ALIASES: Record<string, LatestCategory> = {
  general: "General",
  science: "Science",
  sports: "Sports",
  space: "Space",
  world: "World",
  politics: "Politics",
  healthcare: "Healthcare",
  health: "Healthcare",
  "stock market": "Stock Market",
  stockmarket: "Stock Market",
  business: "Business",
  education: "Education",
};

const latestNewsCache = new Map<string, { expiresAt: number; articles: Article[] }>();
const latestNewsRequests = new Map<string, Promise<Article[]>>();
const LATEST_NEWS_CACHE_MS = 15 * 60 * 1000;

const LOW_VALUE_NEWS_PATTERN =
  /\b(?:celebrity\s+gossip|horoscope|lifestyle|you\s+won['’]?t\s+believe|shocking|live\s+blog|live\s+updates|live\s+coverage|as\s+it\s+happened|opinion|op-ed|editorial|columnist|top\s+\d+|best\s+\d+|most\s+amazing)\b/i;
const SPACE_NEWS_PATTERN =
  /\b(?:space|astronomy|astronaut|isro|nasa|esa|chandrayaan|aditya-l1|gaganyaan|mangalyaan|artemis|james webb|hubble|mars rover|satellite launch|space mission|rocket launch|orbit|lunar)\b/i;
const SCIENCE_NEWS_PATTERN =
  /\b(?:science|scientific|research|study|scientist|laboratory|physics|biology|chemistry|discovery|clinical trial)\b/i;
const SPORTS_NEWS_PATTERN =
  /\b(?:sport|cricket|ipl|football|soccer|fifa|uefa|hockey|fih|tennis|badminton|formula 1|f1|kabaddi|olympic|athletics|match|tournament|league|wicket|goal|championship|grand prix)\b/i;
const STOCK_MARKET_PATTERN =
  /\b(?:stock market|share price|shares|stocks|sensex|nifty|indices|index|equity market|market rally|market plunge|market closes|market opens|ipo|bse|nse)\b/i;
const IMPORTANCE_PATTERN =
  /\b(?:announces?|approves?|launch(?:es|ed)?|wins?|won|final|election|budget|policy|outbreak|mission|record|sensex|nifty|rbi|verdict|results?|exam|ban)\b/i;

function getLatestCategory(value: string): LatestCategory {
  return LATEST_CATEGORY_ALIASES[value.trim().toLowerCase()] ?? "General";
}

function inferLatestCategory(article: Article, topic: Topic): LatestCategory {
  const text = `${article.title} ${article.summary}`;
  if (topic === "stockMarket" || (topic === "business" && STOCK_MARKET_PATTERN.test(text))) {
    return "Stock Market";
  }
  if (topic === "education") return "Education";
  if (topic === "health") return "Healthcare";
  if (topic === "politics") return "Politics";
  if (topic === "world") return "World";
  if (topic === "science") {
    return SPACE_NEWS_PATTERN.test(text) ? "Space" : "Science";
  }
  if (["sports", "cricket", "football", "hockey", "otherSports"].includes(topic)) {
    return "Sports";
  }
  if (topic === "business") return "Business";
  if (SPACE_NEWS_PATTERN.test(text)) return "Space";
  if (SPORTS_NEWS_PATTERN.test(text)) return "Sports";
  if (/\b(?:health|healthcare|disease|outbreak|vaccine|medical|hospital|who|icmr)\b/i.test(text)) {
    return "Healthcare";
  }
  if (SCIENCE_NEWS_PATTERN.test(text)) return "Science";
  if (STOCK_MARKET_PATTERN.test(text)) return "Stock Market";
  if (
    /\b(?:politic|election|parliament|president|prime minister|government|minister)\b/i.test(text)
  ) {
    return "Politics";
  }
  if (/\b(?:business|company|companies|economy|trade|revenue|profit|bank|finance)\b/i.test(text)) {
    return "Business";
  }
  if (
    /\b(?:world|global|international|ukraine|gaza|israel|iran|china|russia|united nations)\b/i.test(
      text,
    )
  ) {
    return "World";
  }
  return "General";
}

function latestArticleMatchesCategory(
  article: Article,
  category: LatestCategory,
  topic: Topic,
): boolean {
  const inferred = inferLatestCategory(article, topic);
  if (category === "General") return true;
  if (category === "Sports") return inferred === "Sports";
  return inferred === category;
}

function latestArticleIsLowValue(article: Article): boolean {
  return LOW_VALUE_NEWS_PATTERN.test(`${article.title} ${article.summary}`);
}

function articleAgeHours(article: Article, now: number): number {
  if (!article.publishedAt) return Number.POSITIVE_INFINITY;
  const publishedAt = new Date(article.publishedAt).getTime();
  return Number.isFinite(publishedAt) ? Math.max(0, (now - publishedAt) / 3_600_000) : Infinity;
}

function latestArticleBaseScore(article: Article, now: number): number {
  const ageHours = articleAgeHours(article, now);
  const reliabilityScore = isAuthoritativePrimarySource(article) ? 8 : 4;
  const recencyScore = ageHours <= 24 ? 6 : ageHours <= 48 ? 4 : ageHours <= 168 ? 2 : 0;
  const importanceKeywords = new Set(
    `${article.title} ${article.summary}`.toLowerCase().match(IMPORTANCE_PATTERN) ?? [],
  ).size;
  return reliabilityScore + recencyScore + Math.min(importanceKeywords, 4) * 2;
}

function titleSimilarity(first: Article, second: Article): boolean {
  const firstWords = new Set(normalizedKeywords(first.title));
  const secondWords = new Set(normalizedKeywords(second.title));
  if (!firstWords.size || !secondWords.size) return false;
  let shared = 0;
  for (const word of firstWords) {
    if (secondWords.has(word)) shared += 1;
  }
  const smallerTitleCoverage = shared / Math.min(firstWords.size, secondWords.size);
  const unionCoverage = shared / (firstWords.size + secondWords.size - shared);
  return shared >= 2 && (smallerTitleCoverage >= 0.75 || unionCoverage >= 0.5);
}

export function rankLatestNewsArticles(
  articles: Article[],
  limit = 12,
  now = Date.now(),
): Article[] {
  const eligible = articles.filter(
    (article) => isReliablePublisher(article) && !latestArticleIsLowValue(article),
  );
  const stories: LatestStory[][] = [];
  for (const article of eligible) {
    let story = stories.find((candidate) =>
      candidate.some((item) => titleSimilarity(item.article, article)),
    );
    if (!story) {
      story = [];
      stories.push(story);
    }
    story.push({
      article,
      category: inferLatestCategory(article, "general"),
      score: latestArticleBaseScore(article, now),
    });
  }

  const rankedStories = stories
    .map((story) => {
      const uniqueSources = new Set(story.map((item) => item.article.sourceId)).size;
      const best = [...story].sort((a, b) => b.score - a.score)[0];
      return best
        ? {
            ...best,
            score: best.score + uniqueSources * 5,
          }
        : null;
    })
    .filter((story): story is LatestStory => story !== null);
  const importantStories = rankedStories
    .filter((story) => story.score >= 12)
    .sort(
      (a, b) =>
        b.score - a.score || articleAgeHours(a.article, now) - articleAgeHours(b.article, now),
    )
    .slice(0, limit);
  const remaining = limit - importantStories.length;
  if (remaining <= 0) return importantStories.map((story) => story.article);

  const fallbackStories = rankedStories.filter((story) => story.score < 12);
  const recentFallbacks = rankArticles(
    fallbackStories.map((story) => story.article),
    "",
    remaining,
  );
  return [...importantStories.map((story) => story.article), ...recentFallbacks];
}

async function fetchLatestTopicArticles(
  topic: Topic,
  maxSources: number,
  maxFeedsPerSource: number,
): Promise<Article[]> {
  const topicSources = new Map(
    sourcesForTopic(topic)
      .filter((source) => source.feeds[topic]?.length)
      .slice(0, maxSources)
      .map((source) => [source.id, source]),
  );
  const articles = await fetchTopicArticles(
    topic,
    Math.max(topicSources.size, 1),
    undefined,
    maxFeedsPerSource,
  );
  return articles.filter((article) => topicSources.has(article.sourceId));
}

async function loadLatestCategory(category: LatestCategory): Promise<Article[]> {
  const topics = LATEST_CATEGORY_TOPICS[category];
  const topicResults = await Promise.allSettled(
    topics.map(async (topic) => {
      const sourceLimit =
        category !== "General" ? 16 : topic === "general" || topic === "world" ? 3 : 1;
      return {
        topic,
        articles: await fetchLatestTopicArticles(topic, sourceLimit, 1),
      };
    }),
  );
  const filtered = topicResults.flatMap((result) => {
    if (result.status !== "fulfilled") return [];
    return result.value.articles.filter(
      (article) =>
        !latestArticleIsLowValue(article) &&
        (category === "General" ||
          latestArticleMatchesCategory(article, category, result.value.topic)),
    );
  });
  const limit = category === "General" ? 12 : 8;
  return rankLatestNewsArticles(filtered, limit);
}

export async function getLatest(topicInput: string): Promise<Article[]> {
  const category = getLatestCategory(topicInput);
  const cacheKey = category.toLowerCase();
  const now = Date.now();
  const cached = latestNewsCache.get(cacheKey);
  if (cached && cached.expiresAt > now) return cached.articles;

  const inFlight = latestNewsRequests.get(cacheKey);
  if (inFlight) return inFlight;

  const request = loadLatestCategory(category).then((articles) => {
    latestNewsCache.set(cacheKey, {
      expiresAt: Date.now() + LATEST_NEWS_CACHE_MS,
      articles,
    });
    return articles;
  });
  latestNewsRequests.set(cacheKey, request);
  try {
    return await request;
  } finally {
    latestNewsRequests.delete(cacheKey);
  }
}
