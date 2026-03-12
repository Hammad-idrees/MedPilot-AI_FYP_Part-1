import { useState } from "react";
import { useLocation } from "react-router-dom";
import { Alert } from "../../../components/ui/Alert";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import { Select } from "../../../components/ui/Select";
import { AppShell } from "../../../layouts/AppShell";
import { useAssignPatient } from "../../../features/patients/hooks/useAssignPatient";
import { useDoctors } from "../../../features/users/hooks/useDoctors";
import { usePatients } from "../../../features/patients/hooks/usePatients";

export function ReceptionistAssignPatientPage() {
  const location = useLocation();
  const { submit, isLoading, error, fieldErrors, success, clearStatus } =
    useAssignPatient();
  const {
    patients,
    byId: patientsById,
    isLoading: patientsLoading,
    error: patientsError,
  } = usePatients();
  const {
    doctors,
    byId: doctorsById,
    isLoading: doctorsLoading,
    error: doctorsError,
  } = useDoctors();

  const [patientId, setPatientId] = useState(() =>
    location?.state?.patientId ? String(location.state.patientId) : "",
  );
  const [patientSearch, setPatientSearch] = useState("");
  const [doctorId, setDoctorId] = useState("");

  const patientOptions = patients
    .filter((p) => {
      if (!patientSearch?.trim()) return true;
      const q = patientSearch.trim().toLowerCase();
      const name = (p.fullName || "").toLowerCase();
      const cnic = (p.cnic || "").toLowerCase();
      return name.includes(q) || cnic.includes(q);
    })
    .slice(0, 50)
    .map((p) => ({
      value: String(p.id),
      label: `${p.fullName} • ${p.cnic} • ID ${p.id}`,
    }));

  const doctorOptions = doctors.slice(0, 200).map((d) => ({
    value: String(d.id),
    label: `${d.fullName} • ${d.doctorProfile?.specialization || "Doctor"} • ${d.hospital}`,
  }));

  const selectedPatient = patientsById.get(String(patientId));
  const selectedDoctor = doctorsById.get(String(doctorId));

  const canSubmit = patientId && doctorId && !isLoading;

  const onSubmit = async (e) => {
    e.preventDefault();
    await submit({ patientId: Number(patientId), doctorId: Number(doctorId) });
  };

  const successPatient =
    patientsById.get(String(success?.patient?.id)) || selectedPatient;
  const successDoctor =
    doctorsById.get(String(success?.patient?.assignedDoctorId)) || selectedDoctor;

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="rounded-xl border border-(--border) bg-(--card) p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-lg font-semibold text-(--text)">
                Assign patient to doctor
              </div>
              <div className="mt-2 text-sm text-(--muted)">
                Select a doctor from the list (search supported).
              </div>
            </div>
            <Button variant="secondary" onClick={clearStatus} disabled={isLoading}>
              Clear status
            </Button>
          </div>
        </div>

        {success ? (
          <Alert tone="success" title="Assigned">
            <span className="font-medium">
              {successPatient?.fullName || `Patient ${success?.patient?.id}`}
            </span>{" "}
            assigned to{" "}
            <span className="font-medium">
              {successDoctor?.fullName ||
                `Doctor ${success?.patient?.assignedDoctorId}`}
            </span>
            .
          </Alert>
        ) : null}

        {error ? (
          <Alert tone="error" title="Assignment failed">
            {error.message || "Request failed"}
          </Alert>
        ) : null}

        {doctorsError ? (
          <Alert tone="warning" title="Doctor list unavailable">
            {doctorsError.message ||
              "Could not load doctors. You can try again later."}
          </Alert>
        ) : null}

        {patientsError ? (
          <Alert tone="warning" title="Patient list unavailable">
            {patientsError.message ||
              "Could not load patients. You can try again later."}
          </Alert>
        ) : null}

        <div className="rounded-2xl border border-(--border) bg-(--card) p-6 shadow-sm">
          <form className="space-y-4" onSubmit={onSubmit}>
            <Input
              label="Search patient"
              value={patientSearch}
              onChange={(e) => setPatientSearch(e.target.value)}
              placeholder="Search by name or CNIC..."
            />

            <Select
              label={`Patient${patientsLoading ? " (loading...)" : ""}`}
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
              options={patientOptions}
              required
              error={fieldErrors.id}
              placeholder={
                patientsLoading
                  ? "Loading patients..."
                  : patientOptions.length
                    ? "Select a patient"
                    : "No patients found"
              }
            />

            {selectedPatient ? (
              <div className="rounded-lg border border-(--border) bg-(--bg) p-3 text-sm text-(--text)">
                <div className="font-medium">{selectedPatient.fullName}</div>
                <div className="text-(--muted)">
                  CNIC: {selectedPatient.cnic} • Blood group:{" "}
                  {selectedPatient.bloodGroup}
                </div>
              </div>
            ) : null}

            <Select
              label={`Doctor${doctorsLoading ? " (loading...)" : ""}`}
              value={doctorId}
              onChange={(e) => setDoctorId(e.target.value)}
              options={doctorOptions}
              required
              error={fieldErrors.doctorId}
              placeholder={
                doctorsLoading
                  ? "Loading doctors..."
                  : doctorOptions.length
                    ? "Select a doctor"
                    : "No doctors found"
              }
            />

            {selectedDoctor ? (
              <div className="rounded-lg border border-(--border) bg-(--bg) p-3 text-sm text-(--text)">
                <div className="font-medium">{selectedDoctor.fullName}</div>
                <div className="text-(--muted)">
                  {selectedDoctor.doctorProfile?.specialization || "Doctor"} •{" "}
                  {selectedDoctor.hospital}
                </div>
                <div className="text-(--muted)">{selectedDoctor.email}</div>
              </div>
            ) : null}

            <Button type="submit" className="w-full" disabled={!canSubmit}>
              {isLoading ? "Assigning..." : "Assign"}
            </Button>
          </form>
        </div>
      </div>
    </AppShell>
  );
}

