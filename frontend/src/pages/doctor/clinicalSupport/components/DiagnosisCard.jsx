import { useState } from "react";
import { TreatmentPlanPanel } from "../../../../features/decisionSupport/components/TreatmentPlanPanel";
import { ConfidenceRing } from "./ConfidenceRing";
import { SectionLabel } from "./SectionLabel";
import { literaturePath, diagnosisSearchQuery } from "../../../../features/literature/utils/queries";
import { URGENCY_META } from "./constants";

const IconCheck = () => (
  <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
  </svg>
);

const IconX = () => (
  <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const IconFlask = () => (
  <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"
    />
  </svg>
);

const IconBrain = () => (
  <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
    />
  </svg>
);

function ConfidenceMeter({ value }) {
  const pct = Math.min(100, Math.max(0, Number(value) || 0));
  const color =
    pct >= 70
      ? "from-blue-500 to-indigo-500"
      : pct >= 45
      ? "from-amber-400 to-orange-400"
      : "from-slate-300 to-slate-400";
  return (
    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
      <div
        className={`h-full rounded-full bg-linear-to-r ${color} transition-[width] duration-700 ease-out`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function DiagnosisCard({ d, index, patientId }) {
  const urgency = URGENCY_META[d.urgency] || URGENCY_META.routine;
  const [open, setOpen] = useState(index === 0);
  const rank = d.rank ?? index + 1;
  const isTop = rank === 1;

  return (
    <div
      className={[
        "group relative overflow-hidden rounded-xl border bg-white transition-all duration-200",
        isTop
          ? "border-blue-200 shadow-md ring-1 ring-blue-100/60"
          : open
          ? "border-blue-200 shadow-md"
          : "border-slate-200 shadow-sm hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md",
      ].join(" ")}
    >
      {isTop ? (
        <div className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-blue-200/30 blur-3xl" />
      ) : null}

      <div className={`absolute inset-y-0 left-0 w-1 ${urgency.accentBar}`} />

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={[
          "flex w-full items-center gap-4 px-5 py-4 pl-6 text-left",
          isTop ? "bg-linear-to-br from-blue-50/40 via-white to-sky-50/30" : "",
        ].join(" ")}
      >
        <div
          className={[
            "flex shrink-0 items-center justify-center rounded-full text-base font-bold transition",
            isTop
              ? "h-11 w-11 bg-blue-600 text-white shadow-lg shadow-blue-200"
              : "h-10 w-10 bg-slate-100 text-slate-600 group-hover:bg-blue-100 group-hover:text-blue-700",
          ].join(" ")}
        >
          {rank}
        </div>

        <div className="min-w-0 flex-1">
          {isTop ? (
            <div className="mb-0.5 flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.14em] text-blue-600">
              <svg
                className="h-3 w-3"
                fill="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.539 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.196-1.539-1.118l1.518-4.674a1 1 0 00-.363-1.118L2.075 10.1c-.783-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.518-4.674z" />
              </svg>
              Top differential
            </div>
          ) : null}
          <div className="flex flex-wrap items-center gap-2">
            <h3
              className={[
                "leading-tight font-bold text-slate-900",
                isTop ? "text-lg" : "text-base",
              ].join(" ")}
            >
              {d.diagnosis}
            </h3>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${urgency.pillCls}`}
            >
              {urgency.label}
            </span>
          </div>

          {!open && d.evidenceFor?.length > 0 ? (
            <p className="mt-1 truncate text-xs text-slate-500">
              <span className="font-semibold text-emerald-600">Why: </span>
              {d.evidenceFor.slice(0, 3).join(" • ")}
            </p>
          ) : null}

          <ConfidenceMeter value={d.confidence} />
        </div>

        <ConfidenceRing value={d.confidence} size={isTop ? 64 : 56} />

        <svg
          className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      <div
        className={[
          "grid transition-all duration-300 ease-out",
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
        ].join(" ")}
      >
        <div className="overflow-hidden">
          <div className="space-y-4 border-t border-slate-100 px-5 pb-5 pt-4 pl-6">
            {d.reasoning ? (
              <div className="rounded-lg bg-slate-50 p-3">
                <SectionLabel icon={<IconBrain />}>Clinical reasoning</SectionLabel>
                <p className="text-xs leading-relaxed text-slate-700">{d.reasoning}</p>
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              {d.evidenceFor?.length > 0 ? (
                <div className="rounded-lg border border-emerald-100 bg-emerald-50/50 p-3">
                  <SectionLabel
                    icon={
                      <span className="text-emerald-500">
                        <IconCheck />
                      </span>
                    }
                  >
                    Supporting features
                  </SectionLabel>
                  <ul className="space-y-1">
                    {d.evidenceFor.map((f, i) => (
                      <li key={i} className="flex items-start gap-1.5 text-xs text-slate-700">
                        <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-emerald-500" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {d.evidenceAgainst?.length > 0 ? (
                <div className="rounded-lg border border-rose-100 bg-rose-50/40 p-3">
                  <SectionLabel
                    icon={
                      <span className="text-rose-500">
                        <IconX />
                      </span>
                    }
                  >
                    Against
                  </SectionLabel>
                  <ul className="space-y-1">
                    {d.evidenceAgainst.map((f, i) => (
                      <li key={i} className="flex items-start gap-1.5 text-xs text-slate-700">
                        <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-rose-400" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>

            {diagnosisSearchQuery(d.diagnosis) ? (
              <a
                href={literaturePath(d.diagnosis)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline"
              >
                Search the literature for {d.diagnosis}
                <span className="sr-only"> (opens PubMed results in a new tab)</span>
              </a>
            ) : null}

            {d.recommendedNextTests?.length > 0 ? (
              <div>
                <SectionLabel icon={<IconFlask />}>Recommended next tests</SectionLabel>
                <div className="flex flex-wrap gap-1.5">
                  {d.recommendedNextTests.map((t, i) => (
                    <span
                      key={i}
                      className="rounded-md border border-blue-100 bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 transition hover:-translate-y-0.5 hover:bg-blue-100"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            {patientId ? <TreatmentPlanPanel patientId={patientId} selection={{ diagnosis: d.diagnosis }} /> : null}
          </div>
        </div>
      </div>
    </div>
  );
}
