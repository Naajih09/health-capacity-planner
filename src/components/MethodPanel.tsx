export default function MethodPanel({
  formula, filter, period, caveat,
}: { formula: string; filter: string; period: string; caveat: string }) {
  return (
    <details className="mt-3 rounded-md bg-slate-50 p-3 text-xs text-slate-600">
      <summary className="cursor-pointer font-medium text-slate-700">How this is calculated</summary>
      <dl className="mt-2 space-y-1">
        <div><dt className="inline font-semibold">Formula: </dt><dd className="inline">{formula}</dd></div>
        <div><dt className="inline font-semibold">Filter: </dt><dd className="inline">{filter}</dd></div>
        <div><dt className="inline font-semibold">Period: </dt><dd className="inline">{period}</dd></div>
        <div><dt className="inline font-semibold">Caveat: </dt><dd className="inline">{caveat}</dd></div>
      </dl>
    </details>
  );
}
