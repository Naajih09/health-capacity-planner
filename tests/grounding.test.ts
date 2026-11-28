import { describe, it, expect } from "vitest";
import { isGrounded, unsupportedNumbers } from "../src/lib/grounding";

const facts = { gap: 7.81, current_wait: 15.49, country: "France", strain: 0.46, beds: 961149 };

describe("grounding check", () => {
  it("accepts numbers that appear in the facts", () => {
    expect(isGrounded("Its gap is 7.81 weeks, with current waits of 15.49.", facts)).toBe(true);
  });
  it("accepts rounding to fewer decimals", () => {
    expect(isGrounded("Current waits are about 15.5 weeks.", facts)).toBe(true);
  });
  it("accepts years and small counts", () => {
    expect(isGrounded("Between 2023 and 2024, across 3 quarters.", facts)).toBe(true);
  });
  it("rejects a number the facts do not contain", () => {
    expect(isGrounded("The gap is 9.9 weeks.", facts)).toBe(false);
    expect(unsupportedNumbers("The gap is 9.9 weeks.", facts)).toEqual(["9.9"]);
  });
  it("rejects a made-up figure hidden in prose", () => {
    expect(isGrounded("Roughly 40 percent of staff left.", facts)).toBe(false);
  });
});