import { useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { Alert } from "../../../components/ui/Alert";
import { useAuth } from "../../../features/auth/context/AuthContext";
import { useMyAssignedPatients } from "../../../features/patients/hooks/useMyAssignedPatients";
import { useRunClinicalDiagnosis } from "../../../features/clinicalSupport/hooks/useRunClinicalDiagnosis";
import { useSaveDiagnosis } from "../../../features/patientRecords/hooks/useSaveDiagnosis";
import { DoctorTopNavbar } from "../dashboard/components/DoctorTopNavbar";
import { ClinicalHeader } from "./components/ClinicalHeader";
import { DiagnosisResultsPanel } from "./components/DiagnosisResultsPanel";
import { PatientPresentationForm } from "./components/PatientPresentationForm";
import { calculateAge } from "./components/constants";

export function DoctorClinicalSupportPage() {
  const { user, logout } = useAuth();
  const {
    patients,
    isLoading: loadingPatients,
    error: patientsError,
    refresh,
  } = useMyAssignedPatients();
  const { support, isLoading: running, error, runDiagnosis, reset } = useRunClinicalDiagnosis();
  const { save: saveDiag, saving: savingDiag, saved: savedDiag, reportId: savedReportId, error: saveError, reset: resetSave } = useSaveDiagnosis();

  // The guided interview hands over what it collected through router state.
  const prefill = useLocation().state?.interview;

  const [patientId, setPatientId] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [chiefComplaint, setChiefComplaint] = useState(prefill?.chiefComplaint ?? "");
  const [symptomsText, setSymptomsText] = useState(prefill?.symptomsText ?? "");
  const [vitals, setVitals] = useState("");
  const [additionalNotes, setAdditionalNotes] = useState(prefill?.additionalNotes ?? "");

  const patientOptions = useMemo(
    () =>
      patients.map((p) => ({
        value: String(p.id),
        label: `${p.fullName} • ${p.gender || "N/A"} • ${p.bloodGroup || "N/A"}`,
      })),
    [patients],
  );

  const selectedPatient = useMemo(
    () => patients.find((p) => String(p.id) === patientId) || null,
    [patients, patientId],
  );

  const onPatientChange = (value) => {
    setPatientId(value);
    const patient = patients.find((p) => String(p.id) === value);
    setAge(patient ? calculateAge(patient.dateOfBirth) : "");
    setGender(patient?.gender || "");
    reset();
    resetSave();
  };

  const handleSaveDiagnosis = () => {
    if (!support || !patientId) return;
    saveDiag({
      patientId:     Number(patientId),
      chiefComplaint,
      symptomsText,
      vitals,
      differentials:  support.differentials  || [],
      urgentFlags:    support.urgentFlags     || [],
      notes:          additionalNotes,
    });
  };

  const canRun = Boolean(
    patientId &&
      age &&
      gender &&
      chiefComplaint.trim() &&
      symptomsText.split(",").map((s) => s.trim()).filter(Boolean).length,
  );

  const onSubmit = async (e) => {
    e.preventDefault();
    const symptoms = symptomsText.split(",").map((s) => s.trim()).filter(Boolean);
    await runDiagnosis({
      patientId: Number(patientId),
      age: Number(age),
      gender,
      chiefComplaint: chiefComplaint.trim(),
      symptoms,
      vitals: vitals.trim(),
      additionalNotes: additionalNotes.trim(),
    });
  };

  return (
    <div className="min-h-screen bg-(--bg)">
      <DoctorTopNavbar user={user} onLogout={logout} />
      <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 md:px-8 md:py-8">
        <ClinicalHeader onRefresh={refresh} loadingPatients={loadingPatients} patientId={patientId} />

        {patientsError ? (
          <Alert tone="error" title="Could not load assigned patients">
            {patientsError.message || "Request failed"}
          </Alert>
        ) : null}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <PatientPresentationForm
            patientOptions={patientOptions}
            patientId={patientId}
            selectedPatient={selectedPatient}
            onPatientChange={onPatientChange}
            age={age}
            setAge={setAge}
            gender={gender}
            setGender={setGender}
            chiefComplaint={chiefComplaint}
            setChiefComplaint={setChiefComplaint}
            symptomsText={symptomsText}
            setSymptomsText={setSymptomsText}
            vitals={vitals}
            setVitals={setVitals}
            additionalNotes={additionalNotes}
            setAdditionalNotes={setAdditionalNotes}
            onSubmit={onSubmit}
            canRun={canRun}
            running={running}
          />

          <DiagnosisResultsPanel
            running={running}
            error={error}
            support={support}
            patientId={patientId}
            patientName={selectedPatient?.fullName}
            onSave={handleSaveDiagnosis}
            saving={savingDiag}
            saved={savedDiag}
            savedReportId={savedReportId}
            saveError={saveError}
          />
        </div>
      </main>
    </div>
  );
}
