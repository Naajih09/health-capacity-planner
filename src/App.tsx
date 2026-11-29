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
  const [menuOpen, setMenuOpen] = useState(false);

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

  function choose(t: Tab) {
    setTab(t);
    setMenuOpen(false); // close the phone menu after choosing
  }

  const navItems = (
    <nav className="flex flex-col gap-1">
      {TABS.map((t) => (
        <button key={t} onClick={() => choose(t)} aria-current={tab === t ? "page" : undefined}
          className={`rounded-lg px-3 py-2.5 text-left text-sm ${tab === t ? "bg-violet-600 font-semibold text-white" : "text-slate-200 hover:bg-white/10"}`}>
          {t}
        </button>
      ))}
    </nav>
  );

  const brand = (
    <div className="mb-6 px-2">
      <p className="text-base font-semibold text-white">Health Capacity Planner</p>
      <p className="mt-1 text-xs text-slate-300">SDG 12: responsible resource use</p>
    </div>
  );

  const content = (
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
  );

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      {/* Phone menu: a backdrop and a slide-in panel. Hidden until the hamburger opens it. */}
      {menuOpen && (
        <button aria-label="Close menu" onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden" />
      )}
      <aside aria-label="Sections"
        className={`fixed inset-y-0 left-0 z-50 w-64 overflow-y-auto bg-[#1b2a4a] px-4 py-6 transition-transform lg:static lg:flex lg:min-h-screen lg:w-60 lg:flex-none lg:translate-x-0 lg:flex-col ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}>
        {brand}
        {navItems}
      </aside>

      <div className="min-w-0 flex-1">
        <SyntheticBanner />
        <header className="border-b border-slate-200 bg-white px-4 py-3 sm:px-8 sm:py-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-lg font-semibold text-[#4b2fa0] sm:text-xl">Health Capacity Strain and Recovery Planner</h1>
              <p className="text-xs text-slate-500 sm:text-sm">32 countries, 212 regions, 2018 to 2024. Supports SDG 12: responsible resource use in health care.</p>
            </div>
            {/* Hamburger: phones and tablets only. */}
            <button onClick={() => setMenuOpen(true)} aria-label="Open menu" aria-expanded={menuOpen}
              className="min-h-[44px] min-w-[44px] rounded-lg bg-[#1b2a4a] text-white lg:hidden">
              <span className="block text-xl leading-none">☰</span>
            </button>
          </div>
          <p className="mt-2 text-xs font-medium text-slate-600 lg:hidden">Current section: <span className="text-[#4b2fa0]">{tab}</span></p>
        </header>
        {content}
      </div>
    </div>
  );
}