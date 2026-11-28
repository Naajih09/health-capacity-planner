// Holt's linear trend method (double exponential smoothing) and a grid search for its smoothing parameters.
import { mean } from "./stats.js";

export interface HoltFit {
  level: number;
  trend: number;
  resid: number[]; // one-step-ahead forecast errors over the fitting window
}

export function holtFit(y: number[], alpha: number, beta: number): HoltFit {
  let level = y[0];
  let trend = y[1] - y[0];
  const resid: number[] = [];
  for (let t = 1; t < y.length; t++) {
    const pred = level + trend;
    resid.push(y[t] - pred);
    const newLevel = alpha * y[t] + (1 - alpha) * (level + trend);
    trend = beta * (newLevel - level) + (1 - beta) * trend;
    level = newLevel;
  }
  return { level, trend, resid };
}

export function holtForecast(fit: HoltFit, h: number): number {
  return fit.level + h * fit.trend;
}

// Chooses alpha and beta on a 0.05 grid by minimising one-step squared error.
export function fitBest(y: number[]): { alpha: number; beta: number; fit: HoltFit } {
  let best: { alpha: number; beta: number; fit: HoltFit; sse: number } | null = null;
  for (let i = 1; i <= 99; i++) {
    for (let j = 1; j <= 99; j++) {
      const alpha = round(i * 0.01, 2);
      const beta = round(j * 0.01, 2);
      const fit = holtFit(y, alpha, beta);
      const sse = fit.resid.reduce((s, r) => s + r * r, 0);
      if (best === null || sse < best.sse) best = { alpha, beta, fit, sse };
    }
  }
  if (best === null) throw new Error("No fit");
  return { alpha: best.alpha, beta: best.beta, fit: best.fit };
}

export function round(x: number, dp = 2): number {
  const f = 10 ** dp;
  return Math.round(x * f) / f;
}

export { mean };