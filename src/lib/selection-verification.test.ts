import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  detectHistoricalContext,
  splitIndependentClaims,
  type SelectionClaim,
} from "./selection-verification.ts";

describe("selection verification", () => {
  it("keeps independent claims as separate checks", () => {
    const claims = splitIndependentClaims(
      "India won the 2025 Champions Trophy. Australia hosted the final in Dubai.",
    );

    assert.deepEqual(claims, [
      "India won the 2025 Champions Trophy.",
      "Australia hosted the final in Dubai.",
    ]);
  });

  it("preserves the historical year and period from selected text", () => {
    const context = detectHistoricalContext("In March 2024, Chennai received 123 mm rainfall.");

    assert.equal(context.year, 2024);
    assert.equal(context.month, "March");
    assert.equal(context.isHistorical, true);
    assert.match(context.period, /2024/i);
  });

  it("returns a typed selected-claim payload without altering the text", () => {
    const claim: SelectionClaim = {
      id: "claim-1",
      text: "India won the 2025 Champions Trophy.",
      historicalContext: detectHistoricalContext("India won the 2025 Champions Trophy."),
    };

    assert.equal(claim.text, "India won the 2025 Champions Trophy.");
    assert.equal(claim.historicalContext.isHistorical, true);
    assert.equal(claim.historicalContext.year, 2025);
  });
});
