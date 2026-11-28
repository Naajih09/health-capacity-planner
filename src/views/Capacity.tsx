import type { Data } from "../types";
import ChartCard from "../components/ChartCard";

export default function Capacity({ data }: { data: Data }) {
  const totalBeds = data.scenarios.reduce((a, r) => a + r.occupied_proxy, 0);
  const freed10 = data.scenarios.reduce((a, r) => a + r.freed_10, 0);
  const share = (freed10 / totalBeds) * 100;
  const top = [...data.scenarios].sort((a, b) => b.freed_10_per_1000_pop - a.freed_10_per_1000_pop).slice(0, 10);

  return (
    <ChartCard
      title="Capacity released by a 10% shorter average stay"
      subtitle={`Across all regions, about ${Math.round(freed10).toLocaleString()} beds (${share.toFixed(1)}% of occupied proxy beds). Top ten regions shown, ranked by beds freed per 1,000 people.`}
      method={{
        formula: "Beds total = population (thousands) x beds per 1,000. Occupied proxy = beds total x ICU occupancy / 100. Released = occupied proxy x cut.",
        filter: "All regions",
        period: "2024 Q4 (latest quarter)",
        caveat: "The data has no admissions count, so ICU occupancy stands in for all-bed occupancy. Results are indicative, not a forecast.",
      }}>
      {/* The table scrolls sideways on small screens instead of squeezing its columns. */}
      <div className="h-full overflow-x-auto">
        <table className="w-full min-w-[520px] text-left text-xs sm:text-sm">
          <thead className="text-xs uppercase text-slate-500">
            <tr>
              <th className="py-2 pr-3">Region</th><th className="pr-3">Country</th><th className="pr-3">Beds</th>
              <th className="pr-3">Occupied (proxy)</th><th className="pr-3">Freed at 10%</th><th>Per 1,000 people</th>
            </tr>
          </thead>
          <tbody>
            {top.map((r) => (
              <tr key={r.system_code} className="border-t border-slate-100">
                <td className="py-2 pr-3">{r.system_code}</td>
                <td className="pr-3">{r.country}</td>
                <td className="pr-3">{Math.round(r.beds_total).toLocaleString()}</td>
                <td className="pr-3">{Math.round(r.occupied_proxy).toLocaleString()}</td>
                <td className="pr-3 font-semibold">{Math.round(r.freed_10).toLocaleString()}</td>
                <td>{r.freed_10_per_1000_pop.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ChartCard>
  );
}