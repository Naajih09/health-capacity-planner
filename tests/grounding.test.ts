import { describe, it, expect } from "vitest";
import { isGrounded, unsupportedNumbers } from "../src/lib/grounding";

const facts = { gap: 7.81, current_wait: 15.49, priority_rank: 1, strain: 0.46, beds: 961149, years: 2024 };

describe("grounding check", () => {
  it("accepts digits that appear in the facts", () => {
    expect(isGrounded("Its gap is 7.81 weeks, with current waits of 15.49.", facts)).toBe(true);
  });
  it("accepts rounding to fewer decimals", () => {
    expect(isGrounded("Current waits are about 15.5 weeks.", facts)).toBe(true);
  });
  it("accepts years", () => {
    expect(isGrounded("Between 2023 and 2024.", facts)).toBe(true);
  });
  it("rejects a digit the facts do not contain", () => {
    expect(unsupportedNumbers("The gap is 9.9 weeks.", facts)).toEqual(["9.9"]);
  });
  it("rejects an invented percentage written in words", () => {
    expect(isGrounded("A recovery of eighty-five percent against baseline.", facts)).toBe(false);
  });
  it("rejects a wrong rank written as a word", () => {
    expect(isGrounded("France ranks second among the regions.", facts)).toBe(false);
  });
  it("accepts the correct rank written as a word", () => {
    expect(isGrounded("France ranks first among the regions.", facts)).toBe(true);
  });
  it("ignores ordinary words that are not numbers", () => {
    expect(isGrounded("Synthetic data. The strain is high and the priority is clear.", facts)).toBe(true);
  });
});