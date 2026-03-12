export function PatientCard({ patient, onClick, isSelected }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "w-full text-left rounded-2xl border bg-(--card) p-5 shadow-sm transition",
        "hover:border-(--primary) hover:shadow-md",
        isSelected ? "border-(--primary) ring-2 ring-(--primary)" : "border-(--border)",
      ].join(" ")}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-base font-semibold text-(--text)">
            {patient.fullName}
          </div>
          <div className="mt-1 text-xs text-(--muted)">
            Patient ID: <span className="font-medium">{patient.id}</span>
          </div>
        </div>
        <span className="rounded-full bg-(--badge) px-3 py-1 text-xs font-semibold text-(--text)">
          {patient.bloodGroup}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-lg bg-(--bg) p-3">
          <div className="text-xs text-(--timestamp)">CNIC</div>
          <div className="mt-0.5 font-medium text-(--text)">{patient.cnic}</div>
        </div>
        <div className="rounded-lg bg-(--bg) p-3">
          <div className="text-xs text-(--timestamp)">Gender</div>
          <div className="mt-0.5 font-medium text-(--text)">{patient.gender}</div>
        </div>
      </div>
    </button>
  );
}

