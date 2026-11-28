import { useMemo, useState } from "react";
import type { Data } from "../types";

export default function Priority({ data }: { data: Data }) {
  const [region, setRegion] = useState("All");
  const regions = useMemo(() => ["All", ...new Set(data.countries.map((c) => c.who_region))], [data]);
  const regionOf = useMemo(() => new Map(data.countries.map((c) => [c.country, c.who_region])), [data]);
  const rows = data.priority.filter((r) => region === "All" || regionOf.get(r.country) === region);

  return (
    <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-navy">Priority ranking</h2>
          <p className="text-sm text-slate-500">Equal-weighted rank of strain (2023 to 2024) and recovery gap. Rank 1 acts first.</p>
        </div>
        <label className="text-sm">
          WHO region{" "}
          <select className="ml-1 rounded border border-slate-300 px-2 py-1" value={region} onChange={(e) => setRegion(e.target.value)}>
            {regions.map((r) => <option key={r}>{r}</option>)}
          </select>
        </label>
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="py-2 pr-4">Rank</th><th className="pr-4">Country</th><th className="pr-4">WHO region</th>
              <th className="pr-4">Strain</th><th className="pr-4">Strain rank</th><th className="pr-4">Gap rank</th><th>Score</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 15).map((r) => (
              <tr key={r.country} className="border-t border-slate-100">
                <td className="py-2 pr-4 font-semibold">{r.rank}</td>
                <td className="pr-4">{r.country}</td>
                <td className="pr-4 text-slate-500">{regionOf.get(r.country)}</td>
                <td className="pr-4">{r.strain.toFixed(2)}</td>
                <td className="pr-4">{r.strain_rank}</td>
                <td className="pr-4">{r.gap_rank}</td>
                <td>{r.score.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-slate-400">Synthetic dataset, not real-world evidence. Showing up to 15 rows.</p>
    </section>
  );
}
