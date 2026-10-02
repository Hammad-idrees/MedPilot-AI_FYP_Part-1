import { Alert } from "../../../components/ui/Alert";
import { getLabInterpretation } from "../services/decisionSupportService";
import { useRequest } from "../hooks/useRequest";
import { ReviewBanner } from "./ReviewBanner";

const URGENCY = {
  urgent: { label: "Urgent", chip: "bg-rose-700 text-white", edge: "border-l-rose-600" },
  soon: { label: "Soon", chip: "bg-amber-700 text-white", edge: "border-l-amber-500" },
  routine: { label: "Routine", chip: "bg-slate-500 text-white", edge: "border-l-slate-400" },
};

const fmtDate = (iso) => new Date(iso).toLocaleDateString(undefined, { dateStyle: "medium" });

export function LabPatternCard({ pattern }) {
  const urgency = URGENCY[pattern.urgency] ?? URGENCY.routine;
  return (
    <article className={`rounded-xl border border-slate-200 border-l-4 ${urgency.edge} bg-white p-4`} aria-label={`${urgency.label}: ${pattern.title}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${urgency.chip}`}>{urgency.label}</span>
        <h4 className="text-sm font-bold text-slate-900">{pattern.title}</h4>
      </div>

      <ul className="mt-2 flex flex-wrap gap-2">
        {pattern.findings.map((f) => (
          <li key={f.testCode} className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-700">
            {f.testName}: <span className="font-semibold">{f.value} {f.unit}</span> ({f.flag.replaceAll("_", " ").toLowerCase()}, {fmtDate(f.reportDate)})
            {f.stale ? <span className="ml-1 font-semibold text-amber-700">older than 3 months</span> : null}
          </li>
        ))}
      </ul>

      <h5 className="mt-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Suggested next</h5>
      <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-slate-800">
        {pattern.suggestedTests.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-slate-600">{pattern.rationale}</p>
      <p className="mt-1 text-[11px] text-slate-500">{pattern.basis}</p>
    </article>
  );
}

/** Follow-up tests suggested by this patient's recorded lab results. Loads when shown. */
export function LabInterpretationPanel({ patientId }) {
  const { data, error, isLoading } = useRequest(patientId ? `labs|${patientId}` : null, (token) => getLabInterpretation(token, patientId));

  if (!patientId) return null;
  return (
    <section className="space-y-3" aria-label="Lab interpretation">
      <div>
        <h3 className="text-sm font-bold text-slate-900">Lab interpretation</h3>
        <p className="text-xs text-slate-500">Patterns in the latest results and the tests that usually come next.</p>
      </div>

      {isLoading ? <p className="text-sm text-slate-500">Reading results...</p> : null}
      {error ? (
        <Alert tone="error" title="Could not interpret results">
          {error.message || "Request failed"}
        </Alert>
      ) : null}

      {data ? (
        <>
          {data.patterns.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500">
              {data.resultCount === 0 ? "No lab results are recorded for this patient." : "No pattern in the recorded results suggests further tests."}
            </p>
          ) : (
            <div className="space-y-3">
              {data.patterns.map((p) => (
                <LabPatternCard key={p.id} pattern={p} />
              ))}
            </div>
          )}
          <ReviewBanner reviewStatus={data.reviewStatus}>{data.disclaimer}</ReviewBanner>
        </>
      ) : null}
    </section>
  );
}
