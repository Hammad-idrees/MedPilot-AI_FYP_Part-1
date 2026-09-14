import { useState } from "react";

const RISK_COLORS = {
  high:   "border-red-200 bg-red-50/60 text-red-700",
  medium: "border-amber-200 bg-amber-50/60 text-amber-700",
  low:    "border-emerald-200 bg-emerald-50/40 text-emerald-700",
};

const OUTCOME_PROJECTIONS = {
  high:   { without: 80, withTreatment: 30 },
  medium: { without: 50, withTreatment: 18 },
  low:    { without: 20, withTreatment: 8  },
};

/* ── Outcome Comparison Bar ── */
function OutcomeBar({ label, value, color }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-600">{label}</span>
        <span className={`text-xs font-bold ${color}`}>{value}%</span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-[width] duration-700 ${color.includes("red") ? "bg-red-400" : "bg-emerald-500"}`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

/* ── Single condition intervention card ── */
function ConditionInterventionCard({ result }) {
  const [checked, setChecked] = useState([]);
  const [referred, setReferred] = useState(false);
  const [referReason, setReferReason] = useState("");
  const proj = OUTCOME_PROJECTIONS[result.category];

  const toggle = (idx) =>
    setChecked((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );

  return (
    <div className={`rounded-2xl border ${RISK_COLORS[result.category]} shadow-sm overflow-hidden`}>
      {/* Title */}
      <div className="flex items-center gap-3 border-b border-white/50 px-5 py-4">
        <span className="text-2xl">{result.icon}</span>
        <div className="flex-1 min-w-0">
          <p className="font-extrabold text-slate-900">{result.condition}</p>
          <p className={`text-xs font-semibold capitalize ${RISK_COLORS[result.category].split(" ").at(-1)}`}>
            {result.category} risk — score {result.score}/100
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider ring-1 ${RISK_COLORS[result.category]}`}>
          {result.category}
        </span>
      </div>

      <div className="grid gap-5 p-5 lg:grid-cols-2">
        {/* Interventions checklist */}
        <div>
          <p className="mb-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">Recommended Interventions</p>
          <div className="space-y-2">
            {result.interventions.map((item, i) => (
              <label key={i} className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 transition-colors ${
                checked.includes(i)
                  ? "border-blue-200 bg-blue-50 text-blue-800"
                  : "border-slate-100 bg-white text-slate-700 hover:border-slate-200"
              }`}>
                <input type="checkbox" checked={checked.includes(i)} onChange={() => toggle(i)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-blue-600"/>
                <span className={`text-sm leading-snug font-medium ${checked.includes(i) ? "line-through opacity-60" : ""}`}>
                  {item}
                </span>
              </label>
            ))}
          </div>
          <p className="mt-2 text-[10px] text-slate-400">
            {checked.length}/{result.interventions.length} acknowledged
          </p>
        </div>

        {/* Right column: Outcome + Refer */}
        <div className="space-y-4">
          {/* Outcome comparison */}
          <div className="rounded-xl border border-slate-100 bg-white p-4">
            <p className="mb-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">
              Treatment Outcome Projection (5 yr)
            </p>
            <div className="space-y-3">
              <OutcomeBar label="Without intervention" value={proj.without} color="text-red-600" />
              <OutcomeBar label="With intervention"    value={proj.withTreatment} color="text-emerald-600" />
            </div>
            <p className="mt-3 text-xs font-semibold text-emerald-700">
              ↓ {proj.without - proj.withTreatment}% reduction in event probability with recommended interventions
            </p>
          </div>

          {/* Refer / Escalate */}
          <div className="rounded-xl border border-slate-100 bg-white p-4">
            <p className="mb-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">
              Refer or Escalate
            </p>
            <label className="mb-3 flex cursor-pointer items-center gap-2">
              <input type="checkbox" checked={referred} onChange={() => setReferred((v) => !v)}
                className="h-4 w-4 accent-blue-600"/>
              <span className="text-sm font-semibold text-slate-700">Flag for specialist referral</span>
            </label>
            {referred && (
              <div className="space-y-2">
                <input type="text" value={referReason}
                  onChange={(e) => setReferReason(e.target.value)}
                  placeholder="Reason for referral (optional)…"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"/>
                <span className="block rounded-lg bg-blue-50 px-3 py-1.5 text-[11px] font-semibold text-blue-700">
                  ✓ Referral flag will be included in the exported report
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Export / Save panel ── */
function SaveExportPanel({ selectedPatient, results, onSave }) {
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    onSave?.();
  };

  return (
    <div className="rounded-2xl border border-blue-200 bg-linear-to-br from-blue-50 to-indigo-50 p-5 shadow-sm">
      <h3 className="mb-1 flex items-center gap-2 text-sm font-bold text-slate-900">
        <svg className="h-4 w-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
        </svg>
        Save & Export Report
      </h3>
      <p className="mb-4 text-xs text-slate-500">
        Report will include patient profile, all risk scores, interventions, referral flags, and outcome projections.
      </p>

      {/* Summary */}
      <div className="mb-4 rounded-xl border border-blue-100 bg-white/70 px-4 py-3 text-sm text-slate-700">
        <p className="font-semibold">{selectedPatient?.fullName}</p>
        <p className="text-xs text-slate-500">
          {results.length} condition(s) assessed · {results.filter(r => r.category === "high").length} High · {results.filter(r => r.category === "medium").length} Medium · {results.filter(r => r.category === "low").length} Low
        </p>
        <p className="mt-1 text-xs text-slate-400">Generated on {new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" })}</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={handleSave}
          disabled={saved}
          className={[
            "flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold shadow transition-all",
            saved
              ? "cursor-default bg-emerald-500 text-white"
              : "bg-blue-600 text-white shadow-blue-200 hover:bg-blue-700 active:scale-[0.98]",
          ].join(" ")}>
          {saved ? (
            <>
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7"/>
              </svg>
              Saved to Record
            </>
          ) : (
            <>
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"/>
              </svg>
              Save to Patient Record
            </>
          )}
        </button>

        <button type="button"
          onClick={() => window.print()}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 shadow transition-all">
          <svg className="h-4 w-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"/>
          </svg>
          Print / Export PDF
        </button>
      </div>
    </div>
  );
}

export function Step3_Intervention({ results, selectedPatient, onBack }) {
  return (
    <div className="space-y-5">
      {results.map((r) => (
        <ConditionInterventionCard key={r.condition} result={r} />
      ))}

      <SaveExportPanel selectedPatient={selectedPatient} results={results} />

      <div className="pt-2">
        <button type="button" onClick={onBack}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-all">
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/>
          </svg>
          Back to Risk Results
        </button>
      </div>
    </div>
  );
}
