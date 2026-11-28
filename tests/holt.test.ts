import { describe, it, expect } from "vitest";
import { holtFit, holtForecast, fitBest } from "../pipeline/holt";

describe("Holt linear model", () => {
  it("forecasts a constant series as that constant", () => {
    const y = Array(10).fill(5);
    const fit = fitBest(y).fit;
    expect(holtForecast(fit, 1)).toBeCloseTo(5, 6);
    expect(holtForecast(fit, 4)).toBeCloseTo(5, 6);
  });

  it("continues an exact straight line", () => {
    const y = Array.from({ length: 10 }, (_, i) => 2 + 3 * i);
    const fit = holtFit(y, 0.8, 0.8);
    expect(holtForecast(fit, 1)).toBeCloseTo(2 + 3 * 10, 6);
  });
});