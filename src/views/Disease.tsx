import { useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Extras } from "../types.extras";
import ChartCard from "../components/ChartCard";

const METRICS = [
  { key: "cvd" as const, label: "Cardiovascular", unit: "% of population (crude)" },
  { key: "diabetes" as const, label: "Diabetes", unit: "% of population (age-adjusted)" },
  { key: "cancer" as const, label: "Cancer", unit: "new cases per 100,000 (recorded)" },
];
const COLOURS = ["#1F3A5F", "#B23A48", "#D9822B", "#2A9D8F", "#6C5B7B"];

export default function Disease({ e }: { e: Extras }) {
  const [metric, setMetric] = useState<(typeof METRICS)[number]>(METRICS[0]);
  const rows = e.years.map((y, i) => {
    const row: Record<string, number | string> = { year: y };
    for (const reg of e.disease.regions) row[reg] = e.disease.data[reg][metric.key][i];
    return row;
  });
  const change = e.disease.network_change_2018_2024;
  const delta = metric.key === "cvd" ? change.cvd : metric.key === "diabetes" ? change.diabetes : 0;
  const insight =
    metric.key === "cancer"
      ? "Recorded cancer incidence depends on diagnosis and reporting, so compare trends within a region rather than levels across regions."
      : `${metric.label} prevalence rose by ${delta} percentage points on the network mean between 2018 and 2024.`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Disease metric">
        {METRICS.map((m) => (
          <button key={m.key} onClick={() => setMetric(m)} aria-pressed={metric.key === m.key}
            className={`min-h-[44px] rounded-full px-4 py-2 text-sm ${metric.key === m.key ? "bg-navy text-white" : "bg-slate-100 text-slate-700"}`}>
            {m.label}
          </button>
        ))}
      </div>
      <ChartCard
        title={`${metric.label} trend by WHO region`}
        subtitle={`Mean by year, ${metric.unit}.`}
        method={{
          formula: "Mean of region-quarters within each WHO region and year.",
          filter: "All regions, grouped by WHO region",
          period: "2018 to 2024",
          caveat: "Crude rates are not age-standardised, so levels reflect age structure. Diabetes is age-adjusted. Cancer is recorded incidence.",
        }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="year" />
            <YAxis />
            <Tooltip />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            {e.disease.regions.map((reg, i) => (
              <Line key={reg} dataKey={reg} stroke={COLOURS[i % COLOURS.length]} dot={false} strokeWidth={2} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>
      <p className="rounded-xl bg-white p-4 text-sm text-slate-700 shadow-sm ring-1 ring-slate-200">{insight}</p>
    </div>
  );
}