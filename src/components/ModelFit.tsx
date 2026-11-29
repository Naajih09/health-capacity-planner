import type { Extras } from "../types.extras";
import Kpi from "./Kpi";

// Shows how well the efficiency model fits, with the figures as computed.
export default function ModelFit({ e }: { e: Extras["efficiency"] }) {
  return (
    <section className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5">
      <h2 className="text-base font-semibold text-navy">Efficiency model: how well it fits</h2>
      <p className="mb-3 text-sm text-slate-500">{e.note}</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Kpi label="R²" value={e.r2.toFixed(2)} note={`${Math.round(e.r2 * 100)}% of variation explained`} />
        <Kpi label="RMSE" value={`${e.rmse} wks`} note="Typical prediction error, all years" />
        <Kpi label="MAE" value={`${e.mae} wks`} note="Average absolute error, all years" />
        <Kpi label="Holdout MAE" value={`${e.holdout_mae} wks`} note={`2024 only, fitted on 2018 to 2023 (n = ${e.n_holdout})`} />
      </div>
      <p className="mt-3 text-sm text-slate-700">
        Spending and staffing explain little of the variation in waits. Treat the model as a description of the association, not a predictor.
      </p>
    </section>
  );
}