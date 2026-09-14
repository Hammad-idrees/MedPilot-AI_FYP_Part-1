import { useMemo, useState } from "react";
import { DOSE_GUIDE } from "../data/drugDatabase";

function calcAge(dob) {
  if (!dob) return null;
  const d = new Date(dob);
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age >= 0 ? age : null;
}

function getDoseGuide(drugName) {
  const key = drugName.toLowerCase().replace(/\s+/g, "");
  for (const [k, v] of Object.entries(DOSE_GUIDE)) {
    if (key.includes(k)) return { key: k, ...v };
  }
  return null;
}

function parseDoseNumber(doseStr) {
  const m = String(doseStr).match(/[\d.]+/);
  return m ? parseFloat(m[0]) : null;
}

function StatusPill({ status }) {
  if (status === "ok") return (
    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">Within range</span>
  );
  if (status === "high") return (
    <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[10px] font-bold text-red-700">Above max</span>
  );
  if (status === "low") return (
    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-700">Below min</span>
  );
  return <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-500">No reference</span>;
}

function DrugDosageRow({ item, gfr, adjustments, onAdjust }) {
  const guide = getDoseGuide(item.drugName);
  const proposed = parseDoseNumber(item.dose);
  const unit = guide?.unit || "";

  const recommended = useMemo(() => {
    if (!guide) return null;
    let min = guide.adultMin;
    let max = guide.adultMax;
    if (guide.renalAdjust && gfr) {
      const g = Number(gfr);
      if (!isNaN(g) && g < 30) { min = Math.round(min * 0.5); max = Math.round(max * 0.5); }
      else if (!isNaN(g) && g < 60) { min = Math.round(min * 0.75); max = Math.round(max * 0.75); }
    }
    return { min, max };
  }, [guide, gfr]);

  const status = useMemo(() => {
    if (!recommended || proposed == null) return "unknown";
    if (proposed >= recommended.min && proposed <= recommended.max) return "ok";
    if (proposed > recommended.max) return "high";
    return "low";
  }, [recommended, proposed]);

  const suggestion = useMemo(() => {
    if (status === "high" && recommended) return `Suggested: ${recommended.max} ${unit}`;
    if (status === "low"  && recommended) return `Suggested: ${recommended.min} ${unit}`;
    return null;
  }, [status, recommended, unit]);

  const currentAdj = adjustments[item.id] ?? item.dose;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-3">
        <div>
          <p className="text-sm font-extrabold text-slate-900">{item.drugName}</p>
          <p className="text-xs text-slate-500">{item.route} · {item.frequency} · {item.duration}</p>
        </div>
        <StatusPill status={status} />
      </div>
      <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-3">
        {/* Proposed */}
        <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Proposed Dose</p>
          <p className={`mt-1 text-xl font-extrabold ${status === "high" ? "text-red-600" : status === "low" ? "text-amber-600" : "text-slate-900"}`}>
            {item.dose}
          </p>
          {status !== "ok" && status !== "unknown" && (
            <p className={`mt-0.5 text-[11px] font-semibold ${status === "high" ? "text-red-500" : "text-amber-500"}`}>
              {status === "high" ? "Exceeds maximum" : "Below minimum"}
            </p>
          )}
        </div>

        {/* Recommended */}
        <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 px-4 py-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">Recommended Range</p>
          {recommended ? (
            <>
              <p className="mt-1 text-xl font-extrabold text-emerald-700">
                {recommended.min}–{recommended.max} {unit}
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-600">{guide?.note}</p>
            </>
          ) : (
            <p className="mt-1 text-sm text-slate-400">No reference data available</p>
          )}
        </div>

        {/* Adjustment */}
        <div className="rounded-xl border border-blue-100 bg-blue-50/50 px-4 py-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-blue-600">Adjusted Dose</p>
          <div className="mt-1 flex items-center gap-2">
            <input
              type="text"
              value={currentAdj}
              onChange={(e) => onAdjust(item.id, e.target.value)}
              className="w-full rounded-lg border border-blue-200 bg-white px-2.5 py-1.5 text-sm font-bold text-slate-900 outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-200"
            />
          </div>
          {suggestion && (
            <button type="button" onClick={() => onAdjust(item.id, suggestion.replace("Suggested: ", ""))}
              className="mt-1.5 text-[11px] font-semibold text-blue-600 hover:underline">
              {suggestion} — Apply
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function Step3_DosagePreview({ prescription, patient, adjustments, onAdjust, onBack, onNext }) {
  const age = calcAge(patient?.dateOfBirth);
  const [gfr, setGfr] = useState(patient?.gfr ?? "");
  const [hepatic, setHepatic] = useState(patient?.hepaticStatus ?? "Normal");

  return (
    <div className="space-y-5">
      {/* Patient parameters banner */}
      <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-4">
        {[
          { label: "Age",     value: age != null ? `${age} yrs` : "—" },
          { label: "Weight",  value: patient?.weight ? `${patient.weight} kg` : "—" },
          { label: "GFR (mL/min)", value: <input type="number" min={0} max={120} value={gfr} onChange={(e) => setGfr(e.target.value)} placeholder="Enter GFR" className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-sm outline-none focus:border-blue-400" /> },
          { label: "Hepatic Status", value: <select value={hepatic} onChange={(e) => setHepatic(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-sm outline-none focus:border-blue-400">
              {["Normal","Mild impairment","Moderate impairment","Severe impairment"].map((o) => <option key={o}>{o}</option>)}
            </select> },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5">
            <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400">{label}</p>
            <div className="mt-1 text-sm font-bold text-slate-800">{value}</div>
          </div>
        ))}
      </div>

      {/* Per-drug dosage rows */}
      <div className="space-y-4">
        {prescription.map((item) => (
          <DrugDosageRow key={item.id} item={item} gfr={gfr} adjustments={adjustments} onAdjust={onAdjust} />
        ))}
      </div>

      {/* Nav */}
      <div className="flex items-center justify-between pt-2">
        <button type="button" onClick={onBack}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>
        <button type="button" onClick={onNext}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-200 hover:bg-blue-700 active:scale-[0.98] transition-all">
          Generate Prescription
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>
  );
}
