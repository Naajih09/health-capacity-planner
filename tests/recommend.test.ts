import { describe, it, expect } from "vitest";
import { passesChecks, type Recommendation } from "../src/lib/recommend";

const good: Recommendation = {
  id: "x", action: "a", metric: "m", group: "g", evidence: 1, evidenceLabel: "l", caveat: "c",
};

describe("recommendation checks", () => {
  it("passes a complete recommendation", () => {
    expect(passesChecks(good)).toBe(true);
  });
  it("fails when the caveat is missing", () => {
    expect(passesChecks({ ...good, caveat: "  " })).toBe(false);
  });
  it("fails when evidence is not finite", () => {
    expect(passesChecks({ ...good, evidence: NaN })).toBe(false);
  });
  it("fails when the metric is missing", () => {
    expect(passesChecks({ ...good, metric: "" })).toBe(false);
  });
});