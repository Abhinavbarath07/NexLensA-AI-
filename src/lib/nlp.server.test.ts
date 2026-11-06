import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { verifyClaimWithNlp } from "./nlp.server.ts";
import type { Article } from "./types.ts";

function article(title: string, summary: string): Article {
  return {
    title,
    summary,
    source: "Test News",
    sourceId: "test-news",
    url: "https://example.com/report",
    publishedAt: "2026-10-01T00:00:00.000Z",
    image: null,
  };
}

describe("verifyClaimWithNlp", () => {
  it("supports a claim covered by a retrieved report", () => {
    const result = verifyClaimWithNlp("Mars has two moons", [
      article(
        "Mars has two moons, Phobos and Deimos",
        "NASA reports that Phobos and Deimos are the two natural satellites orbiting Mars.",
      ),
    ]);

    assert.equal(result.verdict, "SUPPORTED");
    assert.equal(result.evidence_indexes[0]?.stance, "supports");
  });

  it("contradicts a claim when a relevant report explicitly calls it false", () => {
    const result = verifyClaimWithNlp("The city airport is closed today", [
      article(
        "False rumor says the city airport is closed",
        "Officials say the claim that the city airport is closed today is false; the airport remains open.",
      ),
    ]);

    assert.equal(result.verdict, "CONTRADICTED");
    assert.equal(result.evidence_indexes[0]?.stance, "contradicts");
  });

  it("marks a materially different number as misleading", () => {
    const result = verifyClaimWithNlp("The bridge is 500 meters long", [
      article(
        "Bridge measures 400 meters",
        "The new bridge is 400 meters long, according to the transport department.",
      ),
    ]);

    assert.equal(result.verdict, "MISLEADING");
  });

  it("does not support a number that the report does not state", () => {
    const result = verifyClaimWithNlp("The bridge is 500 meters long", [
      article("New bridge opens", "The transport department opened the new bridge this week."),
    ]);

    assert.equal(result.verdict, "UNVERIFIED");
  });

  it("leaves an unsupported made-up claim unverified", () => {
    const result = verifyClaimWithNlp("A city on Mars opened the first underwater bank", [
      article(
        "Researchers publish new climate findings",
        "The report covers ocean temperatures and the effects of greenhouse gas emissions.",
      ),
    ]);

    assert.equal(result.verdict, "UNVERIFIED");
    assert.deepEqual(result.evidence_indexes, []);
  });

  it("matches Tamil keywords in retrieved reporting", () => {
    const result = verifyClaimWithNlp("சென்னை கனமழை அறிவிப்பு", [
      article("சென்னை கனமழை அறிவிப்பு", "சென்னை பகுதியில் கனமழை பெய்யும் என அறிவிப்பு வெளியானது."),
    ]);

    assert.equal(result.verdict, "SUPPORTED");
  });
});
