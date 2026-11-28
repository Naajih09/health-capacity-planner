import { useMemo, useState } from "react";
import type { Data } from "../types";
import { isGrounded, unsupportedNumbers } from "../lib/grounding";
import ChartCard from "../components/ChartCard";

// Builds the only facts the AI is allowed to use for one country.
export function factsFor(data: Data, country: string) {
  const prio = data.priority.find((p) => p.country === country);
  const rec = data.recovery.find((r) => r.country === country);
  const regions = data.scenarios.filter((s) => s.country === country);
  const flags = data.workforce.filter((w) => w.country === country);
  const avgFreed = regions.length
    ? regions.reduce((a, r) => a + r.freed_10_per_1000_pop, 0) / regions.length
    : 0;
  return {
    country,
    priority_rank: prio?.rank ?? 0,
    priority_rank_word: ["first","second","third","fourth","fifth","sixth","seventh","eighth","ninth","tenth"][(prio?.rank ?? 1) - 1] ?? "",
    total_countries: data.priority.length,
    strain_2023_2024: prio?.strain ?? 0,
    baseline_wait_weeks: rec?.baseline_wait ?? 0,
    current_wait_weeks: rec?.current_wait ?? 0,
    wait_gap_weeks: rec?.gap ?? 0,
    recovery_status: rec?.status ?? "unknown",
    flagged_region_years: flags.filter((f) => f.flag).length,
    region_years: flags.length,
    beds_freed_per_1000_people_avg: Number(avgFreed.toFixed(2)),
    period_strain: "2023 to 2024",
    period_baseline: "2018 Q1 to 2020 Q1",
    synthetic: true,
  };
}

export default function Summary({ data }: { data: Data }) {
  const countries = useMemo(() => data.priority.map((p) => p.country).sort(), [data]);
  const [country, setCountry] = useState(countries[0] ?? "");
  const [state, setState] = useState<{ status: "idle" | "loading" | "done" | "error"; text?: string; error?: string }>({ status: "idle" });

  const facts = useMemo(() => factsFor(data, country), [data, country]);

  async function run() {
    setState({ status: "loading" });
    try {
      const r = await fetch("/api/summarise", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ facts }),
      });
      const body = await r.json();
      if (!r.ok) throw new Error(body.error ?? `HTTP ${r.status}`);
      setState({ status: "done", text: body.text });
    } catch (e) {
      setState({ status: "error", error: (e as Error).message });
    }
  }

  const grounded = state.text ? isGrounded(state.text, facts) : false;
  const unsupported = state.text ? unsupportedNumbers(state.text, facts) : [];

  return (
    <ChartCard
      title="Plain-language summary for a country"
      subtitle="An AI model writes three sentences from the numbers on this dashboard. Each number is checked against the data before it is shown."
      method={{
        formula: "The model receives only the facts listed below. Any number in its reply that is not in those facts (or a year or small count) hides the summary.",
        filter: "One selected country",
        period: "2018 to 2024; strain 2023 to 2024; baseline 2018 Q1 to 2020 Q1",
        caveat: "AI-written text can still misread context. Check it against the Recovery and Priority tabs before using it.",
      }}>
      <div className="flex h-full flex-col gap-3">
        <label className="text-sm">
          Country{" "}
          <select className="ml-1 rounded border border-slate-300 px-2 py-1" value={country}
            onChange={(e) => { setCountry(e.target.value); setState({ status: "idle" }); }}>
            {countries.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <button onClick={run} disabled={state.status === "loading"}
          className="min-h-[44px] self-start rounded bg-navy px-4 py-2 text-sm text-white disabled:opacity-50">
          {state.status === "loading" ? "Writing summary..." : "Write summary"}
        </button>
        {state.status === "error" && (
          <p className="text-sm text-alert">Could not write the summary: {state.error}</p>
        )}
        {state.status === "done" && state.text && grounded && (
          <p className="rounded-md bg-slate-50 p-3 text-sm leading-relaxed text-slate-800">{state.text}</p>
        )}
        {state.status === "done" && state.text && !grounded && (
          <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900">
            The summary was hidden because it used figures that are not in the data ({unsupported.join(", ")}). Try again, or use the Recovery tab.
          </p>
        )}
        <details className="text-xs text-slate-600">
          <summary className="cursor-pointer font-medium">Facts the model was given</summary>
          <pre className="mt-2 overflow-x-auto whitespace-pre-wrap">{JSON.stringify(facts, null, 2)}</pre>
        </details>
      </div>
    </ChartCard>
  );
}