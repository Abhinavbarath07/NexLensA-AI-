import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export type ArticleSummaryResult = {
  headline: string;
  source: string;
  summary: string[];
  url: string;
};

const UA = "Mozilla/5.0 (compatible; TruthCheckAI/1.0; +https://truthcheck.ai) article-reader";

const Input = z.object({ url: z.string().trim().min(1) });

function decodeHtml(value: string): string {
  return value
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;|&rsquo;|&lsquo;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCharCode(Number(n)))
    .replace(/<br\s*\/?>(?!\s*<)/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanText(input: string): string {
  return decodeHtml(input)
    .replace(/\s+\./g, ".")
    .replace(/\.(?=[A-Za-z])/g, ". ")
    .replace(/\s+/g, " ")
    .trim();
}

function readHtmlProperty(html: string, name: string): string {
  const pattern = new RegExp(
    `<meta[^>]+(?:name|property)=['"]${name}['"][^>]*content=['"]([^'"]+)['"]`,
    "i",
  );
  const pattern2 = new RegExp(
    `<meta[^>]+content=['"]([^'"]+)['"][^>]*(?:name|property)=['"]${name}['"]`,
    "i",
  );
  return decodeHtml((html.match(pattern)?.[1] ?? html.match(pattern2)?.[1] ?? "").trim());
}

function sentenceSplit(text: string): string[] {
  return (text.match(/[^.!?]+[.!?]?/g) ?? [text])
    .map((sentence) => sentence.replace(/^\s+|\s+$/g, ""))
    .filter((sentence) => sentence.length >= 20)
    .slice(0, 12);
}

function buildSummary(headline: string, bodyText: string): string[] {
  const base = cleanText(`${headline}. ${bodyText}`);
  const sentences = sentenceSplit(base)
    .filter(
      (sentence) =>
        !/^(image|read more|video|subscribe|follow|share|advertisement)/i.test(sentence),
    )
    .filter((sentence, index, array) => {
      const lower = sentence.toLowerCase();
      return !array.some(
        (other, otherIndex) => otherIndex !== index && other.toLowerCase() === lower,
      );
    })
    .map((sentence) => sentence.replace(/^\s*[-•*]\s*/, ""))
    .map((sentence) => sentence.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  if (!sentences.length) {
    return [
      base.slice(0, 220) ||
        "The article could not be summarized automatically from the available text.",
    ];
  }

  const scored = sentences
    .map((sentence) => {
      const lower = sentence.toLowerCase();
      let score = 0;
      if (/\d+/.test(sentence)) score += 2;
      if (
        /\b(?:january|february|march|april|may|june|july|august|september|october|november|december|today|yesterday|tomorrow)\b/i.test(
          sentence,
        )
      )
        score += 2;
      if (
        /\b(?:said|reported|announced|stated|confirmed|added|warned|claimed|explained|revealed|found|told|said that)\b/i.test(
          lower,
        )
      )
        score += 1;
      if (
        /\b(?:government|minister|official|police|court|company|leader|president|prime minister|chief|committee|agency)\b/i.test(
          lower,
        )
      )
        score += 2;
      if (/[A-Z][a-z]+\s+[A-Z][a-z]+/.test(sentence)) score += 1.5;
      if (
        /\b(?:won|lost|died|killed|launched|approved|rejected|signed|elected|opened|closed|arrested|injured|surged|fell|rose|halted|paused|merged|split)\b/i.test(
          lower,
        )
      )
        score += 2.5;
      if (
        /\b(?:cause|reason|because|after|before|while|as a result|impact|effect|decision|plan|policy|agreement|deal|trial|election)\b/i.test(
          lower,
        )
      )
        score += 1.5;
      return { sentence, score };
    })
    .filter(({ score }) => score > 1)
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);

  const summary = (scored.length ? scored : sentences.map((sentence) => ({ sentence, score: 0 })))
    .map(({ sentence }) => sentence)
    .slice(0, 7);

  return summary.length ? summary : [base.slice(0, 220)];
}

function extractSource(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./i, "");
  } catch {
    return "Article source";
  }
}

export const summariseArticle = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => Input.parse(data))
  .handler(async ({ data }): Promise<ArticleSummaryResult> => {
    const rawUrl = data.url.trim();
    try {
      new URL(rawUrl);
    } catch {
      throw new Error("Please enter a valid article URL.");
    }

    let response: Response;
    try {
      response = await fetch(rawUrl, {
        headers: {
          "User-Agent": UA,
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        },
        redirect: "follow",
        signal: AbortSignal.timeout(20000),
      });
    } catch {
      throw new Error("This article could not be accessed. Please check the URL and try again.");
    }

    if (!response.ok) {
      throw new Error("This article could not be accessed. Please check the URL and try again.");
    }

    const html = await response.text();
    const headline =
      readHtmlProperty(html, "og:title") ||
      decodeHtml((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "").trim()) ||
      "Untitled Article";

    const metaDescription =
      readHtmlProperty(html, "og:description") || readHtmlProperty(html, "description") || "";

    const paragraphs = Array.from(html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi), (match) =>
      cleanText(match[1] || ""),
    ).filter((paragraph) => paragraph.length > 60);

    const bodyText = paragraphs.join(" ") || metaDescription;
    if (!bodyText) {
      throw new Error("This article could not be read. Please try another URL.");
    }

    return {
      headline: headline || "Untitled Article",
      source: extractSource(rawUrl),
      summary: buildSummary(headline, bodyText),
      url: rawUrl,
    };
  });
