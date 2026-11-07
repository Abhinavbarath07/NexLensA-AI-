import type { Article } from "./types.ts";

export type GeminiVerdict = {
  verdict: "SUPPORTED" | "CONTRADICTED" | "MISLEADING" | "UNVERIFIED";
  confidence: "High" | "Medium" | "Low";
  why: string;
  whatActuallyHappened: string | null;
  sources: { title: string; url: string }[];
};

const SYSTEM = `You are NexLensA AI, a strict news fact-checker.
Check the claim ONLY against the articles provided (and Google Search results if available). Never answer from memory. If the articles do not clearly cover the claim, answer UNVERIFIED. Only state details that appear in the articles.
Rules:
- Find at least 2 independent reliable sources (official bodies, Reuters, AP, BBC, PTI, The Hindu, etc.).
- Check that the event happened in the time period the claim implies.
- If the claim is vague, say what you assumed in "why" and check that.
- SUPPORTED: confirmed by reliable sources.
- CONTRADICTED: reliable sources show it is false.
- MISLEADING: partly true but missing context or with wrong details.
- UNVERIFIED: only if you searched and found no reliable confirmation. Rumours (e.g. player trades) must say they are not officially confirmed.
- Never invent sources, scores or quotes. Be neutral on politics.

Reply with ONLY a JSON object, no other text:
{"verdict":"SUPPORTED|CONTRADICTED|MISLEADING|UNVERIFIED","confidence":"High|Medium|Low","why":"2-3 short sentences","what_actually_happened":"the correct fact, or null"}`;

export async function geminiVerify(input: {
  claim: string;
  hints?: string;
  articles: Article[];
}): Promise<GeminiVerdict | null> {
  const key = process.env["GEMINI_API_KEY"];
  if (!key) {
  console.warn("[gemini] GEMINI_API_KEY is missing, using old rules");
  return null;
}
console.warn("[gemini] calling model...");

  const model = process.env["GEMINI_MODEL"] ?? "gemini-3.8-flash";
  console.warn("[gemini] model:", model, "grounding:", process.env["GEMINI_GROUNDING"] ?? "on");
  const evidence = input.articles
    .slice(0, 8)
    .map(
      (a, i) =>
        `${i + 1}. ${a.title} | ${a.source} | ${a.publishedAt ?? "no date"} | ${(a.summary ?? "").slice(0, 1200)}`,
    )
    .join("\n");

  const userText = `Today's date: ${new Date().toDateString()}
Claim: ${input.claim}
${input.hints ? `Hints: ${input.hints}\n` : ""}
Articles already collected by the app (may be incomplete):
${evidence || "(none)"}`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM }] },
          contents: [{ role: "user", parts: [{ text: userText }] }],
          ...(process.env["GEMINI_GROUNDING"] === "off" ? {} : { tools: [{ google_search: {} }] }),
          generationConfig: { temperature: 0.1 },
        }),
        signal: AbortSignal.timeout(45000),
      },
    );
    if (!res.ok) {
      console.warn("[gemini] HTTP", res.status, (await res.text()).slice(0, 1200));
      return null;
    }
    const data: any = await res.json();
    const cand = data?.candidates?.[0];
    const text: string = (cand?.content?.parts ?? []).map((p: any) => p.text ?? "").join("");
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start < 0 || end < 0) {
      console.warn("[gemini] no JSON in reply:", text.slice(0, 500));
      return null;
    }
    const parsed = JSON.parse(text.slice(start, end + 1));

    const verdicts = ["SUPPORTED", "CONTRADICTED", "MISLEADING", "UNVERIFIED"];
    const confs = ["High", "Medium", "Low"];
    if (!verdicts.includes(parsed.verdict)) return null;

    const seen = new Set<string>();
    const sources = (cand?.groundingMetadata?.groundingChunks ?? [])
      .map((c: any) => ({ title: c?.web?.title ?? "Source", url: c?.web?.uri ?? "" }))
      .filter((s: { url: string }) => s.url && !seen.has(s.url) && seen.add(s.url))
      .slice(0, 6);

    return {
      verdict: parsed.verdict,
      confidence: confs.includes(parsed.confidence) ? parsed.confidence : "Low",
      why: String(parsed.why ?? ""),
      whatActuallyHappened: parsed.what_actually_happened ? String(parsed.what_actually_happened) : null,
      sources,
    };
  } catch (err) {
    console.warn("[gemini] failed", err);
    return null;
  }
}