import type { Data } from "../types";
import ChartCard from "../components/ChartCard";
import { CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from "recharts";

export default function Workforce({ data }: { data: Data }) {
  const flagged = data.workforce.filter((r) => r.flag).length;
  const pts = data.workforce.map((r) => ({ x: r.vacancy_rate_pct, y: r.burnout_index, flag: r.flag }));
  return (
    <ChartCard
      title="Vacancy and burnout by region-year"
      subtitle={`${flagged} of ${data.workforce.length} region-years flagged (top quartile of vacancy or burnout). Flagged points are red.`}
      method={{
        formula: `Flag = vacancy at least ${data.meta.workforce_flag_thresholds.vacancy_p75}% or burnout at least ${data.meta.workforce_flag_thresholds.burnout_p75} (75th percentiles)`,
        filter: "All regions with a workforce survey",
        period: "Survey years 2018 to 2024",
        caveat: "Association only. Correlation of vacancy and burnout is about 0.58 in this dataset and does not show cause.",
      }}>
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis type="number" dataKey="x" name="Vacancy %" label={{ value: "Vacancy rate, %", position: "insideBottom", offset: -4 }} />
          <YAxis type="number" dataKey="y" name="Burnout" label={{ value: "Burnout index", angle: -90, position: "insideLeft" }} />
          <Tooltip cursor={{ strokeDasharray: "3 3" }} />
          <Scatter data={pts.filter((p) => !p.flag)} fill="#1F3A5F" fillOpacity={0.35} />
          <Scatter data={pts.filter((p) => p.flag)} fill="#B23A48" fillOpacity={0.8} />
        </ScatterChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
