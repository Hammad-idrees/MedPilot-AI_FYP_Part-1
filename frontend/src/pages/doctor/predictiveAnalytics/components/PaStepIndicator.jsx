const STEPS = [
  { n: 1, short: "Data Input",    label: "Patient Selection & Data Input" },
  { n: 2, short: "Risk Results",  label: "Risk Stratification Results" },
  { n: 3, short: "Intervention",  label: "Intervention & Outcome" },
];

export function PaStepIndicator({ current }) {
  return (
    <div className="flex items-center gap-0">
      {STEPS.map((s, i) => {
        const done    = current > s.n;
        const active  = current === s.n;
        const pending = current < s.n;
        return (
          <div key={s.n} className="flex items-center">
            {i > 0 && (
              <div className={`h-0.5 w-8 transition-colors md:w-16 ${done || active ? "bg-blue-500" : "bg-slate-200"}`} />
            )}
            <div className="flex flex-col items-center gap-1">
              <div className={[
                "flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold transition-all duration-200",
                done    ? "bg-emerald-500 text-white shadow-sm shadow-emerald-200" : "",
                active  ? "bg-blue-600 text-white shadow-md shadow-blue-200 ring-4 ring-blue-100" : "",
                pending ? "bg-slate-100 text-slate-400" : "",
              ].join(" ")}>
                {done ? (
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                ) : s.n}
              </div>
              <span className={`hidden text-[10px] font-semibold md:block ${
                active ? "text-blue-700" : done ? "text-emerald-600" : "text-slate-400"
              }`}>
                {s.short}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
