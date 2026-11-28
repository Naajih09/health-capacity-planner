import type { ReactNode } from "react";
import MethodPanel from "./MethodPanel";

// Every chart goes through this wrapper, so none can ship without its method note and footer.
export default function ChartCard({
  title, subtitle, method, children,
}: { title: string; subtitle: string; method: { formula: string; filter: string; period: string; caveat: string };
   children: ReactNode }) {
  return (
    <section className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5">
      <h2 className="text-base font-semibold text-navy">{title}</h2>
      <p className="mb-3 text-sm text-slate-500">{subtitle}</p>
      <div className="h-64 w-full sm:h-72">{children}</div>
      <MethodPanel {...method} />
      <p className="mt-3 text-xs text-slate-400">Synthetic dataset, not real-world evidence.</p>
    </section>
  );
}