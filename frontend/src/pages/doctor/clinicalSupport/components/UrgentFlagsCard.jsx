export function UrgentFlagsCard({ flags = [] }) {
  if (!flags?.length) return null;
  return (
    <div className="overflow-hidden rounded-xl border border-red-200 bg-red-50">
      <div className="flex items-center gap-2 border-b border-red-100 bg-red-100/60 px-4 py-2.5">
        <svg className="h-4 w-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
          />
        </svg>
        <span className="text-xs font-bold uppercase tracking-widest text-red-700">
          Urgent flags · review immediately
        </span>
      </div>
      <ul className="space-y-1 px-4 py-3">
        {flags.map((f, i) => (
          <li key={i} className="flex items-start gap-2 text-xs text-red-800">
            <span className="mt-0.5 font-bold">▸</span>
            <span>{f}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
