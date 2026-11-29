import type { Extras } from "../types.extras";

// Explains the priority score and shows how the ranking changes with different weights.
export default function PriorityMethod({ s }: { s: Extras["sensitivity"] }) {
  const same = (a: string[], b: string[]) => a.join("|") === b.join("|");
  return (
    <section className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5">
      <h2 className="text-base font-semibold text-navy">How the priority score works</h2>
      <p className="mt-2 rounded bg-yellow-50 p-2 text-sm font-medium text-slate-800">
        Priority score = (strain rank + gap rank) / 2 at equal weight. Lower score means act first.
      </p>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-700">
        <li>Strain rank: current strain, measured over 2023 to 2024.</li>
        <li>Gap rank: how far elective waits sit above the pre-pandemic baseline.</li>
        <li>Each rank runs from 1 (worst) upward.</li>
      </ul>
      <div className="mt-4 text-sm">
        <p className="font-medium text-slate-800">Sensitivity check: top three under different weights</p>
        <ul className="mt-2 space-y-1 text-slate-700">
          <li>Equal weights 50/50 (current): {s.equal_50_50.join(", ")}</li>
          <li>Strain-led 70/30: {s.strain_led_70_30.join(", ")}{same(s.equal_50_50, s.strain_led_70_30) ? " (unchanged)" : " (changed)"}</li>
          <li>Gap-led 30/70: {s.gap_led_30_70.join(", ")}{same(s.equal_50_50, s.gap_led_30_70) ? " (unchanged)" : " (changed)"}</li>
        </ul>
      </div>
    </section>
  );
}