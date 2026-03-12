function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString();
}

function Field({ label, value }) {
  return (
    <div className="rounded-lg bg-(--bg) p-3">
      <div className="text-xs text-(--timestamp)">{label}</div>
      <div className="mt-0.5 text-sm font-medium text-(--text) wrap-break-word">
        {value ?? "—"}
      </div>
    </div>
  );
}

export function PatientDetailsPanel({ patient }) {
  if (!patient) {
    return (
      <div className="rounded-2xl border border-(--border) bg-(--card) p-6 shadow-sm">
        <div className="text-sm text-(--muted)">
          Select a patient card to view full details.
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-(--border) bg-(--card) p-6 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-lg font-semibold text-(--text)">
            {patient.fullName}
          </div>
          <div className="mt-1 text-sm text-(--muted)">
            Patient ID: <span className="font-medium">{patient.id}</span>
          </div>
        </div>
        <span className="rounded-full bg-(--badge) px-3 py-1 text-xs font-semibold text-(--text)">
          {patient.bloodGroup}
        </span>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
        <Field label="CNIC" value={patient.cnic} />
        <Field label="Phone number" value={patient.phoneNumber} />
        <Field label="Date of birth" value={formatDate(patient.dateOfBirth)} />
        <Field label="Gender" value={patient.gender} />
        <Field
          label="Allergies"
          value={patient.allergies ? patient.allergies : "None reported"}
        />
        <Field
          label="Chronic diseases"
          value={
            patient.chronicDiseases ? patient.chronicDiseases : "None reported"
          }
        />
        <Field label="Assigned doctor ID" value={patient.assignedDoctorId} />
        <Field label="Created" value={formatDate(patient.createdAt)} />
      </div>
    </div>
  );
}

