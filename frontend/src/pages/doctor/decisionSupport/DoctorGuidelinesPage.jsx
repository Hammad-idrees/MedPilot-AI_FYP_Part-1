import { useState } from "react";
import { Alert } from "../../../components/ui/Alert";
import { useAuth } from "../../../features/auth/context/AuthContext";
import { useMyAssignedPatients } from "../../../features/patients/hooks/useMyAssignedPatients";
import { getTreatmentPlan, listGuidelines } from "../../../features/decisionSupport/services/decisionSupportService";
import { useRequest } from "../../../features/decisionSupport/hooks/useRequest";
import { ReviewBanner } from "../../../features/decisionSupport/components/ReviewBanner";
import { TreatmentPlanView } from "../../../features/decisionSupport/components/TreatmentPlanView";
import { DoctorTopNavbar } from "../dashboard/components/DoctorTopNavbar";

const fieldClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100";

export function DoctorGuidelinesPage() {
  const { user, logout } = useAuth();
  const { patients } = useMyAssignedPatients();
  const catalogue = useRequest("guidelines", listGuidelines);
  const [patientId, setPatientId] = useState("");
  const [conditionId, setConditionId] = useState("");
  const [pregnancy, setPregnancy] = useState("unknown");

  const body = { conditionId, ...(pregnancy === "yes" ? { isPregnant: true } : pregnancy === "no" ? { isPregnant: false } : {}) };
  const key = patientId && conditionId ? `plan|${patientId}|${JSON.stringify(body)}` : null;
  const plan = useRequest(key, (token) => getTreatmentPlan(token, patientId, body));

  const guidelines = catalogue.data?.guidelines ?? [];

  return (
    <div className="min-h-screen bg-slate-50">
      <DoctorTopNavbar user={user} onLogout={logout} />
      <main className="mx-auto w-full max-w-4xl space-y-5 px-4 py-7 md:px-8">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Treatment guidelines</h1>
          <p className="mt-1 text-sm text-slate-500">
            Choose a patient and a condition to see the guideline regimens, each already checked against that patient&apos;s allergies,
            medicines and kidney function.
          </p>
        </div>

        <ReviewBanner reviewStatus={catalogue.data?.reviewStatus} />

        {catalogue.error ? (
          <Alert tone="error" title="Could not load the guidelines">
            {catalogue.error.message || "Request failed"}
          </Alert>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1">
            <span className="text-[12px] font-medium text-slate-600">Patient</span>
            <select
              className={fieldClass}
              value={patientId}
              onChange={(e) => {
                setPatientId(e.target.value);
                setPregnancy("unknown");
              }}
            >
              <option value="">Choose a patient</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-[12px] font-medium text-slate-600">Condition</span>
            <select className={fieldClass} value={conditionId} onChange={(e) => setConditionId(e.target.value)}>
              <option value="">Choose a condition</option>
              {guidelines.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        {!key ? <p className="text-sm text-slate-500">Choose both to see the plan.</p> : null}
        {plan.isLoading ? <p className="text-sm text-slate-500">Checking the guideline against this patient...</p> : null}
        {plan.error ? (
          <Alert tone="error" title="Could not build the plan">
            {plan.error.message || "Request failed"}
          </Alert>
        ) : null}
        {plan.data ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <TreatmentPlanView plan={plan.data.plan} pregnancy={pregnancy} onPregnancyChange={setPregnancy} />
          </div>
        ) : null}
      </main>
    </div>
  );
}
