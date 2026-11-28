import type { Data } from "../types";
import Kpi from "../components/Kpi";
import ChartCard from "../components/ChartCard";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";

export default function Overview({ data }: { data: Data }) {
  const h = data.headline;
  const top = data.priority.slice(0, 5);
  const series = (name: string) =>
    data.strain_country_quarter.filter((r) => r.country === name)
      .map((r) => ({ q: r.year_quarter, strain: r.strain }));
  const topSeries = top.map((t) => t.country);
  const merged = series(topSeries[0]).map((pt, i) => {
    const row: Record<string, string | number> = { q: pt.q };
    for (const c of topSeries) row[c] = series(c)[i]?.strain ?? 0;
    return row;
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Network wait, 2019" value={`${h.network_wait_2019} wks`} />
        <Kpi label="Network wait, 2021" value={`${h.network_wait_2021} wks`} note="Acute phase peak year" />
        <Kpi label="UK wait, 2024" value={`${h.uk_wait_2024} wks`} note={`EU members: ${h.eu_wait_2024} wks`} />
        <Kpi label="ED 4-hour, pre-pandemic" value={`${h.ed_pre_mean}%`} note="Mean, Pre-Pandemic phase" />
      </div>

      <ChartCard
        title="Top five priority countries: strain over time"
        subtitle="Quarterly mean of region strain. Higher means more strain."
        method={{
          formula: "Strain = mean of z(ICU), minus z(ED 4-hour), z(elective wait), z(length of stay), divided by 4",
          filter: "Top five by priority score",
          period: "2018 Q1 to 2024 Q4",
          caveat: "Z-scores are scaled over the full dataset, so the scale is fixed across views.",
        }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={merged}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="q" hide />
            <YAxis />
            <Tooltip />
            <Legend />
            {topSeries.map((c, i) => (
              <Line key={c} dataKey={c} stroke={["#1F3A5F", "#B23A48", "#D9822B", "#2A9D8F", "#6C5B7B"][i]} dot={false} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}
