import { Link } from "react-router-dom";
import { Alert } from "../../../../components/ui/Alert";
import { DifferentialList } from "./DifferentialList";
import { StatsStrip } from "./StatsStrip";
import { UrgentFlagsCard } from "./UrgentFlagsCard";
import { WorkupCard } from "./WorkupCard";
import { ExplainabilityPanel } from "../../../../features/decisionSupport/components/ExplainabilityPanel";
import { LabInterpretationPanel } from "../../../../features/decisionSupport/components/LabInterpretationPanel";
import { FollowUpAction } from "../../../../features/alerts/components/FollowUpAction";

function EmptyState() {
  return (
    <div className="flex h-full min-h-[260px] items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/60">
      <div className="text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-500">
          <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
            />
          </svg>
        </div>
        <p className="text-sm font-semibold text-slate-600">No diagnosis yet</p>
        <p className="mt-0.5 text-xs text-slate-500">
          Fill the form and run AI diagnosis to see ranked differentials here.
        </p>
      </div>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 rounded-2xl border border-blue-100 bg-blue-50/60 px-5 py-4">
        <svg className="h-5 w-5 shrink-0 animate-spin text-blue-500" fill="none" viewBox="0 0 24 24">
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
        </svg>
        <div>
          <p className="text-sm font-semibold text-slate-700">Running AI diagnosis…</p>
          <p className="text-xs text-slate-500">
            Generating ranked differentials, evidence and reasoning.
          </p>
        </div>
      </div>
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="animate-pulse rounded-xl border border-slate-200 bg-white p-4"
        >
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-slate-200" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-2/3 rounded bg-slate-200" />
              <div className="h-2 w-1/3 rounded bg-slate-100" />
              <div className="h-1.5 w-full rounded-full bg-slate-100" />
            </div>
            <div className="h-14 w-14 rounded-full bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

function MedSafetyCta({ patientId }) {
  const to = patientId
    ? `/doctor/medication-safety?patient=${encodeURIComponent(patientId)}`
    : "/doctor/medication-safety";
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-linear-to-br from-emerald-50/90 to-teal-50/70 p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-md shadow-emerald-200">
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"
            />
          </svg>
        </div>
        <div>
          <p className="text-sm font-bold text-emerald-900">Prescribe with safety checks</p>
          <p className="mt-0.5 text-xs text-emerald-800/90">
            Open the medication safety checker to add drugs, run interaction and allergy checks, review
            dosing, and generate a prescription.
          </p>
        </div>
      </div>
      <Link
        to={to}
        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-emerald-200 transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
      >
        Go to medication safety
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
        </svg>
      </Link>
    </div>
  );
}

export function DiagnosisResultsPanel({ running, error, support, patientId, patientName, onSave, saving, saved, savedReportId, saveError }) {
  if (running) return <LoadingState />;
  if (error) {
    return (
      <Alert tone="error" title="Diagnosis failed">
        {error.message || "Request failed"}
      </Alert>
    );
  }
  if (!support) return <EmptyState />;

  return (
    <div className="space-y-4">
      <MedSafetyCta patientId={patientId} />

      {/* Save diagnosis to patient record */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
        <div>
          <p className="text-sm font-bold text-slate-800">Save to patient record</p>
          <p className="text-xs text-slate-500">Attach this diagnosis report to the patient&apos;s profile.</p>
        </div>
        <button
          type="button"
          onClick={onSave}
          disabled={saving || saved}
          className={[
            "flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold shadow-sm transition-all",
            saved
              ? "cursor-default bg-emerald-100 text-emerald-700"
              : saving
              ? "cursor-not-allowed bg-slate-200 text-slate-500"
              : "bg-blue-600 text-white hover:bg-blue-700 active:scale-[0.98]",
          ].join(" ")}
        >
          {saving ? (
            <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
            </svg>
          ) : saved ? (
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          ) : (
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
            </svg>
          )}
          {saved ? "Saved" : saving ? "Saving…" : "Save Report"}
        </button>
      </div>
      {saveError && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700">{saveError}</p>
      )}
      {saved && savedReportId ? (
        <FollowUpAction
          patient={{ id: Number(patientId), fullName: patientName }}
          source={{ sourceType: "diagnosis", sourceId: savedReportId }}
          initialTask={support.differentials?.[0]?.diagnosis ? `Follow up: ${support.differentials[0].diagnosis}` : ""}
        />
      ) : null}

      <StatsStrip support={support} />

      {support.disclaimer ? (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          <svg
            className="mt-0.5 h-3.5 w-3.5 shrink-0"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
            />
          </svg>
          <span>{support.disclaimer}</span>
        </div>
      ) : null}

      <UrgentFlagsCard flags={support.urgentFlags} />
      <DifferentialList differentials={support.differentials || []} patientId={patientId} />
      <ExplainabilityPanel explainability={support.explainability} />
      <WorkupCard support={support} />
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <LabInterpretationPanel patientId={patientId} />
      </div>
    </div>
  );
}
