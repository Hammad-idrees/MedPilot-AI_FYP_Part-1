function Field({ label, value }) {
  return (
    <div className="min-w-0">
      <div className="text-[9px] font-bold uppercase tracking-widest text-slate-500">
        {label}
      </div>
      <div className="mt-0.5 truncate text-xs font-semibold text-slate-700">
        {value || "—"}
      </div>
    </div>
  );
}

export function PatientSummaryCard({ patient, age }) {
  if (!patient) return null;

  const initials = (patient.fullName || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");

  const allergies = (patient.allergies || "").trim();
  const chronic = (patient.chronicDiseases || "").trim();

  return (
    <div className="rounded-xl border border-blue-100 bg-linear-to-br from-blue-50/70 via-white to-sky-50/60 p-3 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white shadow-sm">
          {initials || "?"}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate text-sm font-bold text-slate-900">
              {patient.fullName}
            </span>
            <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
              ID #{patient.id}
            </span>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-3">
            <Field label="Age" value={age ? `${age} yrs` : null} />
            <Field label="Sex" value={patient.gender} />
            <Field label="Blood" value={patient.bloodGroup} />
          </div>
          {(allergies || chronic) && (
            <div className="mt-2 space-y-1">
              {allergies && (
                <div className="flex items-start gap-1.5 text-[11px] text-rose-700">
                  <span className="rounded bg-rose-100 px-1.5 py-0.5 font-semibold uppercase tracking-wider text-[9px]">
                    Allergies
                  </span>
                  <span className="text-slate-700">{allergies}</span>
                </div>
              )}
              {chronic && (
                <div className="flex items-start gap-1.5 text-[11px] text-amber-700">
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 font-semibold uppercase tracking-wider text-[9px]">
                    Chronic
                  </span>
                  <span className="text-slate-700">{chronic}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
