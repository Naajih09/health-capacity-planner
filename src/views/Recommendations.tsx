import { useMemo } from "react";
import type { Data } from "../types";
import { buildRecommendations } from "../lib/recommend";
import { downloadCsv } from "../lib/export";

const BUTTON = "min-h-[44px] rounded bg-navy px-3 py-2 text-sm text-white";

export default function Recommendations({ data }: { data: Data }) {
  const recs = useMemo(() => buildRecommendations(data), [data]);

  return (
    <div className="space-y-6">
      <section className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5">
        <h2 className="text-base font-semibold text-navy">Board recommendations</h2>
        <p className="mb-4 text-sm text-slate-500">
          Each recommendation names its metric, its region group, and a caveat. Recommendations that fail these checks are not shown.
        </p>
        <ol className="list-decimal space-y-4 pl-5">
          {recs.map((r) => (
            <li key={r.id} className="rounded-lg border border-slate-200 p-3 sm:p-4">
              <p className="font-medium text-slate-800">{r.action}</p>
              {/* One column on phones, two on wider screens. */}
              <dl className="mt-2 grid gap-2 text-xs text-slate-600 sm:grid-cols-2 sm:gap-1">
                <div><dt className="inline font-semibold">Metric: </dt><dd className="inline">{r.metric}</dd></div>
                <div><dt className="inline font-semibold">Group: </dt><dd className="inline">{r.group}</dd></div>
                <div><dt className="inline font-semibold">Evidence: </dt><dd className="inline">{r.evidenceLabel}</dd></div>
                <div><dt className="inline font-semibold">Caveat: </dt><dd className="inline">{r.caveat}</dd></div>
              </dl>
            </li>
          ))}
        </ol>
        {recs.length === 0 && <p className="text-sm text-slate-500">No recommendations passed the checks.</p>}
      </section>

      <section className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5">
        <h2 className="text-base font-semibold text-navy">Download data</h2>
        <p className="mb-3 text-sm text-slate-500">Exports are CSV files built from the same data.json that drives the charts.</p>
        {/* Two buttons per row on phones, one row on wider screens. */}
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <button className={BUTTON}
            onClick={() => downloadCsv("priority_ranking.csv", data.priority as unknown as Record<string, unknown>[])}>
            Priority ranking
          </button>
          <button className={BUTTON}
            onClick={() => downloadCsv("recovery_status.csv", data.recovery as unknown as Record<string, unknown>[])}>
            Recovery status
          </button>
          <button className={BUTTON}
            onClick={() => downloadCsv("capacity_scenarios.csv", data.scenarios as unknown as Record<string, unknown>[])}>
            Capacity scenarios
          </button>
          <button className={BUTTON}
            onClick={() => downloadCsv("workforce_flags.csv", data.workforce as unknown as Record<string, unknown>[])}>
            Workforce flags
          </button>
        </div>
      </section>
    </div>
  );
}