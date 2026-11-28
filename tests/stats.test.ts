import { describe, it, expect } from "vitest";
import { mean, sd, quantile, zscores, ols } from "../pipeline/stats";

describe("stats", () => {
  it("z-scores have mean 0 and population SD 1", () => {
    const z = zscores([1, 2, 3, 4, 5, 10]);
    expect(mean(z)).toBeCloseTo(0, 10);
    expect(sd(z, 0)).toBeCloseTo(1, 10);
  });

  it("sample SD uses n-1", () => {
    expect(sd([2, 4, 4, 4, 5, 5, 7, 9], 0)).toBeCloseTo(2, 10);
    expect(sd([2, 4, 4, 4, 5, 5, 7, 9], 1)).toBeCloseTo(2.138, 3);
  });

  it("quantile matches pandas type 7 on a small example", () => {
    expect(quantile([1, 2, 3, 4], 0.75)).toBeCloseTo(3.25, 10);
  });

  it("OLS recovers an exact linear relationship", () => {
    const X = [[1, 1, 2], [1, 2, 1], [1, 3, 5], [1, 4, 3], [1, 5, 8]];
    const y = X.map((r) => 2 + 3 * r[1] - 1 * r[2]);
    const b = ols(X, y);
    expect(b[0]).toBeCloseTo(2, 8);
    expect(b[1]).toBeCloseTo(3, 8);
    expect(b[2]).toBeCloseTo(-1, 8);
  });
});

describe("capacity arithmetic", () => {
  it("matches the worked example in the technical spec", () => {
    const population_thousands = 1000;
    const beds_per_1000 = 3.0;
    const icu = 80;
    const beds = population_thousands * beds_per_1000;
    const occupied = (beds * icu) / 100;
    expect(beds).toBe(3000);
    expect(occupied).toBe(2400);
    expect(occupied * 0.1).toBeCloseTo(240, 10);
  });
});
