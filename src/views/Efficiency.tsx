import type { Data } from "../types";
import ChartCard from "../components/ChartCard";
import { CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from "recharts";

export default function Efficiency({ data }: { data: Data }) {
  const pts = data.efficiency.map((r) => ({ x: r.expected, y: r.wait, name: `${r.country} ${r.year}` }));
  const lo = Math.min(...pts.map((p) => Math.min(p.x, p.y)));
  const hi = Math.max(...pts.map((p) => Math.max(p.x, p.y)));
  return (
    <ChartCard
      title="Actual against expected elective waits"
      subtitle="Points below the diagonal wait less than the model predicts for their spend and staffing."
      method={{
        formula: "OLS on country-year means: wait = b0 + b1 spend + b2 doctors per 1,000 + b3 nurses per 1,000. Expected is the fitted value.",
        filter: "Country-years with a workforce survey",
        period: "2018 to 2024",
        caveat: "Association only, with a small sample. It cannot show that spending or staffing causes waits to change.",
      }}>
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis type="number" dataKey="x" domain={[lo, hi]} name="Expected" label={{ value: "Expected wait, weeks", position: "insideBottom", offset: -4 }} />
          <YAxis type="number" dataKey="y" domain={[lo, hi]} name="Actual" label={{ value: "Actual wait, weeks", angle: -90, position: "insideLeft" }} />
          <ZAxis range={[30, 30]} />
          <Tooltip cursor={{ strokeDasharray: "3 3" }} />
          <Scatter data={pts} fill="#1F3A5F" fillOpacity={0.6} />
        </ScatterChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
