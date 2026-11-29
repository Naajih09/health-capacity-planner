import { useEffect, useState } from "react";
import type { Data } from "./types";
import type { Extras } from "./types.extras";
import SyntheticBanner from "./components/SyntheticBanner";
import ModelFit from "./components/ModelFit";
import PriorityMethod from "./components/PriorityMethod";
import ScenarioHeadline from "./components/ScenarioHeadline";
import Overview from "./views/Overview";
import Disease from "./views/Disease";
import Recovery from "./views/Recovery";
import Priority from "./views/Priority";
import Capacity from "./views/Capacity";
import Workforce from "./views/Workforce";
import Efficiency from "./views/Efficiency";
import ForecastView from "./views/Forecast";
import Summary from "./views/Summary";
import Sustainability from "./views/Sustainability";
import Recommendations from "./views/Recommendations";

const TABS = ["Overview", "Disease Trends", "Recovery", "Priority", "Capacity", "Workforce", "Efficiency", "Forecast", "Summary", "Sustainability", "Recommendations"] as const;
type Tab = (typeof TABS)[number];

export default function App() {
  const [data, setData] = useState<Data | null>(null);
  const [extras, setExtras] = useState<Extras | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("Overview");

  useEffect(() => {
    fetch("data/data.json")
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d: Data) => setData(d))
      .catch((e: Error) => setError(e.message));
    fetch("data/extras.json")
      .then((r) => (r.ok ? r.json() : null))
      .then((x: Extras | null) => setExtras(x))
      .catch(() => setExtras(null));
  }, []);

  return (
    <div className="min-h-screen">
      <SyntheticBanner />
      <header className="border-b border-slate-200 bg-white px-4 py-3 sm:px-8 sm:py-4">
        <h1 className="text-lg font-semibold text-navy sm:text-xl">Health Capacity Strain and Recovery Planner</h1>
        <p className="text-xs text-slate-500 sm:text-sm">32 countries, 212 regions, 2018 to 2024. Supports SDG 12: responsible resource use in health care.</p>
        <nav className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0" aria-label="Sections">
          {TABS.map((t) => (
            <button key={t} onClick={() => setTab(t)} aria-current={tab === t ? "page" : undefined}
              className={`shrink-0 rounded-full px-3 py-2 text-sm sm:py-1.5 ${tab === t ? "bg-navy text-white" : "bg-slate-100 text-slate-700"}`}>
              {t}
            </button>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-8">
        {error && <p className="text-alert">Could not load data: {error}</p>}
        {!data && !error && <p className="text-slate-500">Loading data...</p>}
        {data && tab === "Overview" && <Overview data={data} />}
        {data && tab === "Disease Trends" && (extras ? <Disease e={extras} /> : <p className="text-slate-500">Disease figures not yet generated.</p>)}
        {data && tab === "Recovery" && <Recovery data={data} />}
        {data && tab === "Priority" && (<>{extras && <PriorityMethod s={extras.sensitivity} />}<Priority data={data} /></>)}
        {data && tab === "Capacity" && (<>{extras && <ScenarioHeadline s={extras.scenario} />}<Capacity data={data} /></>)}
        {data && tab === "Workforce" && <Workforce data={data} />}
        {data && tab === "Efficiency" && (<>{extras && <ModelFit e={extras.efficiency} />}<Efficiency data={data} /></>)}
        {tab === "Forecast" && <ForecastView />}
        {data && tab === "Summary" && <Summary data={data} />}
        {tab === "Sustainability" && <Sustainability />}
        {data && tab === "Recommendations" && <Recommendations data={data} />}
      </main>
    </div>
  );
}