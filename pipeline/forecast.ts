// Forecast pipeline: backtests the Holt model on the last four quarters, forecasts 2025 to 2026,
// and writes public/data/forecast.json. Run with: npx tsx pipeline/forecast.ts
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { readTable } from "./csv.js";
import { mean, sd } from "./stats.js";
import { holtForecast, fitBest, round } from "./holt.js";
import type { DateRow, PerfRow } from "./types.js";

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = join(here, "..");
const DATA = join(ROOT, "data");
const PUBLIC = join(ROOT, "public", "data");

const dates = readTable<DateRow>(join(DATA, "date.csv"));
const perf = readTable<PerfRow>(join(DATA, "fact_health_performance.csv"));
const quarterOf = new Map(dates.map((d) => [d.date_id, d.year_quarter]));

// Network mean elective wait per quarter (each region counts equally).
const byQuarter = new Map<string, number[]>();
for (const r of perf) {
  const q = quarterOf.get(r.date_id);
  if (!q) throw new Error(`Unknown date_id ${r.date_id}`);
  byQuarter.set(q, [...(byQuarter.get(q) ?? []), r.elective_wait_weeks]);
}
const quarters = [...byQuarter.keys()].sort();
if (quarters.length !== 28) throw new Error(`Expected 28 quarters, found ${quarters.length}`);
const y = quarters.map((q) => mean(byQuarter.get(q)!));

// 1. Backtest: fit on 2018 Q1 to 2023 Q4, predict 2024 Q1 to Q4.
const H = 4;
const trainY = y.slice(0, -H);
const testY = y.slice(-H);
const holdQ = quarters.slice(-H);
const bt = fitBest(trainY);
const modelPred = [1, 2, 3, 4].map((h) => holtForecast(bt.fit, h));
const naiveValue = trainY[trainY.length - 1];
const naivePred = [naiveValue, naiveValue, naiveValue, naiveValue];
const mae = (pred: number[]) => mean(testY.map((a, i) => Math.abs(a - pred[i])));
const maeModel = round(mae(modelPred));
const maeNaive = round(mae(naivePred));

// 2. Final fit on all 28 quarters and an eight-quarter forecast.
const full = fitBest(y);
const sigma = sd(full.fit.resid, 1);
const futureQ = Array.from({ length: 8 }, (_, i) => `${2025 + Math.floor(i / 4)} Q${(i % 4) + 1}`);
const forecast = futureQ.map((quarter, i) => {
  const h = i + 1;
  const v = holtForecast(full.fit, h);
  const half = 1.96 * sigma * Math.sqrt(h);
  return { quarter, value: round(v), lower: round(v - half), upper: round(v + half) };
});

// 3. Impact estimate: beds freed per 1,000 people in the top ten regions, turned into bed-days per year.
const dataJson = JSON.parse(readFileSync(join(PUBLIC, "data.json"), "utf8"));
const scenarios = dataJson.scenarios as { freed_10_per_1000_pop: number }[];
const top10 = [...scenarios].sort((a, b) => b.freed_10_per_1000_pop - a.freed_10_per_1000_pop).slice(0, 10);
const bedsPer1000 = round(mean(top10.map((r) => r.freed_10_per_1000_pop)), 2);

const out = {
  meta: {
    synthetic: true,
    generated_at: new Date().toISOString(),
    model: "Holt linear trend (double exponential smoothing), network mean elective wait",
    alpha: full.alpha,
    beta: full.beta,
    horizon_quarters: 8,
    interval: "Approximate 95% band: 1.96 x residual SD x sqrt(horizon). Assumes independent errors, which is optimistic.",
  },
  history: quarters.map((q, i) => ({ quarter: q, actual: round(y[i]) })),
  forecast,
  backtest: {
    holdout_quarters: holdQ,
    actual: testY.map((v) => round(v)),
    model: modelPred.map((v) => round(v)),
    naive: naivePred.map((v) => round(v)),
    mae_model: maeModel,
    mae_naive: maeNaive,
    model_beats_baseline: maeModel < maeNaive,
  },
  impact: {
    top10_beds_freed_per_1000_people: bedsPer1000,
    bed_days_per_1000_people_per_year: round(bedsPer1000 * 365, 0),
    scenario_cut_pct: 10,
    caveat: "Assumes freed beds stay freed all year. ICU occupancy stands in for all-bed occupancy.",
  },
};

mkdirSync(PUBLIC, { recursive: true });
writeFileSync(join(PUBLIC, "forecast.json"), JSON.stringify(out));
console.log(`Wrote ${join(PUBLIC, "forecast.json")}`);
console.log(`Backtest MAE: model ${maeModel} weeks, last-value baseline ${maeNaive} weeks`);
console.log(`Model beats baseline: ${maeModel < maeNaive}`);
console.log(`Parameters: alpha ${full.alpha}, beta ${full.beta}`);