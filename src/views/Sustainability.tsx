// States what the dataset can and cannot measure for sustainability and resource use.
export default function Sustainability() {
  return (
    <section className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 sm:p-5">
      <h2 className="text-base font-semibold text-emerald-900">Sustainability and resource use: data gap</h2>
      <p className="mt-2 text-sm text-slate-700">
        The current dataset has no direct measures of medical supplies, procurement, clinical waste, electricity or water use, so this dashboard cannot assess those parts of the brief.
      </p>
      <p className="mt-3 text-sm font-medium text-slate-800">To assess them, add:</p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
        <li>Medicine inventory and expiry records, to measure wastage and stock-outs.</li>
        <li>Procurement volumes and costs, to measure unnecessary purchasing.</li>
        <li>Clinical waste tonnage by facility.</li>
        <li>Facility-level energy and water use.</li>
        <li>Country healthcare emissions (the Lancet Countdown indicator 3.5.1, pending download).</li>
      </ul>
    </section>
  );
}