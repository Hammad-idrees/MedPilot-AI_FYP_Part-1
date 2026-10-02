import { Link } from "react-router-dom";
import { Button } from "../../../../components/ui/Button";
import { Input } from "../../../../components/ui/Input";
import { Select } from "../../../../components/ui/Select";
import { PatientSummaryCard } from "./PatientSummaryCard";
import { SectionLabel } from "./SectionLabel";

function SymptomChips({ text }) {
  const chips = text
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (!chips.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {chips.map((s, i) => (
        <span
          key={`${s}-${i}`}
          className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700 ring-1 ring-blue-100"
        >
          {s}
        </span>
      ))}
    </div>
  );
}

export function PatientPresentationForm({
  patientOptions,
  patientId,
  selectedPatient,
  onPatientChange,
  age,
  setAge,
  gender,
  setGender,
  chiefComplaint,
  setChiefComplaint,
  symptomsText,
  setSymptomsText,
  vitals,
  setVitals,
  additionalNotes,
  setAdditionalNotes,
  onSubmit,
  canRun,
  running,
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 px-6 py-4">
        <h2 className="text-sm font-semibold text-slate-900">
          Patient &amp; Presentation
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Fill in all required fields then run the model, or{" "}
          <Link to="/doctor/interview" className="font-semibold text-blue-700 hover:underline">
            take a guided history
          </Link>{" "}
          to fill them in.
        </p>
      </div>
      <form className="space-y-5 px-6 py-5" onSubmit={onSubmit}>
        <div>
          <SectionLabel>Patient</SectionLabel>
          <Select
            label="Assigned patient"
            value={patientId}
            onChange={(e) => onPatientChange(e.target.value)}
            options={patientOptions}
            placeholder={
              patientOptions.length ? "Select patient" : "No assigned patients"
            }
            required
          />
          {selectedPatient ? (
            <div className="mt-3">
              <PatientSummaryCard patient={selectedPatient} age={age} />
            </div>
          ) : null}
        </div>

        <div>
          <SectionLabel>Demographics (auto-filled)</SectionLabel>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Age (years)"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              type="number"
              min="0"
              max="130"
              required
            />
            <Input
              label="Biological sex"
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              required
            />
          </div>
        </div>

        <div>
          <SectionLabel>Presentation</SectionLabel>
          <div className="space-y-3">
            <Input
              label="Chief complaint"
              value={chiefComplaint}
              onChange={(e) => setChiefComplaint(e.target.value)}
              placeholder="e.g. Fever with productive cough for 3 days"
              required
            />
            <div>
              <Input
                label="Symptoms (comma separated)"
                value={symptomsText}
                onChange={(e) => setSymptomsText(e.target.value)}
                placeholder="e.g. fever, cough, fatigue, dyspnea"
                required
              />
              <div className="mt-2">
                <SymptomChips text={symptomsText} />
              </div>
            </div>
            <Input
              label="Vitals"
              value={vitals}
              onChange={(e) => setVitals(e.target.value)}
              placeholder="e.g. Temp 38.5°C, HR 102, BP 118/76, SpO2 96%"
            />
          </div>
        </div>

        <div>
          <SectionLabel>Additional context</SectionLabel>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Exam findings / risk factors
          </label>
          <textarea
            value={additionalNotes}
            onChange={(e) => setAdditionalNotes(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:ring-2 focus:ring-blue-500"
            rows={3}
            placeholder="Papilloedema on fundoscopy, 2-week history of progressive headache, no fever..."
          />
        </div>

        <Button
          type="submit"
          className="w-full"
          disabled={running || !canRun}
        >
          {running ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v8z"
                />
              </svg>
              Running diagnosis…
            </span>
          ) : (
            "Run AI diagnosis"
          )}
        </Button>
      </form>
    </div>
  );
}
