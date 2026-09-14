import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "../../../features/auth/context/AuthContext";
import { httpRequest } from "../../../services/httpClient";
import { DoctorTopNavbar } from "../dashboard/components/DoctorTopNavbar";
import { Step1_PatientInput } from "./components/Step1_PatientInput";
import { Step2_RiskResults } from "./components/Step2_RiskResults";
import { Step3_Intervention } from "./components/Step3_Intervention";
import { runRiskModel, DEMO_LAB_REPORTS } from "./components/demoData";

export default function DoctorPredictiveAnalyticsPage() {
  const [searchParams] = useSearchParams();
  const { user, logout, token } = useAuth();

  /* ── shared state ── */
  const [step, setStep] = useState(1);

  /* ── step 1 state ── */
  const [patients, setPatients] = useState([]);
  const [loadingPatients, setLoadingPatients] = useState(true);
  const [patientId, setPatientId] = useState(searchParams.get("patient") || "");
  const [selectedReportIds, setSelectedReportIds] = useState([DEMO_LAB_REPORTS[0].id, DEMO_LAB_REPORTS[1].id]);
  const [bp, setBp]     = useState("");
  const [bmi, setBmi]   = useState("");
  const [smoking, setSmoking] = useState("");

  /* ── computed ── */
  const selectedPatient = useMemo(
    () => patients.find((p) => String(p.id) === String(patientId)) || null,
    [patients, patientId]
  );

  const selectedReports = useMemo(
    () => DEMO_LAB_REPORTS.filter((r) => selectedReportIds.includes(r.id)),
    [selectedReportIds]
  );

  const allLabs = useMemo(
    () => selectedReports.flatMap((r) => r.rows),
    [selectedReports]
  );

  /* ── risk results ── */
  const riskResults = useMemo(() => {
    if (step < 2) return [];
    const age = selectedPatient?.dateOfBirth
      ? (() => {
          const d = new Date(selectedPatient.dateOfBirth);
          const n = new Date();
          let a = n.getFullYear() - d.getFullYear();
          const m = n.getMonth() - d.getMonth();
          if (m < 0 || (m === 0 && n.getDate() < d.getDate())) a--;
          return a;
        })()
      : 0;

    return runRiskModel({
      bmi: parseFloat(bmi) || 0,
      bp: bp.trim() || "0/0",
      smoking,
      labs: allLabs,
      age,
      weight: selectedPatient?.weight || 0,
    });
  }, [step, bmi, bp, smoking, allLabs, selectedPatient]);

  /* ── load patients ── */
  useEffect(() => {
    if (!token) return;
    const load = async () => {
      setLoadingPatients(true);
      try {
        const data = await httpRequest("/patients/my", { method: "GET", token });
        setPatients(data?.patients ?? data ?? []);
      } catch {
        setPatients([]);
      } finally {
        setLoadingPatients(false);
      }
    };
    load();
  }, [token]);

  /* ── handlers ── */
  const handleToggleReport = (id) =>
    setSelectedReportIds((prev) =>
      prev.includes(id) ? prev.filter((r) => r !== id) : [...prev, id]
    );

  const handleStep1Next = () => setStep(2);
  const handleStep2Back = () => setStep(1);
  const handleStep2Next = () => setStep(3);
  const handleStep3Back = () => setStep(2);

  /* ── UI ── */
  const STEPS_META = [
    { n: 1, label: "Data Input",   sub: "Patient selection, labs & clinical inputs" },
    { n: 2, label: "Risk Results", sub: "Conditions, scores & risk factor breakdown" },
    { n: 3, label: "Intervention", sub: "Actions, outcomes & export report" },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <DoctorTopNavbar user={user} onLogout={logout} />

      <main className="mx-auto w-full max-w-5xl px-4 py-8 md:px-8">

        {/* ── Page banner ── */}
        <div className="relative mb-6 overflow-hidden rounded-2xl bg-linear-to-r from-blue-700 via-blue-600 to-indigo-600 px-6 py-6 shadow-lg shadow-blue-500/25">
          {/* decorative blobs */}
          <div className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full bg-white/5 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-10 left-1/3 h-40 w-40 rounded-full bg-indigo-400/20 blur-2xl" />

          <div className="relative flex flex-wrap items-center justify-between gap-6">

            {/* Left — icon + title */}
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-white ring-1 ring-white/20">
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-blue-200">
                  Predictive Analytics · Module 4
                </p>
                <h1 className="mt-0.5 text-xl font-extrabold leading-tight text-white">
                  Predictive Risk Analytics
                </h1>
                <p className="mt-1 text-sm text-blue-100/80">
                  {STEPS_META[step - 1].sub}
                </p>
              </div>
            </div>

            {/* Right — step indicator */}
            <div className="flex items-center gap-0">
              {STEPS_META.map((s, i) => {
                const done    = step > s.n;
                const active  = step === s.n;
                const pending = step < s.n;
                return (
                  <div key={s.n} className="flex items-center">
                    {/* connector line */}
                    {i > 0 && (
                      <div className={`h-px w-8 md:w-14 transition-colors ${done ? "bg-white/70" : active ? "bg-white/40" : "bg-white/20"}`} />
                    )}
                    {/* step node */}
                    <div className="flex flex-col items-center gap-1.5">
                      <div className={[
                        "flex h-9 w-9 items-center justify-center rounded-full text-xs font-extrabold transition-all duration-200",
                        done    ? "bg-emerald-400 text-white shadow-md shadow-emerald-500/40" : "",
                        active  ? "bg-white text-blue-700 shadow-lg shadow-black/20 ring-4 ring-white/30" : "",
                        pending ? "bg-white/15 text-white/50 ring-1 ring-white/20" : "",
                      ].join(" ")}>
                        {done ? (
                          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                          </svg>
                        ) : s.n}
                      </div>
                      <span className={[
                        "hidden text-[10px] font-semibold md:block whitespace-nowrap",
                        active  ? "text-white" : done ? "text-emerald-300" : "text-white/40",
                      ].join(" ")}>
                        {s.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Step content */}
        {step === 1 && (
          <Step1_PatientInput
            patients={patients}
            loadingPatients={loadingPatients}
            patientId={patientId}
            onPatientChange={setPatientId}
            selectedPatient={selectedPatient}
            selectedReportIds={selectedReportIds}
            onToggleReport={handleToggleReport}
            bp={bp} setBp={setBp}
            bmi={bmi} setBmi={setBmi}
            smoking={smoking} setSmoking={setSmoking}
            onNext={handleStep1Next}
          />
        )}

        {step === 2 && (
          <Step2_RiskResults
            results={riskResults}
            onBack={handleStep2Back}
            onNext={handleStep2Next}
          />
        )}

        {step === 3 && (
          <Step3_Intervention
            results={riskResults}
            selectedPatient={selectedPatient}
            onBack={handleStep3Back}
          />
        )}
      </main>
    </div>
  );
}
