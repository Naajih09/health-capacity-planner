import type { Data } from "../types";
import ChartCard from "../components/ChartCard";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export default function Recovery({ data }: { data: Data }) {
  const rows = [...data.recovery].sort((a, b) => b.gap - a.gap);
  const notRecovered = rows.filter((r) => r.status === "not recovered").length;
  return (
    <ChartCard
      title="Elective wait gap: current against pre-pandemic baseline"
      subtitle={`${notRecovered} of ${rows.length} countries have not returned to baseline. Red bars are not recovered.`}
      method={{
        formula: "Gap = mean wait 2023 to 2024 minus mean wait in Pre-Pandemic phase. Recovered if |gap| is at most the sample SD of quarterly baseline means.",
        filter: "All regions in each country",
        period: "Baseline 2018 Q1 to 2020 Q1; current 2023 to 2024",
        caveat: "Synthetic data. The recovery rule is a planning threshold, not a statistical test.",
      }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ left: 40 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis type="number" />
          <YAxis type="category" dataKey="country" width={120} tick={{ fontSize: 11 }} />
          <Tooltip />
          <Bar dataKey="gap">
            {rows.map((r) => (
              <Cell key={r.country} fill={r.status === "recovered" ? "#2A9D8F" : "#B23A48"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
