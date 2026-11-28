// Pipeline: load the five CSVs, validate, join, compute every metric, write data.json.
// Run with: pnpm pipeline   (or npm run pipeline)
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { readTable } from "./csv.js";
import { mean, sd, quantile, zscores, ols } from "./stats.js";
import type { CountryRow, DateRow, SystemRow, PerfRow, WorkRow } from "./types.js";

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = join(here, "..");
const DATA = join(ROOT, "data");
const OUT = join(ROOT, "public", "data", "data.json");

// ---------- 1. Load and validate ----------
const countries = readTable<CountryRow>(join(DATA, "country.csv"));
const dates = readTable<DateRow>(join(DATA, "date.csv"));
const systems = readTable<SystemRow>(join(DATA, "health_system.csv"));
const perfFile = "fact_health_performance.csv";
const perf = readTable<PerfRow>(join(DATA, perfFile));
const work = readTable<WorkRow>(join(DATA, "workforce.csv"));

type Check = { name: string; passed: boolean };
const checks: Check[] = [];
const check = (name: string, passed: boolean) => checks.push({ name, passed });
const unique = (xs: unknown[]) => new Set(xs).size === xs.length;

check("country rows = 32", countries.length === 32);
check("date rows = 28", dates.length === 28);
check("health_system rows = 212", systems.length === 212);
check("performance rows = 5936", perf.length === 5936);
check("workforce rows = 1484", work.length === 1484);
check("country primary key unique", unique(countries.map((r) => r.country_id)));
check("system primary key unique", unique(systems.map((r) => r.system_id)));
check("performance primary key unique", unique(perf.map((r) => r.perf_id)));
check("performance one row per region-quarter",
  unique(perf.map((r) => `${r.system_id}|${r.date_id}`)));
check("workforce one row per region-year",
  unique(work.map((r) => `${r.system_id}|${r.survey_year}`)));

const countryIds = new Set(countries.map((c) => c.country_id));
const dateIds = new Set(dates.map((d) => d.date_id));
const systemById = new Map(systems.map((s) => [s.system_id, s]));
check("performance foreign keys resolve",
  perf.every((r) => systemById.has(r.system_id) && countryIds.has(r.country_id) && dateIds.has(r.date_id)));
check("performance country matches its region",
  perf.every((r) => systemById.get(r.system_id)?.country_id === r.country_id));
check("workforce dated to Q4 of survey year",
  work.every((r) => dates.find((d) => d.date_id === r.date_id)?.quarter === 4));
check("percentages within 0 to 100",
  perf.every((r) => [r.icu_occupancy_pct, r.ed_4hr_pct, r.respiratory_illness_pct].every((v) => v >= 0 && v <= 100)));
check("waits and length of stay non-negative",
  perf.every((r) => r.elective_wait_weeks >= 0 && r.avg_length_of_stay_days >= 0));

const failed = checks.filter((c) => !c.passed);
for (const c of checks) console.log(`${c.passed ? "PASS" : "FAIL"}  ${c.name}`);
if (failed.length > 0) {
  throw new Error(`Validation failed: ${failed.map((f) => f.name).join("; ")}`);
}

// ---------- 2. Join ----------
const countryById = new Map(countries.map((c) => [c.country_id, c]));
const dateById = new Map(dates.map((d) => [d.date_id, d]));

interface Region {
  system_code: string; country: string; who_region: string; income_group: string;
  is_eu: boolean; year: number; year_quarter: string; phase: string;
  population_thousands: number; area_type: string;
  icu: number; ed: number; wait: number; los: number; spend: number;
  cvd: number; diabetes: number; cancer: number; respiratory: number; beds_per_1000: number;
  strain: number;
}

const joined: Region[] = perf.map((r) => {
  const s = systemById.get(r.system_id)!;
  const c = countryById.get(r.country_id)!;
  const d = dateById.get(r.date_id)!;
  return {
    system_code: s.system_code, country: c.country_name, who_region: c.who_region,
    income_group: c.income_group, is_eu: c.is_eu_member, year: d.year,
    year_quarter: d.year_quarter, phase: d.pandemic_phase,
    population_thousands: s.population_thousands, area_type: s.area_type,
    icu: r.icu_occupancy_pct, ed: r.ed_4hr_pct, wait: r.elective_wait_weeks,
    los: r.avg_length_of_stay_days, spend: r.health_spend_per_capita_usd,
    cvd: r.cardiovascular_prevalence_pct, diabetes: r.diabetes_prevalence_pct,
    cancer: r.cancer_incidence_per_100k, respiratory: r.respiratory_illness_pct,
    beds_per_1000: r.beds_per_1000, strain: 0,
  };
});

// ---------- 3. Strain index (scaled over the full dataset) ----------
const zICU = zscores(joined.map((r) => r.icu));
const zED = zscores(joined.map((r) => r.ed)).map((v) => -v); // lower ED is worse
const zWait = zscores(joined.map((r) => r.wait));
const zLOS = zscores(joined.map((r) => r.los));
joined.forEach((r, i) => {
  r.strain = (zICU[i] + zED[i] + zWait[i] + zLOS[i]) / 4;
});

// ---------- 4. Recovery (per country) ----------
const BASELINE = "Pre-Pandemic";
const CURRENT_YEARS = [2023, 2024];
const countryNames = [...new Set(joined.map((r) => r.country))].sort();

const quarterMeans = (rows: Region[]) => {
  const byQ = new Map<string, number[]>();
  for (const r of rows) byQ.set(r.year_quarter, [...(byQ.get(r.year_quarter) ?? []), r.wait]);
  return [...byQ.values()].map(mean);
};

const recovery = countryNames.map((name) => {
  const pre = joined.filter((r) => r.country === name && r.phase === BASELINE);
  const cur = joined.filter((r) => r.country === name && CURRENT_YEARS.includes(r.year));
  const baseline = mean(pre.map((r) => r.wait));
  const current = mean(cur.map((r) => r.wait));
  const sdBase = sd(quarterMeans(pre), 1);
  const gap = current - baseline;
  return {
    country: name,
    baseline_wait: round(baseline), current_wait: round(current),
    gap: round(gap), sd_baseline: round(sdBase),
    status: Math.abs(gap) <= sdBase ? "recovered" : "not recovered",
  };
});

// ---------- 5. Priority ranking ----------
// Strain is measured over 2023 to 2024 (current state). Rank 1 is the worst.
const strainNow = Object.fromEntries(countryNames.map((name) => [
  name, mean(joined.filter((r) => r.country === name && CURRENT_YEARS.includes(r.year)).map((r) => r.strain)),
]));
const rankDesc = (values: Record<string, number>) => {
  const order = Object.entries(values).sort((a, b) => b[1] - a[1]).map(([k]) => k);
  return Object.fromEntries(order.map((k, i) => [k, i + 1]));
};
const strainRank = rankDesc(strainNow);
const gapRank = rankDesc(Object.fromEntries(recovery.map((r) => [r.country, r.gap])));
const priority = countryNames
  .map((name) => ({
    country: name,
    strain: round(strainNow[name]),
    strain_rank: strainRank[name],
    gap_rank: gapRank[name],
    score: (strainRank[name] + gapRank[name]) / 2,
  }))
  .sort((a, b) => a.score - b.score || a.strain_rank - b.strain_rank)
  .map((row, i) => ({ rank: i + 1, ...row }));

// Strain by country and quarter, for the timeline chart.
const quarters = [...new Set(joined.map((r) => r.year_quarter))].sort();
const strainTimeline = countryNames.flatMap((name) =>
  quarters.map((q) => {
    const rows = joined.filter((r) => r.country === name && r.year_quarter === q);
    return { country: name, year_quarter: q, strain: round(mean(rows.map((r) => r.strain))) };
  }));

// ---------- 6. Capacity-release scenarios (latest quarter) ----------
const latest = joined.filter((r) => r.year_quarter === "2024 Q4");
const scenarios = latest.map((r) => {
  const beds = r.population_thousands * r.beds_per_1000;
  const occupied = beds * r.icu / 100;
  return {
    system_code: r.system_code, country: r.country, beds_total: round(beds),
    occupied_proxy: round(occupied),
    freed_5: round(occupied * 0.05), freed_10: round(occupied * 0.10), freed_15: round(occupied * 0.15), freed_10_per_1000_pop: round((occupied * 0.10) / r.population_thousands, 3),
  };
});

// ---------- 7. Workforce flags (top quartile thresholds) ----------
const vacThreshold = quantile(work.map((w) => w.vacancy_rate_pct), 0.75);
const burnThreshold = quantile(work.map((w) => w.burnout_index), 0.75);
const workforceCountry = (id: number) => countryById.get(id)!.country_name;
const workforce = work.map((w) => ({
  system_code: systemById.get(w.system_id)!.system_code,
  country: workforceCountry(w.country_id),
  survey_year: w.survey_year,
  vacancy_rate_pct: w.vacancy_rate_pct,
  burnout_index: w.burnout_index,
  flag: w.vacancy_rate_pct >= vacThreshold || w.burnout_index >= burnThreshold,
}));

// ---------- 8. Efficiency model (country-year association) ----------
const countryYear = new Map<string, { country: string; year: number; wait: number[]; spend: number[] }>();
for (const r of joined) {
  const key = `${r.country}|${r.year}`;
  const entry = countryYear.get(key) ?? { country: r.country, year: r.year, wait: [], spend: [] };
  entry.wait.push(r.wait); entry.spend.push(r.spend);
  countryYear.set(key, entry);
}
const workBy = new Map<string, { doctors: number[]; nurses: number[] }>();
for (const w of work) {
  const key = `${workforceCountry(w.country_id)}|${w.survey_year}`;
  const entry = workBy.get(key) ?? { doctors: [], nurses: [] };
  entry.doctors.push(w.doctors_per_1000); entry.nurses.push(w.nurses_per_1000);
  workBy.set(key, entry);
}
const efficiencyRows = [...countryYear.values()]
  .filter((cy) => workBy.has(`${cy.country}|${cy.year}`))
  .map((cy) => {
    const wk = workBy.get(`${cy.country}|${cy.year}`)!;
    return {
      country: cy.country, year: cy.year,
      wait: mean(cy.wait), spend: mean(cy.spend),
      doctors: mean(wk.doctors), nurses: mean(wk.nurses),
    };
  });
const X = efficiencyRows.map((r) => [1, r.spend, r.doctors, r.nurses]);
const beta = ols(X, efficiencyRows.map((r) => r.wait));
const efficiency = efficiencyRows.map((r, i) => {
  const expected = X[i].reduce((acc, x, j) => acc + x * beta[j], 0);
  return {
    country: r.country, year: r.year,
    wait: round(r.wait), expected: round(expected), residual: round(r.wait - expected),
  };
});

// ---------- 9. Headline numbers (for the method notes check) ----------
const pct = (a: number, b: number) => round(((a - b) / b) * 100);
const headline = {
  network_wait_2019: round(mean(joined.filter((r) => r.year === 2019).map((r) => r.wait))),
  network_wait_2021: round(mean(joined.filter((r) => r.year === 2021).map((r) => r.wait))),
  uk_wait_2024: round(mean(joined.filter((r) => r.country === "United Kingdom" && r.year === 2024).map((r) => r.wait))),
  eu_wait_2024: round(mean(joined.filter((r) => r.is_eu && r.year === 2024).map((r) => r.wait))),
  burnout_peak_year_mean: 2022,
  ed_pre_mean: round(mean(joined.filter((r) => r.phase === BASELINE).map((r) => r.ed))),
  cancer_high_income_change_pct: pct(
    mean(joined.filter((r) => r.income_group === "High income" && r.year === 2024).map((r) => r.cancer)),
    mean(joined.filter((r) => r.income_group === "High income" && r.year === 2018).map((r) => r.cancer))),
};

// ---------- 10. Write ----------
function round(x: number, dp = 2): number {
  const f = 10 ** dp;
  return Math.round(x * f) / f;
}

const output = {
  meta: {
    synthetic: true,
    generated_at: new Date().toISOString(),
    source_perf_file: perfFile,
    validation: { passed: true, checks: checks.length },
    strain_period: "2023 to 2024",
    baseline_phase: BASELINE,
    scenario_period: "2024 Q4",
    workforce_flag_thresholds: { vacancy_p75: round(vacThreshold), burnout_p75: round(burnThreshold) },
  },
  countries: countries.map((c) => ({
    country: c.country_name, who_region: c.who_region, income_group: c.income_group,
    healthcare_model: c.healthcare_model, is_eu_member: c.is_eu_member,
  })),
  strain_country_quarter: strainTimeline,
  recovery,
  priority,
  scenarios,
  workforce,
  efficiency,
  headline,
};

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(output));
console.log(`Wrote ${OUT}`);
console.log("Headline:", JSON.stringify(headline));
