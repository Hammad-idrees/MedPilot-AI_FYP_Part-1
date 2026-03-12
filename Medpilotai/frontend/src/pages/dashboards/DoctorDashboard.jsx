import { AppShell } from "../../layouts/AppShell";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { useMemo, useState } from "react";
import { useMyAssignedPatients } from "../../features/patients/hooks/useMyAssignedPatients";
import { PatientCard } from "../../features/patients/components/PatientCard";
import { PatientDetailsPanel } from "../../features/patients/components/PatientDetailsPanel";

export function DoctorDashboard() {
  const { patients, isLoading, error, refresh } = useMyAssignedPatients();
  const [selectedId, setSelectedId] = useState(null);

  const selectedPatient = useMemo(() => {
    if (!selectedId) return null;
    return patients.find((p) => p.id === selectedId) || null;
  }, [patients, selectedId]);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="rounded-xl border border-(--border) bg-(--card) p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-lg font-semibold text-(--text)">
                My patients
              </div>
              <div className="mt-2 text-sm text-(--muted)">
                Patients assigned to you by the receptionist.
              </div>
            </div>
            <Button variant="secondary" onClick={refresh} disabled={isLoading}>
              {isLoading ? "Refreshing..." : "Refresh"}
            </Button>
          </div>
        </div>

        {error ? (
          <Alert tone="error" title="Could not load patients">
            {error.message || "Request failed"}
          </Alert>
        ) : null}

        {!isLoading && !error && patients.length === 0 ? (
          <Alert tone="info" title="No assigned patients">
            You don’t have any assigned patients yet.
          </Alert>
        ) : null}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="grid grid-cols-1 gap-4">
            {patients.map((p) => (
              <PatientCard
                key={p.id}
                patient={p}
                isSelected={selectedId === p.id}
                onClick={() => setSelectedId(p.id)}
              />
            ))}
          </div>

          <div className="lg:sticky lg:top-8">
            <PatientDetailsPanel patient={selectedPatient} />
          </div>
        </div>
      </div>
    </AppShell>
  );
}

