export default function Kpi({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200 sm:p-4">
      <p className="text-[11px] uppercase tracking-wide text-slate-500 sm:text-xs">{label}</p>
      <p className="mt-1 text-xl font-semibold text-navy sm:text-2xl">{value}</p>
      {note && <p className="mt-1 text-xs text-slate-500">{note}</p>}
    </div>
  );
}