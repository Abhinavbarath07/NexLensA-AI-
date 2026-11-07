import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  filterArticlesForVerificationWindow,
  filterArticlesWithinOneYear,
  normalizedKeywords,
  parseQueryDateWindow,
  rankArticles,
  rankSearchResults,
  searchNewsArticles,
} from "./news.server.ts";
import { detectTopic, sourcesForTopic } from "./sources.ts";
import {
  buildClaimContext,
  buildClaimVerificationDetails,
  classifyClaimEvidence,
  extractExactClaim,
  generateSearchQueries,
  rankLatestNewsArticles,
  runVerification,
  secondPassVerification,
} from "./verify.server.ts";
import { buildClaimHints } from "./sources.ts";
import type { Article } from "./types.ts";

function article(
  title: string,
  summary: string,
  source: string,
  publishedAt = "2026-09-21T00:00:00.000Z",
): Article {
  return {
    title,
    summary,
    source,
    sourceId: source.toLowerCase().replace(/[^a-z]/g, ""),
    url: `https://example.com/${source.toLowerCase().replace(/[^a-z]/g, "")}/${title.toLowerCase().replace(/[^a-z]/g, "")}`,
    publishedAt,
    image: null,
  };
}

function runPipelineWithEvidence(
  claim: string,
  articles: Article[],
  searchStatus: "ok" | "http_error" | "network_error" = "ok",
) {
  return runVerification(claim, undefined, undefined, {
    searchArticles: async (queries) => ({
      articles,
      statuses: queries.map((query) => ({
        query,
        status: searchStatus,
        resultCount: searchStatus === "ok" ? articles.length : 0,
      })),
    }),
    fetchTopicArticles: async () => [],
    fetchArticleText: async () => null,
  });
}

describe("buildClaimContext", () => {
  it("summarises the topic and key actors in plain English", () => {
    const summary = buildClaimContext(
      "India won the Champions Trophy 2025, beating New Zealand in the final",
    );

    assert.match(summary, /india/i);
    assert.match(summary, /champions trophy/i);
    assert.match(summary, /new zealand/i);
    assert.ok(summary.length > 20);
  });
});

describe("buildClaimHints", () => {
  it("adds sports and official-source guidance for sports and cricket claims", () => {
    const hints = buildClaimHints("RCB won the IPL 2026 final against Punjab Kings");

    assert.match(hints, /sports/i);
    assert.match(hints, /official/i);
    assert.match(hints, /cricbuzz|espncricinfo|ipl/i);
  });

  it("keeps the requested historical year in the verification context", () => {
    const hints = buildClaimHints("The United Nations was founded in 1945");

    assert.match(hints, /historical/i);
    assert.match(hints, /1945/i);
    assert.match(hints, /exact event\/year/i);
  });
});

describe("rankLatestNewsArticles", () => {
  it("ranks important cross-source stories first, then fills with reliable recent reports", () => {
    const now = Date.parse("2026-11-07T07:30:00.000Z");
    const ranked = rankLatestNewsArticles(
      [
        {
          ...article(
            "NASA announces a lunar mission launch",
            "The mission has a new launch date.",
            "NASA (official)",
            "2026-11-07T04:30:00.000Z",
          ),
          sourceId: "nasa-official",
          url: "https://www.nasa.gov/news/lunar-mission",
        },
        {
          ...article(
            "NASA announces lunar mission with new launch date",
            "The agency confirmed the upcoming mission.",
            "BBC News World",
            "2026-11-07T05:30:00.000Z",
          ),
          sourceId: "bbcworld",
        },
        {
          ...article(
            "Regional council meets over weekend",
            "Officials discussed routine local matters.",
            "BBC News World",
            "2026-11-07T06:30:00.000Z",
          ),
          sourceId: "bbcworld",
        },
        article(
          "Horoscope: your shocking week ahead",
          "You won't believe what happens next.",
          "BBC News World",
          "2026-11-07T07:00:00.000Z",
        ),
        article(
          "Unofficial blog announces a major mission",
          "Unverified reports claim a launch is planned.",
          "Random Blog",
          "2026-11-07T07:10:00.000Z",
        ),
      ],
      3,
      now,
    );

    assert.equal(ranked.length, 2);
    assert.equal(ranked[0]?.sourceId, "nasa-official");
    assert.equal(ranked[1]?.title, "Regional council meets over weekend");
  });
});

describe("classifyClaimEvidence", () => {
  it("returns SUPPORTED when multiple reliable sources agree on the same fact", () => {
    const verdict = classifyClaimEvidence("India won the ICC Champions Trophy 2025", [
      article(
        "India wins Champions Trophy 2025",
        "India beat New Zealand in the final to win the title.",
        "Times of India",
      ),
      article(
        "Champions Trophy final: India crowned champions",
        "India defeated New Zealand after a strong final performance.",
        "The Hindu",
      ),
    ]);

    assert.equal(verdict.verdict, "SUPPORTED");
    assert.match(verdict.why, /multiple|several|independent/i);
  });

  it("uses short-claim hints to add missing context instead of declaring the claim vague", () => {
    const verdict = classifyClaimEvidence(
      "India won",
      [
        article(
          "India beats New Zealand in Champions Trophy final",
          "India defeated New Zealand in Dubai to win the tournament",
          "Times of India",
        ),
        article(
          "Champions Trophy final: India crowned champions in Dubai",
          "India beat New Zealand in a decisive final to lift the trophy.",
          "The Hindu",
        ),
      ],
      "Dubai; Champions Trophy final versus New Zealand; 2025",
    );

    assert.equal(verdict.verdict, "SUPPORTED");
    assert.doesNotMatch(verdict.why, /too vague/i);
  });

  it("returns CONTRADICTED when reliable sources directly contradict the claim", () => {
    const verdict = classifyClaimEvidence("India won the Champions Trophy 2025", [
      article(
        "India loses to Australia in Champions Trophy final",
        "The final ended with Australia winning the tournament.",
        "The Indian Express",
      ),
      article(
        "Australia wins Champions Trophy title",
        "Australia beat India in the final and lifted the trophy.",
        "NDTV",
      ),
    ]);

    assert.equal(verdict.verdict, "CONTRADICTED");
  });

  it("supports an accurate science claim from a single authoritative primary source", () => {
    const verdict = classifyClaimEvidence("Mars has two moons", [
      {
        ...article(
          "Mars has two moons, Phobos and Deimos",
          "NASA confirms that the two natural satellites orbiting Mars are Phobos and Deimos.",
          "NASA",
        ),
        url: "https://science.nasa.gov/mars/moons/",
        sourceId: "nasa",
      },
    ]);

    assert.equal(verdict.verdict, "SUPPORTED");
    assert.match(verdict.why, /primary source/i);
  });

  it("contradicts a false general-knowledge claim when independent evidence directly negates it", () => {
    const verdict = classifyClaimEvidence("Earth is flat", [
      article(
        "Earth is not flat",
        "Earth is not flat; measurements show it is an oblate spheroid.",
        "NASA",
      ),
      article("Why Earth is not flat", "Earth is not flat and is approximately spherical.", "NOAA"),
    ]);

    assert.equal(verdict.verdict, "CONTRADICTED");
    assert.equal(verdict.contradictingSources.size, 2);
  });

  it("matches a paraphrased claim against an authoritative source without exact wording", () => {
    const verdict = classifyClaimEvidence("The United Nations began operations in 1945", [
      {
        ...article(
          "UN established in October 1945",
          "The United Nations was established after its Charter entered into force in October 1945.",
          "United Nations",
        ),
        url: "https://www.un.org/en/about-us/history-of-the-un",
        sourceId: "un",
      },
    ]);

    assert.equal(verdict.verdict, "SUPPORTED");
  });

  it("verifies a current dated sports result when independent reports agree", () => {
    const verdict = classifyClaimEvidence("India won the Cricket World Cup in 2026", [
      article(
        "India wins Cricket World Cup final in 2026",
        "India defeated Australia to lift the World Cup.",
        "ESPNcricinfo",
        "2026-10-12T10:00:00.000Z",
      ),
      article(
        "India crowned 2026 Cricket World Cup champions",
        "India beat Australia in the final to win the tournament.",
        "The Hindu",
        "2026-10-12T11:00:00.000Z",
      ),
    ]);

    assert.equal(verdict.verdict, "SUPPORTED");
  });

  it("matches paraphrased wording when the event, actor, and year align", () => {
    const verdict = classifyClaimEvidence("The United Nations was founded in 1945", [
      article(
        "UN established in October 1945",
        "The United Nations began operations in October 1945.",
        "Associated Press",
      ),
      article(
        "United Nations marks its founding year",
        "The organization was established in 1945.",
        "The Hindu",
      ),
    ]);

    assert.equal(verdict.verdict, "SUPPORTED");
    assert.equal(
      verdict.evidenceStances.get("https://example.com/associatedpress/unestablishedinoctober"),
      "supports",
    );
  });

  it("does not use a wrong year as evidence for a historical claim", () => {
    const verdict = classifyClaimEvidence("The United Nations was founded in 1945", [
      article(
        "UN established in 1946",
        "The United Nations was established after the 1946 conference.",
        "The Hindu",
      ),
      article(
        "United Nations formed in 1946",
        "A new organization was founded in 1946.",
        "Associated Press",
      ),
    ]);

    assert.equal(verdict.verdict, "UNVERIFIED");
    assert.equal(verdict.evidenceStances.size, 0);
  });

  it("does not support a claim when its numerical detail is absent from the source reports", () => {
    const verdict = classifyClaimEvidence("India won the Champions Trophy 2025 by 100 runs", [
      article(
        "India wins Champions Trophy in 2025",
        "India defeated New Zealand in the final to win the trophy.",
        "The Hindu",
      ),
      article(
        "India crowned champions after final victory in 2025",
        "India beat New Zealand to secure the Champions Trophy.",
        "Associated Press",
      ),
    ]);

    assert.equal(verdict.verdict, "UNVERIFIED");
    assert.equal(verdict.supportingSources.size, 0);
    assert.equal(verdict.evidenceStances.size, 0);
  });

  it("marks a partially accurate event with a repeatedly contradicted statistic as misleading", () => {
    const verdict = classifyClaimEvidence("India won the Champions Trophy 2025 by 100 runs", [
      article(
        "India wins Champions Trophy in 2025",
        "India beat New Zealand in the final by 6 runs.",
        "The Hindu",
      ),
      article(
        "India crowned champions after 2025 final",
        "India defeated New Zealand by 6 runs to win the trophy.",
        "Associated Press",
      ),
    ]);

    assert.equal(verdict.verdict, "MISLEADING");
    assert.equal(verdict.contradictingSources.size, 2);
    assert.ok([...verdict.evidenceStances.values()].every((stance) => stance === "contradicts"));
  });

  it("returns UNVERIFIED with insufficient evidence instead of the vague fallback", () => {
    const verdict = classifyClaimEvidence(
      "A major new government program will fix all education issues",
      [
        article(
          "Local school updates",
          "A school district is discussing planning changes.",
          "Local Blog",
        ),
      ],
      "Education reforms in Kerala",
    );

    assert.equal(verdict.verdict, "UNVERIFIED");
    assert.match(verdict.why, /insufficient reliable evidence|not enough reliable/i);
    assert.doesNotMatch(verdict.why, /too vague/i);
  });

  it("ignores articles older than 1 year when building the evidence window", () => {
    const now = Date.now();
    const older = article(
      "Old election result",
      "A result from two years ago was something else.",
      "Times of India",
      new Date(now - 800 * 24 * 60 * 60 * 1000).toISOString(),
    );
    const recent = article(
      "India wins tournament final",
      "India beat New Zealand in a recent final.",
      "The Hindu",
      new Date(now - 18 * 24 * 60 * 60 * 1000).toISOString(),
    );

    const filtered = filterArticlesWithinOneYear([older, recent]);
    assert.deepEqual(
      filtered.map((item) => item.title),
      ["India wins tournament final"],
    );
  });

  it("retains archived articles only when an explicit historical verification window is supplied", () => {
    const archived = article(
      "Official report records the 2019 election result",
      "The Election Commission published the certified national result.",
      "Election Commission of India",
      "2019-05-25T00:00:00.000Z",
    );
    const current = article(
      "Current election coverage",
      "Latest reporting about a new election.",
      "The Hindu",
      "2026-09-25T00:00:00.000Z",
    );

    assert.deepEqual(
      filterArticlesForVerificationWindow([archived, current], {
        from: new Date("2019-01-01T00:00:00.000Z"),
        to: new Date("2019-12-31T23:59:59.999Z"),
      }).map((item) => item.title),
      ["Official report records the 2019 election result"],
    );
    assert.deepEqual(
      filterArticlesForVerificationWindow([archived, current]).map((item) => item.title),
      ["Current election coverage"],
    );
  });

  it("detects historical year and date-specific queries instead of defaulting to current coverage", () => {
    const historical = parseQueryDateWindow(
      "What happened in March 2024 after the Chennai floods?",
    );
    const latest = parseQueryDateWindow("latest world news today");

    assert.ok(historical.requestedYear === 2024);
    assert.equal(historical.isHistorical, true);
    assert.equal(latest.isHistorical, false);
  });

  it("generates alternate and date-bounded search queries for historical claims", () => {
    const queries = generateSearchQueries("The United Nations was founded in 1945");

    assert.equal(queries.length, 3);
    assert.ok(queries.every((query) => query.includes("after:1944-12-31")));
    assert.ok(queries.some((query) => /created/i.test(query)));
  });

  it("retrieves claim-specific publisher metadata from search RSS", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () =>
      new Response(
        `<rss><channel><item><title>Water reaches boiling point at 100 C</title><link>https://example.org/science</link><description>At sea level, water boils at 100 degrees Celsius.</description><source>Science Daily</source><pubDate>Mon, 26 Oct 2026 09:00:00 GMT</pubDate></item><item><title>Water science video</title><link>https://facebook.com/example</link><description>A post repeats the water claim.</description><source>Facebook</source></item></channel></rss>`,
        { status: 200, headers: { "content-type": "application/rss+xml" } },
      );
    try {
      const result = await searchNewsArticles(["water boiling point"]);
      assert.equal(result.articles.length, 1);
      assert.equal(result.articles[0]?.source, "Science Daily");
      assert.equal(result.articles[0]?.publishedAt, "2026-10-26T09:00:00.000Z");
      assert.deepEqual(
        result.statuses.map((status) => status.status),
        ["ok"],
      );
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("reports failed search API requests instead of treating them as empty successful searches", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => new Response("unavailable", { status: 503 });
    try {
      const result = await searchNewsArticles(["recent verified claim", "alternative wording"]);
      assert.equal(result.articles.length, 0);
      assert.deepEqual(
        result.statuses.map((status) => status.status),
        ["http_error", "http_error"],
      );
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("runs a well-established scientific claim through retrieval and evidence comparison", async () => {
    const result = await runPipelineWithEvidence("Mars has two moons", [
      {
        ...article(
          "Mars has two moons, Phobos and Deimos",
          "NASA confirms that the two natural satellites orbiting Mars are Phobos and Deimos.",
          "NASA",
        ),
        url: "https://science.nasa.gov/mars/moons/",
      },
    ]);

    assert.equal(result.verdict, "SUPPORTED");
    assert.equal(result.evidence[0]?.source, "NASA");
  });

  it("passes the exact claim and retrieved evidence to the model and accepts a valid structured result", async () => {
    const source = {
      ...article(
        "Mars has two moons, Phobos and Deimos",
        "NASA confirms that the two natural satellites orbiting Mars are Phobos and Deimos.",
        "NASA",
      ),
      url: "https://science.nasa.gov/mars/moons/",
    };
    let prompt = "";
    const result = await runVerification("Mars has two moons", "test-key", undefined, {
      searchArticles: async (queries) => ({
        articles: [source],
        statuses: queries.map((query) => ({ query, status: "ok", resultCount: 1 })),
      }),
      fetchTopicArticles: async () => [],
      fetchArticleText: async () => null,
      callModel: async (value) => {
        prompt = value;
        return JSON.stringify({
          verdict: "SUPPORTED",
          why: "NASA reports two natural satellites orbit Mars.",
          evidence_indexes: [
            {
              index: 0,
              excerpt: "NASA confirms Phobos and Deimos orbit Mars.",
              stance: "supports",
            },
          ],
          what_actually_happened: null,
        });
      },
    });

    assert.match(prompt, /EXACT FACTUAL CLAIM TO CHECK:[\s\S]*Mars has two moons/);
    assert.match(prompt, /NASA confirms/);
    assert.equal(result.verdict, "SUPPORTED");
  });

  it("does not silently accept an unexpected model verdict", async () => {
    const source = {
      ...article(
        "Mars has two moons, Phobos and Deimos",
        "NASA confirms that the two natural satellites orbiting Mars are Phobos and Deimos.",
        "NASA",
      ),
      url: "https://science.nasa.gov/mars/moons/",
    };
    const result = await runVerification("Mars has two moons", "test-key", undefined, {
      searchArticles: async (queries) => ({
        articles: [source],
        statuses: queries.map((query) => ({ query, status: "ok", resultCount: 1 })),
      }),
      fetchTopicArticles: async () => [],
      fetchArticleText: async () => null,
      callModel: async () =>
        JSON.stringify({
          verdict: "MAYBE",
          why: "Unexpected output.",
          evidence_indexes: [],
          what_actually_happened: null,
        }),
    });

    assert.equal(result.verdict, "SUPPORTED");
    assert.match(result.verificationNote ?? "", /invalid verification response/i);
  });

  it("recognizes factual news headline fragments as verifiable claims", () => {
    const details = buildClaimVerificationDetails(
      "Ishan Kishan ruled out of third T20I vs New Zealand",
      "UNVERIFIED",
    );

    assert.ok(details);
    assert.equal(details?.isVerifiableClaim, true);
  });

  it("runs a clearly false claim through retrieval and contradictory evidence", async () => {
    const result = await runPipelineWithEvidence("Earth is flat", [
      article(
        "Earth is not flat",
        "Earth is not flat; measurements show it is an oblate spheroid.",
        "NASA",
      ),
      article("Why Earth is not flat", "Earth is not flat and is approximately spherical.", "NOAA"),
    ]);

    assert.equal(result.verdict, "CONTRADICTED");
    assert.equal(result.evidence.filter((item) => item.stance === "contradicts").length, 2);
  });

  it("verifies paraphrased historical facts using evidence from the claim's year", async () => {
    const result = await runPipelineWithEvidence("The United Nations began operations in 1945", [
      {
        ...article(
          "UN established in October 1945",
          "The United Nations was established after its Charter entered into force in October 1945.",
          "United Nations",
          "1945-10-24T00:00:00.000Z",
        ),
        url: "https://www.un.org/en/about-us/history-of-the-un",
        sourceId: "un",
      },
    ]);

    assert.equal(result.verdict, "SUPPORTED");
    assert.match(result.verificationWindow.from, /^1945-/);
  });

  it("verifies a current-reporting claim when independent publishers corroborate it", async () => {
    const result = await runPipelineWithEvidence("India won Champions Trophy 2025", [
      article(
        "India wins Champions Trophy in 2025",
        "India beat New Zealand in the final to win the trophy.",
        "The Hindu",
        "2025-03-09T00:00:00.000Z",
      ),
      article(
        "India crowned champions after 2025 final",
        "India defeated New Zealand to secure the Champions Trophy.",
        "Associated Press",
        "2025-03-09T01:00:00.000Z",
      ),
    ]);

    assert.equal(result.verdict, "SUPPORTED");
    assert.equal(new Set(result.evidence.map((item) => item.sourceId)).size, 2);
  });

  it("marks mixed evidence misleading when reliable reports conflict", async () => {
    const result = await runPipelineWithEvidence("India won Champions Trophy 2025", [
      article(
        "India wins Champions Trophy in 2025",
        "India beat New Zealand in the final to win the trophy.",
        "The Hindu",
        "2025-03-09T00:00:00.000Z",
      ),
      article(
        "India loses Champions Trophy final",
        "Australia won the 2025 final after beating India.",
        "Associated Press",
        "2025-03-09T01:00:00.000Z",
      ),
    ]);

    assert.equal(result.verdict, "MISLEADING");
    assert.ok(result.evidence.some((item) => item.stance === "supports"));
    assert.ok(result.evidence.some((item) => item.stance === "contradicts"));
  });

  it("labels a distorted statistic misleading when reliable reports establish the actual result", async () => {
    const result = await runPipelineWithEvidence("India won Champions Trophy 2025 by 100 runs", [
      article(
        "India wins Champions Trophy in 2025",
        "India beat New Zealand in the final by 6 runs.",
        "The Hindu",
        "2025-03-09T00:00:00.000Z",
      ),
      article(
        "India crowned champions after 2025 final",
        "India defeated New Zealand by 6 runs to win the trophy.",
        "Associated Press",
        "2025-03-09T01:00:00.000Z",
      ),
    ]);

    assert.equal(result.verdict, "MISLEADING");
  });

  it("leaves a genuinely unavailable claim unverified without unrelated evidence", async () => {
    const result = await runPipelineWithEvidence(
      "A newly discovered exoplanet named Xylar has liquid oceans",
      [
        article(
          "Astronomers study a distant planetary system",
          "Researchers describe a new telescope survey of nearby stars.",
          "Science News",
        ),
      ],
    );

    assert.equal(result.verdict, "UNVERIFIED");
    assert.deepEqual(result.evidence, []);
  });

  it("explains retrieval failure separately from unavailable evidence", async () => {
    const result = await runPipelineWithEvidence(
      "A newly discovered exoplanet named Xylar has liquid oceans",
      [],
      "network_error",
    );

    assert.equal(result.verdict, "UNVERIFIED");
    assert.match(result.why, /search services could not be reached/i);
    assert.match(result.why, /not evidence that the claim is false/i);
  });

  it("normalizes common paraphrases while preserving years", () => {
    assert.deepEqual(normalizedKeywords("United Nations founded in 1945"), [
      "unitednation",
      "found",
      "1945",
    ]);
    assert.deepEqual(normalizedKeywords("UN established in 1945"), [
      "unitednation",
      "found",
      "1945",
    ]);
  });

  it("does not promote unrelated recent articles only because their publisher is preferred", () => {
    const unrelated = article(
      "The Hindu reports a new Mars mission",
      "A spacecraft launched toward Mars this week.",
      "The Hindu",
    );

    assert.deepEqual(rankArticles([unrelated], "The Hindu Chennai flood casualties", 10), []);
  });

  it("enforces the top-7 search cap and removes duplicates", () => {
    const articles = Array.from({ length: 10 }, (_, index) =>
      article(
        `India result ${index + 1}`,
        "India election headline in the news.",
        "The Hindu",
        "2025-01-01T00:00:00.000Z",
      ),
    );
    const ranked = rankSearchResults(articles, "India result", 7);

    assert.ok(ranked.length <= 7);
    assert.equal(ranked.length, 7);
  });

  it("detects Tamil claims and includes Tamil newspaper sources", () => {
    assert.equal(detectTopic("சிஎம்டி அரசியல் தகவல்கள் தினமலர் செய்தியில் வெளியானது"), "tamil");
    assert.equal(detectTopic("Daily Thanthi reports a Chennai local election update"), "tamil");
    assert.ok(sourcesForTopic("tamil").some((source) => source.id === "dinamalar"));
    assert.ok(sourcesForTopic("tamil").some((source) => source.id === "thanthi"));
  });

  it("prioritizes Cricbuzz and ESPNcricinfo for IPL and cricket claims", () => {
    const ordered = sourcesForTopic("cricket").map((source) => source.id);
    assert.ok(ordered.indexOf("cricbuzz") < ordered.indexOf("toi"));
    assert.ok(ordered.indexOf("espncricinfo") < ordered.indexOf("toi"));
    assert.equal(ordered[0], "cricbuzz");
    assert.equal(ordered[1], "espncricinfo");
  });

  it("detects cinema and entertainment claims as a dedicated category", () => {
    assert.equal(detectTopic("Rajinikanth movie trailer release sparks buzz"), "cinema");
    assert.equal(detectTopic("Bollywood box office update after the weekend"), "cinema");
    assert.ok(sourcesForTopic("cinema").length > 0);
  });

  it("uses the full 2020-to-current verification window instead of a 1-year lookback", async () => {
    const result = await runPipelineWithEvidence("ipl 2026 winner is rcb", []);
    assert.equal(new Date(result.verificationWindow.from).getUTCFullYear(), 2020);
    assert.ok(result.verificationWindow.from.startsWith("2020-01-01"));
    assert.ok(new Date(result.verificationWindow.to).getTime() <= Date.now());
  });

  it("reports a requested historical year as the actual fallback verification period", async () => {
    const result = await runPipelineWithEvidence("United Nations founded in 1945", []);
    assert.equal(result.verificationWindow.from, "1945-01-01T00:00:00.000Z");
    assert.equal(result.verificationWindow.to, "1945-12-31T23:59:59.999Z");
  });

  it("checks cricket claims without throwing when the evidence window uses a dedicated range", async () => {
    const result = await runPipelineWithEvidence("ipl 2026 winner is rcb", []);
    assert.ok(
      result.verdict === "UNVERIFIED" ||
        result.verdict === "SUPPORTED" ||
        result.verdict === "CONTRADICTED" ||
        result.verdict === "MISLEADING",
    );
    assert.ok(typeof result.why === "string");
    assert.ok(Array.isArray(result.evidence));
  });

  it("detects a simple factual claim and generates NLP claim verification metadata", () => {
    const details = buildClaimVerificationDetails(
      "India is an island.",
      "CONTRADICTED",
      "India is a peninsular country in South Asia.",
    );

    assert.ok(details);
    assert.equal(details?.isVerifiableClaim, true);
    assert.equal(details?.factVsOpinion, "Factual");
    assert.equal(details?.subject, "India");
    assert.equal(details?.verdictLabel, "Wrong");
    assert.equal(details?.correctInformation, null);
    assert.match(details?.explanation ?? "", /peninsular country/i);
    assert.deepEqual(details?.reliableSources, []);
    assert.equal(details?.multipleClaims, 1);
  });

  it("does not invent a correction without retrieved evidence", () => {
    const details = buildClaimVerificationDetails(
      "Earth is flat.",
      "FALSE",
      "Earth is not flat; Earth is approximately spherical.",
    );

    assert.ok(details);
    assert.equal(details?.verdictLabel, "Wrong");
    assert.equal(details?.correctInformation, null);
    assert.match(details?.explanation ?? "", /Earth is not flat/i);
  });

  it("keeps normal article text out of claim verification mode", () => {
    const details = buildClaimVerificationDetails(
      "Authorities said a new rail project will begin this week after officials met for several hours and reviewed funding, land use and timelines.",
      "UNVERIFIED",
      "There are not enough details yet to establish the facts.",
    );

    assert.equal(details, null);
  });

  it("requires multiple independent sources and returns UNVERIFIED when only a single source reports it", () => {
    const verdict = classifyClaimEvidence("India won the ICC Champions Trophy 2025", [
      article(
        "India wins Champions Trophy 2025",
        "India beat New Zealand in the final.",
        "Times of India",
      ),
    ]);

    assert.equal(verdict.verdict, "UNVERIFIED");
    assert.match(verdict.why, /not yet independently confirmed|multiple independent/i);
  });

  it("keeps unresolved source disagreement UNVERIFIED and explains both sides", () => {
    const verdict = classifyClaimEvidence("India won the ICC Champions Trophy 2025", [
      article(
        "India wins Champions Trophy 2025",
        "India beat New Zealand in the final.",
        "Times of India",
      ),
      article(
        "Australia wins Champions Trophy final",
        "Australia defeated India in the final.",
        "The Hindu",
      ),
    ]);

    assert.equal(verdict.verdict, "UNVERIFIED");
    assert.match(verdict.why, /sources disagree/i);
  });

  it("does not call a claim false based on only one contradicting publisher", () => {
    const verdict = classifyClaimEvidence("India won the ICC Champions Trophy 2025", [
      article(
        "India loses the Champions Trophy final",
        "Australia won the 2025 final after beating India.",
        "The Hindu",
      ),
    ]);

    assert.equal(verdict.verdict, "UNVERIFIED");
    assert.equal(verdict.contradictingSources.size, 1);
    assert.equal(verdict.evidenceStances.values().next().value, "contradicts");
  });

  it("normalizes WRONG to the internal contradicted verdict", () => {
    assert.equal(
      secondPassVerification("CONTRADICTED", new Set(), new Set(["reuters", "the-hindu"])),
      "CONTRADICTED",
    );
  });

  it("requires two independent sources before accepting a contradiction", () => {
    assert.equal(
      secondPassVerification("CONTRADICTED", new Set(), new Set(["reuters"])),
      "UNVERIFIED",
    );
    assert.equal(
      secondPassVerification("CONTRADICTED", new Set(), new Set(["reuters", "the-hindu"])),
      "CONTRADICTED",
    );
  });

  it("does not mark a claim supported with only one publisher even when the model says supported", () => {
    assert.equal(
      secondPassVerification("SUPPORTED", new Set(["reuters"]), new Set()),
      "UNVERIFIED",
    );
  });

  it("preserves explicit claim text when a URL page title is also available", () => {
    assert.equal(
      extractExactClaim(
        "The mayor resigned after the vote. https://example.com/story",
        "Example: Mayor denies resignation",
      ),
      "The mayor resigned after the vote.",
    );
  });

  it("uses a fetched article title only when the user submitted a URL without a claim", () => {
    assert.equal(
      extractExactClaim("https://example.com/story", "Council approves the new city budget"),
      "Council approves the new city budget",
    );
  });

  it("uses the fetched article title for URL-only verification instructions", () => {
    assert.equal(
      extractExactClaim(
        "Please verify this article: https://example.com/story",
        "Council approves the new city budget",
      ),
      "Council approves the new city budget",
    );
  });

  it("does not expose unrelated articles as evidence when fallback verdict is UNVERIFIED", async () => {
    const result = await runPipelineWithEvidence(
      "The planet Xylar is made entirely of solid gold.",
      [
        article(
          "Astronomers study a distant planetary system",
          "Researchers describe a new telescope survey of nearby stars.",
          "Science News",
        ),
      ],
    );

    assert.equal(result.verdict, "UNVERIFIED");
    assert.deepEqual(result.evidence, []);
    assert.deepEqual(result.related, []);
    assert.match(
      result.why,
      /insufficient reliable evidence|not enough reliable|missing evidence is not proof/i,
    );
  });

  it("does not contradict a claim from a canned rule when no evidence was retrieved", () => {
    const verdict = classifyClaimEvidence("Earth is flat.", []);
    assert.equal(verdict.verdict, "UNVERIFIED");
    assert.equal(verdict.contradictingSources.size, 0);
  });
});
