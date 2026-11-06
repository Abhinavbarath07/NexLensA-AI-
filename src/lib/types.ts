import type { Topic } from "./sources";

export type Article = {
  title: string;
  url: string;
  source: string;
  sourceId: string;
  publishedAt: string | null;
  summary: string;
  image: string | null;
};

export type Verdict =
  | "SUPPORTED"
  | "CONTRADICTED"
  | "MISLEADING"
  | "UNVERIFIED"
  | "VERIFIED"
  | "FALSE"
  | "CONFLICTING REPORTS";

export type EvidenceItem = Article & {
  excerpt: string;
  bucket: "recent" | "relevant" | "background";
  stance?: "supports" | "contradicts" | "context";
};

export type VerificationConfidence = "High" | "Medium" | "Low";

export type ClaimVerificationNlpDetails = {
  isVerifiableClaim: boolean;
  claimType: "factual" | "opinion" | "mixed" | "question" | "unknown";
  factVsOpinion: "Factual" | "Opinion" | "Mixed" | "Unknown";
  subject: string;
  predicate: string;
  object: string;
  entities: string[];
  multipleClaims: number;
  verdictLabel: "True" | "Wrong" | "Partially True" | "Misleading" | "Unverified";
  correctInformation: string | null;
  explanation: string;
  reliableSources: string[];
  details: Record<string, string | number | boolean | string[]>;
};

export type ActualNews = {
  title: string;
  url: string | null;
  text: string;
  publisher?: string | null;
  publishedAt?: string | null;
};

export type VerificationResult = {
  claim: string;
  claimContext?: string | null;
  topic: Topic;
  verdict: Verdict;
  why: string;
  evidence: EvidenceItem[];
  whatActuallyHappened: string | null;
  actualNews?: ActualNews | null;
  related: Article[];
  checkedAt: string;
  sourcesSearched: number;
  articlesChecked: number;
  confidence?: VerificationConfidence;
  articleAccessNote?: string | null;
  verificationNote?: string | null;
  verificationWindow: {
    from: string;
    to: string;
  };
  nlpAnalysis?: ClaimVerificationNlpDetails | null;
};
