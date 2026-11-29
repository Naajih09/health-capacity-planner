// Computes the figures for the dashboard panels: disease trends by WHO region, efficiency-model fit
// (in-sample and 2024 holdout), priority sensitivity, and the length-of-stay headline.
// Writes public/data/extras.json. Run after build-data.ts: npx tsx pipeline/extras.ts
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { readTable } from "./csv.js";
import { mean, ols } from "./stats.js";
import { round } from "./holt.js";
import type { CountryRow, DateRow, PerfRow, WorkRow } from "./types.js";

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = join(here, "..");
const DATA = join(ROOT, "data");
const PUBLIC = join(ROOT, "public", "data");

const countries = readTable<CountryRow>(join(DATA, "country.csv"));
const dates = readTable<DateRow>(join(DATA, "date.csv"));
const perf = readTable<PerfRow>(join(DATA, "fact_health_performance.csv"));
const work = readTable<WorkRow>(join(DATA, "workforce.csv"));
const cById = new Map(countries.map((c) => [c.country_id, c]));
const yearOf = new Map(dates.map((d) => [d.date_id, d.year]));

const rows = perf.map((r) => ({
  country: cById.get(r.country_id)!.country_name,
  who: cById.get(r.country_id)!.who_region,
  year: yearOf.get(r.date_id)!,
  wait: r.elective_wait_weeks,
  spend: r.health_spend_per_capita_usd,
  cvd: r.cardiovascular_prevalence_pct,
  diabetes: r.diabetes_prevalence_pct,
  cancer: r.cancer_incidence_per_100k,
}));

// 1. Disease trends: mean by WHO region and year.
const years = [...new Set(rows.map((r) => r.year))].sort();
const regions = [...new Set(rows.map((r) => r.who))].sort();
const disease: Record<string, { cvd: number[]; diabetes: number[]; cancer: number[] }> = {};
for (const reg of regions) {
  const pick = (key: "cvd" | "diabetes" | "cancer") =>
    years.map((y) => round(mean(rows.filter((r) => r.who === reg && r.year === y).map((r) => r[key]))));
  disease[reg] = { cvd: pick("cvd"), diabetes: pick("diabetes"), cancer: pick("cancer") };
}
const networkChange = (key: "cvd" | "diabetes") => {
  const at = (y: number) => mean(rows.filter((r) => r.year === y).map((r) => r[key]));
  return round(at(2024) - at(2018));
};

// 2. Efficiency model: country-year means joined to workforce.
const cyMap = new Map<string, { country: string; year: number; wait: number[]; spend: number[] }>();
for (const r of rows) {
  const k = `${r.country}|${r.year}`;
  const e = cyMap.get(k) ?? { country: r.country, year: r.year, wait: [], spend: [] };
  e.wait.push(r.wait);
  e.spend.push(r.spend);
  cyMap.set(k, e);
}
const wkMap = new Map<string, { doctors: number[]; nurses: number[] }>();
for (const w of work) {
  const k = `${cById.get(w.country_id)!.country_name}|${w.survey_year}`;
  const e = wkMap.get(k) ?? { doctors: [], nurses: [] };
  e.doctors.push(w.doctors_per_1000);
  e.nurses.push(w.nurses_per_1000);
  wkMap.set(k, e);
}
const eff = [...cyMap.values()]
  .filter((e) => wkMap.has(`${e.country}|${e.year}`))
  .map((e) => {
    const wk = wkMap.get(`${e.country}|${e.year}`)!;
    return { year: e.year, wait: mean(e.wait), spend: mean(e.spend), doctors: mean(wk.doctors), nurses: mean(wk.nurses) };
  });
const xrow = (e: (typeof eff)[number]) => [1, e.spend, e.doctors, e.nurses];
const train = eff.filter((e) => e.year < 2024);
const test = eff.filter((e) => e.year === 2024);
const beta = ols(train.map(xrow), train.map((e) => e.wait));
const predict = (e: (typeof eff)[number]) => xrow(e).reduce((a, x, j) => a + x * beta[j], 0);
const yAll = eff.map((e) => e.wait);
const meanY = mean(yAll);
const ssRes = eff.reduce((a, e) => a + (e.wait - predict(e)) ** 2, 0);
const ssTot = yAll.reduce((a, y) => a + (y - meanY) ** 2, 0);
const errs = test.map((e) => e.wait - predict(e));
const efficiency = {
  n: eff.length,
  n_holdout: test.length,
  r2: round(1 - ssRes / ssTot, 2),
  rmse: round(Math.sqrt(ssRes / eff.length), 2),
  mae: round(mean(eff.map((e) => Math.abs(e.wait - predict(e)))), 2),
  holdout_mae: round(mean(errs.map(Math.abs)), 2),
  holdout_rmse: round(Math.sqrt(mean(errs.map((x) => x * x))), 2),
  note: "Wait = intercept + spend per person + doctors per 1,000 + nurses per 1,000. Association only.",
};

// 3. Priority sensitivity: top three under different strain and gap weights.
const dataJson = JSON.parse(readFileSync(join(PUBLIC, "data.json"), "utf8"));
const gapOf = new Map<string, number>(dataJson.recovery.map((r: any) => [r.country, r.gap]));
const pr = dataJson.priority.map((p: any) => ({ country: p.country, strain: p.strain, gap: gapOf.get(p.country) ?? 0 }));
const rankDesc = (vals: number[]) => vals.map((v) => 1 + vals.filter((x) => x > v).length);
const sRank = rankDesc(pr.map((p: { strain: number }) => p.strain));
const gRank = rankDesc(pr.map((p: { gap: number }) => p.gap));
const top3 = (ws: number, wg: number) =>
  pr
    .map((p: { country: string }, i: number) => ({ country: p.country, score: ws * sRank[i] + wg * gRank[i] }))
    .sort((a: { score: number }, b: { score: number }) => a.score - b.score)
    .slice(0, 3)
    .map((x: { country: string }) => x.country);
const sensitivity = { equal_50_50: top3(0.5, 0.5), strain_led_70_30: top3(0.7, 0.3), gap_led_30_70: top3(0.3, 0.7) };

// 4. Length-of-stay headline: average beds freed per 1,000 across the top ten regions.
const top10 = [...dataJson.scenarios]
  .sort((a: any, b: any) => b.freed_10_per_1000_pop - a.freed_10_per_1000_pop)
  .slice(0, 10);
const scenario = {
  beds_freed_per_1000_top10: round(mean(top10.map((r: any) => r.freed_10_per_1000_pop)), 2),
  cut_pct: 10,
};

const out = {
  meta: { synthetic: true, generated_at: new Date().toISOString() },
  years,
  disease: { regions, data: disease, network_change_2018_2024: { cvd: networkChange("cvd"), diabetes: networkChange("diabetes") } },
  efficiency,
  sensitivity,
  scenario,
};
mkdirSync(PUBLIC, { recursive: true });
writeFileSync(join(PUBLIC, "extras.json"), JSON.stringify(out));
console.log("Wrote extras.json");
console.log(JSON.stringify({ efficiency, sensitivity, scenario }, null, 2));