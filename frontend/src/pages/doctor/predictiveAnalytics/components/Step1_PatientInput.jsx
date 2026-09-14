import { useMemo } from "react";
import { DEMO_LAB_REPORTS } from "./demoData";

function calcAge(dob) {
  if (!dob) return null;
  const d = new Date(dob);
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age >= 0 ? age : null;
}

/* ── Patient Profile Snapshot ── */
function ProfileSnapshot({ patient }) {
  if (!patient) return null;
  const age = calcAge(patient.dateOfBirth);
  const allergies =
    patient.allergies
      ?.split(",")
      .map((a) => a.trim())
      .filter(Boolean) || [];
  const conditions =
    patient.chronicDiseases
      ?.split(",")
      .map((c) => c.trim())
      .filter(Boolean) || [];

  const chips = [
    { label: "Age", value: age != null ? `${age} yrs` : "—", accent: "blue" },
    { label: "Gender", value: patient.gender || "—", accent: "slate" },
    {
      label: "Weight",
      value: patient.weight ? `${patient.weight} kg` : "—",
      accent: "slate",
    },
    { label: "Blood", value: patient.bloodGroup || "—", accent: "slate" },
  ];

  return (
    <div className="rounded-2xl border border-blue-100 bg-linear-to-br from-blue-50/60 to-indigo-50/40 p-4 shadow-sm">
      <div className="mb-3 flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-extrabold text-white shadow">
          {(patient.fullName || "P")
            .split(" ")
            .filter(Boolean)
            .slice(0, 2)
            .map((p) => p[0])
            .join("")}
        </div>
        <div>
          <p className="text-sm font-extrabold text-slate-900">
            {patient.fullName}
          </p>
          <p className="text-[11px] text-slate-500">ID #{patient.id}</p>
        </div>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {chips.map(({ label, value, accent }) => {
          const cls = {
            blue: "border-blue-200 bg-blue-50 text-blue-800",
            slate: "border-slate-200 bg-white text-slate-700",
          }[accent];
          return (
            <div key={label} className={`rounded-xl border px-2.5 py-2 ${cls}`}>
              <div className="text-[9px] font-bold uppercase tracking-widest opacity-60">
                {label}
              </div>
              <div className="mt-0.5 text-sm font-bold">{value}</div>
            </div>
          );
        })}
      </div>
      {conditions.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {conditions.map((c) => (
            <span
              key={c}
              className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700"
            >
              {c}
            </span>
          ))}
        </div>
      )}
      {allergies.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {allergies.map((a) => (
            <span
              key={a}
              className="rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700"
            >
              {a}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Lab Reports Panel ── */
function StatusDot({ status }) {
  if (status === "high")
    return <span className="h-2 w-2 rounded-full bg-red-500" />;
  if (status === "low")
    return <span className="h-2 w-2 rounded-full bg-amber-500" />;
  return <span className="h-2 w-2 rounded-full bg-emerald-500" />;
}

function LabReportsPanel({ reports, selectedReportIds, onToggle }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 px-5 py-3">
        <h3 className="text-sm font-bold text-slate-900">Lab Reports</h3>
        <p className="text-xs text-slate-500">
          Select reports to use as model input data
        </p>
      </div>
      <div className="divide-y divide-slate-50">
        {reports.map((r) => {
          const isSelected = selectedReportIds.includes(r.id);
          const abnormal = r.rows.filter(
            (row) => row.status !== "normal",
          ).length;
          return (
            <label
              key={r.id}
              className={`flex cursor-pointer items-start gap-3 px-4 py-3 transition-colors ${isSelected ? "bg-blue-50/60" : "hover:bg-slate-50"}`}
            >
              <input
                type="checkbox"
                checked={isSelected}
                onChange={() => onToggle(r.id)}
                className="mt-0.5 h-4 w-4 accent-blue-600 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-slate-900">
                    {r.reportType}
                  </p>
                  {abnormal > 0 && (
                    <span className="rounded-full bg-red-100 px-2 py-0.5 text-[9px] font-bold text-red-700">
                      {abnormal} abnormal
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  {new Date(r.labDate).toLocaleDateString("en-GB", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {r.rows.slice(0, 4).map((row, i) => (
                    <span
                      key={i}
                      className="flex items-center gap-1 rounded-md border border-slate-100 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-600"
                    >
                      <StatusDot status={row.status} />
                      {row.testName}:{" "}
                      <span
                        className={`font-bold ${row.status === "high" ? "text-red-600" : row.status === "low" ? "text-amber-600" : "text-emerald-600"}`}
                      >
                        {row.value}
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            </label>
          );
        })}
      </div>
    </div>
  );
}

/* ── Data Completeness Indicator ── */
function CompletenessBar({ fields }) {
  const filled = fields.filter((f) => f.ok).length;
  const pct = Math.round((filled / fields.length) * 100);
  const color =
    pct >= 80
      ? "from-emerald-500 to-teal-500"
      : pct >= 50
        ? "from-amber-400 to-orange-400"
        : "from-red-400 to-rose-500";
  const label =
    pct >= 80
      ? "Sufficient data — ready to run model"
      : pct >= 50
        ? "Moderate data — results will have lower confidence"
        : "Insufficient data — add more inputs for accurate results";

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-900">Data Completeness</h3>
        <span
          className={`text-sm font-extrabold ${pct >= 80 ? "text-emerald-600" : pct >= 50 ? "text-amber-600" : "text-red-600"}`}
        >
          {pct}%
        </span>
      </div>
      <div className="mb-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full bg-linear-to-r ${color} transition-[width] duration-700`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p
        className={`mb-3 text-xs font-semibold ${pct >= 80 ? "text-emerald-700" : pct >= 50 ? "text-amber-700" : "text-red-700"}`}
      >
        {label}
      </p>
      <div className="grid grid-cols-2 gap-1.5">
        {fields.map((f) => (
          <div
            key={f.label}
            className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium ${f.ok ? "bg-emerald-50 text-emerald-700" : "bg-slate-50 text-slate-400"}`}
          >
            {f.ok ? (
              <svg
                className="h-3.5 w-3.5 shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.5}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            ) : (
              <svg
                className="h-3.5 w-3.5 shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v8m0 4h.01"
                />
              </svg>
            )}
            {f.label}
          </div>
        ))}
      </div>
    </div>
  );
}

export function Step1_PatientInput({
  patients,
  loadingPatients,
  patientId,
  onPatientChange,
  selectedPatient,
  selectedReportIds,
  onToggleReport,
  bp,
  setBp,
  bmi,
  setBmi,
  smoking,
  setSmoking,
  onNext,
}) {
  const patientOptions = useMemo(
    () =>
      patients.map((p) => ({
        value: String(p.id),
        label: `${p.fullName} — ID #${p.id}`,
      })),
    [patients],
  );

  const reports = DEMO_LAB_REPORTS;

  const completenessFields = [
    { label: "Patient selected", ok: !!patientId },
    { label: "Lab report(s) linked", ok: selectedReportIds.length > 0 },
    { label: "Blood pressure", ok: !!bp.trim() },
    { label: "BMI", ok: !!bmi && Number(bmi) > 0 },
    { label: "Smoking status", ok: !!smoking },
    { label: "Age on record", ok: !!selectedPatient?.dateOfBirth },
    { label: "Weight on record", ok: !!selectedPatient?.weight },
    { label: "Conditions on record", ok: !!selectedPatient?.chronicDiseases },
  ];

  const pct = Math.round(
    (completenessFields.filter((f) => f.ok).length /
      completenessFields.length) *
      100,
  );
  const canRun = patientId && selectedReportIds.length > 0 && pct >= 40;

  return (
    <div className="space-y-5">
      {/* Patient selector */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
          <svg
            className="h-4 w-4 text-blue-500"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
            />
          </svg>
          Select Patient
        </h3>
        <select
          value={patientId}
          disabled={loadingPatients}
          onChange={(e) => onPatientChange(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
        >
          <option value="">
            {loadingPatients
              ? "Loading patients…"
              : "— Select an assigned patient —"}
          </option>
          {patientOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      {selectedPatient && <ProfileSnapshot patient={selectedPatient} />}

      {patientId && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* LEFT */}
          <div className="space-y-4">
            <LabReportsPanel
              reports={reports}
              selectedReportIds={selectedReportIds}
              onToggle={onToggleReport}
            />
          </div>

          {/* RIGHT */}
          <div className="space-y-4">
            {/* Key manual inputs */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <svg
                  className="h-4 w-4 text-blue-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                  />
                </svg>
                Key Clinical Inputs
              </h3>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Blood Pressure (e.g. 130/85)
                </label>
                <input
                  type="text"
                  value={bp}
                  onChange={(e) => setBp(e.target.value)}
                  placeholder="Systolic / Diastolic"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  BMI
                </label>
                <input
                  type="number"
                  value={bmi}
                  onChange={(e) => setBmi(e.target.value)}
                  placeholder="e.g. 28.5"
                  min={10}
                  max={70}
                  step={0.1}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Smoking Status
                </label>
                <select
                  value={smoking}
                  onChange={(e) => setSmoking(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="">— Select —</option>
                  <option value="never">Never smoked</option>
                  <option value="former">Former smoker</option>
                  <option value="current">Current smoker</option>
                </select>
              </div>
            </div>

            <CompletenessBar fields={completenessFields} />
          </div>
        </div>
      )}

      <div className="flex justify-end pt-2">
        <button
          type="button"
          onClick={onNext}
          disabled={!canRun}
          className={[
            "flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold shadow-md transition-all",
            canRun
              ? "bg-blue-600 text-white shadow-blue-200 hover:bg-blue-700 active:scale-[0.98]"
              : "cursor-not-allowed bg-slate-200 text-slate-400",
          ].join(" ")}
        >
          Run Risk Assessment
          <svg
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 5l7 7-7 7"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}
