import { useEffect, useMemo, useState } from "react";
import { runSafetyCheck } from "../utils/drugSafetyChecker";
import { SEVERITY_META } from "./constants";

function FlagCard({ flag, type, index, overrides, onOverride }) {
  const meta = SEVERITY_META[flag.severity] || SEVERITY_META.info;
  const id = `${type}-${index}`;
  const overridden = !!overrides[id];
  const [showInput, setShowInput] = useState(false);
  const [reason, setReason] = useState("");

  return (
    <div className={`rounded-xl border ${meta.card} px-4 py-3 ${overridden ? "opacity-60" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 flex-1">
          <span className={`mt-0.5 shrink-0 rounded-full px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider ${meta.pill}`}>
            {meta.label}
          </span>
          <p className="text-sm text-slate-800">{flag.message}</p>
        </div>
        {!overridden ? (
          <button
            type="button"
            onClick={() => setShowInput((v) => !v)}
            className="shrink-0 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold text-slate-600 hover:bg-slate-50 transition-colors"
          >
            Override
          </button>
        ) : (
          <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">
            Acknowledged
          </span>
        )}
      </div>
      {showInput && !overridden && (
        <div className="mt-3 flex gap-2">
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="State clinical reason for proceeding…"
            className="flex-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs outline-none focus:border-amber-500"
          />
          <button
            type="button"
            disabled={!reason.trim()}
            onClick={() => { onOverride(id, reason.trim()); setShowInput(false); }}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
              reason.trim()
                ? "bg-amber-500 text-white hover:bg-amber-600"
                : "cursor-not-allowed bg-slate-200 text-slate-400"
            }`}
          >
            Confirm
          </button>
        </div>
      )}
      {overridden && (
        <p className="mt-1.5 text-[11px] text-slate-500 italic">Reason: {overrides[id]}</p>
      )}
    </div>
  );
}

const CheckIcon = () => (
  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

function Section({ title, icon, flags, type, overrides, onOverride, emptyMsg }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-3">
        <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${flags.length ? "bg-red-50 text-red-600" : "bg-slate-100 text-slate-400"}`}>
          {icon}
        </span>
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        <span className={`ml-auto rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
          flags.length ? "bg-red-100 text-red-700" : "bg-slate-100 text-slate-500"
        }`}>
          {flags.length} flag{flags.length !== 1 ? "s" : ""}
        </span>
      </div>
      <div className="p-4 space-y-2">
        {flags.length === 0 ? (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-100 px-4 py-3">
            <span className="text-emerald-500 shrink-0"><CheckIcon /></span>
            <span className="text-xs font-semibold text-emerald-700">{emptyMsg}</span>
          </div>
        ) : (
          flags.map((f, i) => (
            <FlagCard key={i} flag={f} type={type} index={i} overrides={overrides} onOverride={onOverride} />
          ))
        )}
      </div>
    </div>
  );
}

export function Step2_SafetyCheck({ prescription, existingMeds, patient, overrides, onOverride, onBack, onNext }) {
  const [running, setRunning] = useState(true);

  const results = useMemo(
    () => runSafetyCheck({ prescription, existingMeds, patient }),
    [prescription, existingMeds, patient],
  );

  /* Simulate a brief analysis delay for UX */
  useEffect(() => {
    const t = setTimeout(() => setRunning(false), 1600);
    return () => clearTimeout(t);
  }, []);

  const { summary } = results;

  /* Block "Continue" if any critical flag is still unacknowledged */
  const pendingCritical = summary.critical > 0 && (() => {
    const criticalIds = [
      ...results.interactions.filter((f) => f.severity === "critical").map((_, i) => `interactions-${i}`),
      ...results.allergyFlags.filter((f) => f.severity === "critical").map((_, i) => `allergy-${i}`),
      ...results.contraindications.filter((f) => f.severity === "critical").map((_, i) => `contraindication-${i}`),
      ...results.duplicates.filter((f) => f.severity === "critical").map((_, i) => `duplicate-${i}`),
    ];
    return criticalIds.some((id) => !overrides[id]);
  })();

  if (running) {
    return (
      <div className="flex flex-col items-center gap-5 py-24 text-center">
        <div className="relative flex h-20 w-20 items-center justify-center">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-200 opacity-50" />
          <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-blue-600 shadow-lg shadow-blue-200">
            <svg className="h-8 w-8 animate-spin text-white" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
              <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
            </svg>
          </div>
        </div>
        <div>
          <p className="text-base font-bold text-slate-900">Running Safety Analysis…</p>
          <p className="text-sm text-slate-500">
            Checking {prescription.length} drug{prescription.length !== 1 ? "s" : ""} against{" "}
            {existingMeds.length} existing medication{existingMeds.length !== 1 ? "s" : ""},
            allergies and conditions
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Summary banner */}
      <div className={`flex items-center gap-4 rounded-2xl border px-5 py-4 shadow-sm ${
        summary.critical > 0
          ? "border-red-200 bg-red-50/70"
          : summary.total > 0
          ? "border-amber-200 bg-amber-50/60"
          : "border-emerald-200 bg-emerald-50/60"
      }`}>
        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white shadow ${
          summary.critical > 0 ? "bg-red-500" : summary.total > 0 ? "bg-amber-500" : "bg-emerald-500"
        }`}>
          {summary.critical > 0 ? (
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            </svg>
          ) : summary.total > 0 ? (
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          ) : (
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          )}
        </div>
        <div className="flex-1">
          <p className={`font-extrabold text-base ${
            summary.critical > 0 ? "text-red-800" : summary.total > 0 ? "text-amber-800" : "text-emerald-800"
          }`}>
            {summary.critical > 0
              ? `${summary.critical} Critical Flag${summary.critical > 1 ? "s" : ""} — Review Required`
              : summary.total > 0
              ? `${summary.total} Warning${summary.total > 1 ? "s" : ""} — Review Recommended`
              : "No Safety Issues Found"}
          </p>
          <p className={`text-sm ${
            summary.critical > 0 ? "text-red-700" : summary.total > 0 ? "text-amber-700" : "text-emerald-700"
          }`}>
            {summary.critical > 0
              ? "All critical flags must be acknowledged with a clinical reason before proceeding."
              : summary.total > 0
              ? "Review the warnings below and acknowledge if clinically appropriate."
              : "The prescription appears safe based on available data."}
          </p>
        </div>

        {/* Pill counts */}
        {summary.total > 0 && (
          <div className="hidden flex-col items-end gap-1 sm:flex">
            {summary.critical > 0 && (
              <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-bold text-red-700">
                {summary.critical} critical
              </span>
            )}
            {summary.warning > 0 && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
                {summary.warning} warning
              </span>
            )}
            {summary.info > 0 && (
              <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
                {summary.info} info
              </span>
            )}
          </div>
        )}
      </div>

      {/* 4 Sections */}
      <Section
        title="Drug–Drug Interactions"
        type="interactions"
        flags={results.interactions}
        overrides={overrides}
        onOverride={onOverride}
        emptyMsg="No drug–drug interactions detected"
        icon={
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        }
      />

      <Section
        title="Allergy Conflicts"
        type="allergy"
        flags={results.allergyFlags}
        overrides={overrides}
        onOverride={onOverride}
        emptyMsg="No allergy conflicts detected"
        icon={
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
          </svg>
        }
      />

      <Section
        title="Contraindications"
        type="contraindication"
        flags={results.contraindications}
        overrides={overrides}
        onOverride={onOverride}
        emptyMsg="No contraindications found for this patient's conditions"
        icon={
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
          </svg>
        }
      />

      <Section
        title="Duplicate Therapy"
        type="duplicate"
        flags={results.duplicates}
        overrides={overrides}
        onOverride={onOverride}
        emptyMsg="No duplicate therapy detected"
        icon={
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
        }
      />

      {/* Nav buttons */}
      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-all"
        >
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={pendingCritical}
          className={[
            "flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-bold shadow-md transition-all",
            !pendingCritical
              ? "bg-blue-600 text-white shadow-blue-200 hover:bg-blue-700 active:scale-[0.98]"
              : "cursor-not-allowed bg-slate-200 text-slate-400",
          ].join(" ")}
        >
          {pendingCritical
            ? "Acknowledge all critical flags to continue"
            : "Continue to Dosage Review"}
          {!pendingCritical && (
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}
