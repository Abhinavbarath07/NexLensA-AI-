import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  classifyNewsCategory,
  dedupeTamilNewsItems,
  inferTamilCategory,
  normalizeNewsSummary,
  searchTodayNewsArticles,
  type TamilNewsItem,
} from "./today-news.tsx";

describe("today-news Tamil helpers", () => {
  it("deduplicates repeated stories across different Tamil newspapers", () => {
    const items: TamilNewsItem[] = [
      {
        id: "1",
        headline: "சென்னை மழை எச்சரிக்கை வெளியிடப்பட்டது",
        source: "தினமலர்",
        summary: "வானிலை மையம் அறிவிப்பு",
        date: "2026-09-21T10:00:00.000Z",
        url: "https://example.com/a",
        image: "",
        category: "தமிழ்நாடு",
      },
      {
        id: "2",
        headline: "சென்னை மழை எச்சரிக்கை வெளியிடப்பட்டது",
        source: "தினத்தந்தி",
        summary: "வானிலை மையம் அறிவிப்பு",
        date: "2026-09-21T10:15:00.000Z",
        url: "https://example.com/b",
        image: "",
        category: "தமிழ்நாடு",
      },
      {
        id: "3",
        headline: "மும்பை இரயில் பாதை விரிவாக்கம்",
        source: "தினமணி",
        summary: "புதிய திட்டம்",
        date: "2026-09-21T11:00:00.000Z",
        url: "https://example.com/c",
        image: "",
        category: "இந்தியா",
      },
    ];

    assert.deepEqual(dedupeTamilNewsItems(items).length, 2);
  });

  it("detects sports and cricket category labels from Tamil headlines", () => {
    assert.equal(inferTamilCategory("IPL 2026: RCB கோப்பையை நோக்கி"), "கிரிக்கெட்");
    assert.equal(inferTamilCategory("சிறந்த கோப்பை வெற்றி பெற்றது"), "விளையாட்டு");
  });
});
describe("today-news live feed helpers", () => {
  it("strips HTML and keeps the article summary text intact", () => {
    assert.equal(
      normalizeNewsSummary("<p>India launches a new semiconductor project in Bengaluru.</p>"),
      "India launches a new semiconductor project in Bengaluru.",
    );
  });

  it("classifies current stories into the supported live-news sections", () => {
    assert.equal(
      classifyNewsCategory("AI chip startup unveils next-gen processor in Bengaluru"),
      "Business",
    );
    assert.equal(
      classifyNewsCategory("India records strong new export growth in manufacturing"),
      "Business",
    );
    assert.equal(
      classifyNewsCategory("Championship final sets up dramatic late comeback in cricket"),
      "Sports",
    );
    assert.equal(
      classifyNewsCategory("Global leaders discuss tariff revisions at the summit"),
      "World",
    );
    assert.equal(classifyNewsCategory("NASA announces a new lunar mission"), "Space");
    assert.equal(classifyNewsCategory("Researchers report a new biology study"), "Science");
    assert.equal(classifyNewsCategory("Nifty rises after RBI policy announcement"), "Stock Market");
    assert.equal(classifyNewsCategory("CBSE announces the examination schedule"), "Education");
    assert.equal(classifyNewsCategory("ICMR publishes new vaccine guidance"), "Healthcare");
  });

  it("finds genuinely relevant topic, person, event and newspaper results without filling with unrelated news", () => {
    const sample = [
      {
        id: "1",
        headline: "Chennai floods disrupt traffic after heavy rain",
        summary: "Heavy rain in Chennai caused flooding and traffic disruption across the city.",
        source: "The Hindu",
        category: "General",
        url: "https://example.com/chennai-floods",
        date: "2025-11-12T00:00:00.000Z",
        image: "",
        content: [""],
        publishedAt: "2025-11-12T00:00:00.000Z",
      },
      {
        id: "2",
        headline: "Bengaluru startup expands AI lab in city",
        summary: "Company launches new AI hub amid a busy week for city tech firms.",
        source: "Times of India",
        category: "General",
        url: "https://example.com/bengaluru-ai",
        date: "2025-11-13T00:00:00.000Z",
        image: "",
        content: [""],
        publishedAt: "2025-11-13T00:00:00.000Z",
      },
      {
        id: "3",
        headline: "India vs Australia Test series begins in Adelaide",
        summary: "India and Australia begin a high-stakes Test match in Adelaide.",
        source: "Cricbuzz",
        category: "Sports",
        url: "https://example.com/india-australia-series",
        date: "2025-12-05T00:00:00.000Z",
        image: "",
        content: [""],
        publishedAt: "2025-12-05T00:00:00.000Z",
      },
      {
        id: "4",
        headline: "The Hindu publishes on Tamil Nadu politics and election updates",
        summary: "Coverage tracks local political discussions in Tamil Nadu.",
        source: "The Hindu",
        category: "General",
        url: "https://example.com/hindu-tamilnadu-politics",
        date: "2025-01-12T00:00:00.000Z",
        image: "",
        content: [""],
        publishedAt: "2025-01-12T00:00:00.000Z",
      },
      {
        id: "5",
        headline: "Dinamalar covers Chennai rain emergency updates",
        summary: "Local rainfall emergency and public safety measures in Chennai.",
        source: "Dinamalar",
        category: "General",
        url: "https://example.com/dinamalar-chennai-rain",
        date: "2025-11-12T00:00:00.000Z",
        image: "",
        content: [""],
        publishedAt: "2025-11-12T00:00:00.000Z",
      },
      {
        id: "6",
        headline: "Another unrelated story about a local festival in Delhi",
        summary: "Festival in Delhi draws large crowds this week.",
        source: "NDTV",
        category: "General",
        url: "https://example.com/delhi-festival",
        date: "2025-11-20T00:00:00.000Z",
        image: "",
        content: [""],
        publishedAt: "2025-11-20T00:00:00.000Z",
      },
    ] satisfies Array<Parameters<typeof searchTodayNewsArticles>[0][number]>;

    const topicResults = searchTodayNewsArticles(sample, "Chennai floods");
    assert.ok(topicResults.length >= 1);
    assert.ok(
      topicResults.every((item) => /chennai|flood/i.test(item.headline + " " + item.summary)),
    );

    const sportResults = searchTodayNewsArticles(sample, "India vs Australia");
    assert.ok(
      sportResults.some((item) =>
        /india.*australia|australia.*india/i.test(
          (item.headline + " " + item.summary).toLowerCase(),
        ),
      ),
    );

    const newspaperResults = searchTodayNewsArticles(sample, "Dinamalar");
    assert.equal(new Set(newspaperResults.map((item) => item.source)).size, 1);
    assert.ok(newspaperResults.every((item) => item.source === "Dinamalar"));

    const historicalResults = searchTodayNewsArticles(sample, "The Hindu 2025");
    assert.ok(historicalResults.every((item) => item.source === "The Hindu"));
    assert.ok(historicalResults.every((item) => new Date(item.date).getUTCFullYear() === 2025));

    const noMatch = searchTodayNewsArticles(sample, "completely unrelated firefly moon treaty");
    assert.deepEqual(noMatch, []);
  });
});
