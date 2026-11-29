import type { Extras } from "../types.extras";

// Headline for the length-of-stay scenario, with its caveat.
export default function ScenarioHeadline({ s }: { s: Extras["scenario"] }) {
  return (
    <section className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5">
      <h2 className="text-base font-semibold text-navy">Length-of-stay scenario</h2>
      <p className="mt-2 text-sm text-slate-600">A hypothetical {s.cut_pct}% reduction in average length of stay.</p>
      <p className="mt-2 text-3xl font-semibold text-navy">≈ {s.beds_freed_per_1000_top10} beds</p>
      <p className="text-sm text-slate-600">freed per 1,000 people, average across the ten regions with the most released capacity</p>
      <p className="mt-3 text-xs text-slate-500">
        This is a scenario, not a confirmed outcome. Real bed availability depends on admissions, discharge patterns and bed occupancy, which are not in this dataset.
      </p>
    </section>
  );
}