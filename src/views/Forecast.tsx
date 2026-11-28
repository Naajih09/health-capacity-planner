import { useEffect, useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ChartCard from "../components/ChartCard";
import Kpi from "../components/Kpi";

interface ForecastData {
  meta: { model: string; alpha: number; beta: number; interval: string };
  history: { quarter: string; actual: number }[];
  forecast: { quarter: string; value: number; lower: number; upper: number }[];
  backtest: { holdout_quarters: string[]; mae_model: number; mae_naive: number; model_beats_baseline: boolean };
  impact: { top10_beds_freed_per_1000_people: number; bed_days_per_1000_people_per_year: number; scenario_cut_pct: number; caveat: string };
}

interface Row { quarter: string; actual?: number; forecast?: number; lower?: number; upper?: number }

export default function ForecastView() {
  const [f, setF] = useState<ForecastData | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    fetch("data/forecast.json")
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d: ForecastData) => setF(d))
      .catch((e: Error) => setErr(e.message));
  }, []);

  if (err) return <p className="text-alert">Forecast not available ({err}). Run npx tsx pipeline/forecast.ts first.</p>;
  if (!f) return <p className="text-slate-500">Loading forecast...</p>;

  // Join history and forecast so the forecast line starts from the last actual value.
  const lastIdx = f.history.length - 1;
  const rows: Row[] = [
    ...f.history.map((h, i): Row => i === lastIdx
      ? { quarter: h.quarter, actual: h.actual, forecast: h.actual, lower: h.actual, upper: h.actual }
      : { quarter: h.quarter, actual: h.actual }),
    ...f.forecast.map((p): Row => ({ quarter: p.quarter, forecast: p.value, lower: p.lower, upper: p.upper })),
  ];

  const verdict = f.backtest.model_beats_baseline
    ? `The model beats the last-value baseline on the four held-out quarters (${f.backtest.holdout_quarters[0]} to ${f.backtest.holdout_quarters[3]}).`
    : `The model does not beat a simple last-value forecast on the four held-out quarters. Treat the forecast as a rough trend, not a precise prediction.`;

  return (
    <div className="space-y-6">
      <ChartCard
        title="Elective waits: history and eight-quarter forecast"
        subtitle="Network mean, weeks. Dashed lines show the approximate 95% interval."
        method={{
          formula: `Holt linear trend model (alpha ${f.meta.alpha}, beta ${f.meta.beta}, chosen by minimising one-step squared error). ${f.meta.interval}`,
          filter: "All regions, all countries (network mean)",
          period: "History 2018 Q1 to 2024 Q4; forecast 2025 Q1 to 2026 Q4",
          caveat: "Statistical extrapolation of synthetic data. It assumes the 2018 to 2024 pattern continues and does not model policy, supply, or staffing changes.",
        }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="quarter" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line dataKey="actual" name="Actual" stroke="#1F3A5F" strokeWidth={2} dot={false} connectNulls={false} />
            <Line dataKey="forecast" name="Forecast" stroke="#B23A48" strokeWidth={2} dot={false} strokeDasharray="5 3" connectNulls={false} />
            <Line dataKey="lower" name="Lower 95%" stroke="#B23A48" strokeOpacity={0.4} dot={false} strokeDasharray="2 4" connectNulls={false} />
            <Line dataKey="upper" name="Upper 95%" stroke="#B23A48" strokeOpacity={0.4} dot={false} strokeDasharray="2 4" connectNulls={false} />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      <section className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5">
        <h2 className="text-base font-semibold text-navy">Backtest: how well the model would have predicted 2024</h2>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Kpi label="Model error (MAE)" value={`${f.backtest.mae_model} wks`} note="Average miss per quarter" />
          <Kpi label="Last-value error (MAE)" value={`${f.backtest.mae_naive} wks`} note="Baseline: repeat the last value" />
        </div>
        <p className="mt-3 text-sm text-slate-600">{verdict}</p>
      </section>

      <section className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5">
        <h2 className="text-base font-semibold text-navy">Impact estimate</h2>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Kpi label="Beds freed per 1,000 people" value={`${f.impact.top10_beds_freed_per_1000_people}`}
            note={`Top ten regions, ${f.impact.scenario_cut_pct}% shorter average stay`} />
          <Kpi label="Bed-days per 1,000 people per year" value={f.impact.bed_days_per_1000_people_per_year.toLocaleString("en-GB")}
            note="Estimated bed-days freed each year" />
        </div>
        <p className="mt-3 text-xs text-slate-500">{f.impact.caveat}</p>
      </section>
    </div>
  );
}