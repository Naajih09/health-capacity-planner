import type { Data } from "../types";

// A recommendation is shown only if it names a metric, a region group, a caveat,
// and a finite evidence value. Failures are logged and dropped.
export interface Recommendation {
  id: string;
  action: string;
  metric: string;
  group: string;
  evidence: number;
  evidenceLabel: string;
  caveat: string;
}

export function passesChecks(r: Recommendation): boolean {
  return (
    r.metric.trim() !== "" &&
    r.group.trim() !== "" &&
    r.caveat.trim() !== "" &&
    Number.isFinite(r.evidence)
  );
}

const fmt = (n: number) => n.toLocaleString("en-GB");

export function buildRecommendations(data: Data): Recommendation[] {
  const candidates: Recommendation[] = [];

  // 1. Clear the elective backlog where the gap is largest, starting with the worst country.
  const notRecovered = data.recovery.filter((r) => r.status === "not recovered");
  const worstGap = [...notRecovered].sort((a, b) => b.gap - a.gap).slice(0, 3);
  if (worstGap.length > 0) {
    const [first, ...rest] = worstGap;
    const restText = rest.length > 0 ? `, then ${rest.map((r) => r.country).join(" and ")}, where waits are also above baseline` : "";
    candidates.push({
      id: "backlog",
      action: `Start elective waiting-list recovery in ${first.country}, which has the largest gap${restText}.`,
      metric: "elective_wait_weeks (gap against baseline)",
      group: "Countries not recovered, largest gap",
      evidence: first.gap,
      evidenceLabel: `Largest gap: +${first.gap} weeks (${first.country})`,
      caveat: "Synthetic data. Gap is current minus baseline, and the recovery rule is a planning threshold, not a statistical test.",
    });
  }

  // 2. Act first where strain and recovery gap are both high.
  const top = data.priority[0];
  if (top) {
    candidates.push({
      id: "priority",
      action: `Start with ${top.country}: it ranks first on the combined strain and recovery score. Review its ICU and length-of-stay pressure before adding capacity.`,
      metric: "priority score (strain rank and gap rank)",
      group: "Top-ranked country",
      evidence: top.score,
      evidenceLabel: `Priority score ${top.score.toFixed(1)} (1 is worst)`,
      caveat: "Strain is measured over 2023 to 2024 and ranks are relative to the other 31 countries.",
    });
  }

  // 3. Release capacity through shorter stays where released beds are largest relative to population.
  const topFreed = [...data.scenarios].sort((a, b) => b.freed_10_per_1000_pop - a.freed_10_per_1000_pop).slice(0, 10);
  const perThousand = topFreed.reduce((a, r) => a + r.freed_10_per_1000_pop, 0) / Math.max(topFreed.length, 1);
  if (topFreed.length > 0) {
    candidates.push({
      id: "length-of-stay",
      action: `Pilot a 10% reduction in average length of stay in the ten of ${fmt(data.scenarios.length)} regions where released beds are largest relative to population, and measure the effect on waits before scaling.`,
      metric: "avg_length_of_stay_days, scenario freed beds per 1,000 people",
      group: "Top ten regions by beds freed per 1,000 people",
      evidence: perThousand,
      evidenceLabel: `About ${perThousand.toFixed(2)} beds freed per 1,000 people, on average, across these ten regions`,
      caveat: "Indicative only. ICU occupancy is a proxy for all-bed occupancy, and the data has no admissions count. Region populations in the synthetic data are very uneven.",
    });
  }

  // 4. Fix staffing before expanding capacity.
  const flagged = data.workforce.filter((r) => r.flag).length;
  if (flagged > 0) {
    candidates.push({
      id: "workforce",
      action: "Address vacancy and burnout in flagged regions before expanding beds, since unfilled posts limit how much released capacity can be used.",
      metric: "vacancy_rate_pct and burnout_index",
      group: "Region-years in the top quartile of vacancy or burnout",
      evidence: flagged,
      evidenceLabel: `${fmt(flagged)} of ${fmt(data.workforce.length)} region-years flagged`,
      caveat: "Association only. Vacancies and burnout move together in this dataset, but that does not show that one causes the other.",
    });
  }

  // 5. A candidate to investigate, not a proven example of good practice.
  const best = [...data.efficiency].sort((a, b) => a.residual - b.residual)[0];
  if (best) {
    candidates.push({
      id: "learn-from-outliers",
      action: `Investigate ${best.country} (${best.year}) as a candidate for lessons: its waits sit ${Math.abs(best.residual).toFixed(1)} weeks below what its spending and staffing predict. Check the underlying data before drawing conclusions.`,
      metric: "elective_wait_weeks against model-expected wait",
      group: "Largest negative residual in the efficiency model (candidate, not proof)",
      evidence: best.residual,
      evidenceLabel: `Residual ${best.residual.toFixed(1)} weeks below expected`,
      caveat: "The model is a cross-sectional association with a small sample, based on one year for one country. It cannot show that the difference comes from any particular practice.",
    });
  }

  const passed: Recommendation[] = [];
  for (const r of candidates) {
    if (passesChecks(r)) passed.push(r);
    else console.warn(`Recommendation dropped by checks: ${r.id}`);
  }
  return passed;
}