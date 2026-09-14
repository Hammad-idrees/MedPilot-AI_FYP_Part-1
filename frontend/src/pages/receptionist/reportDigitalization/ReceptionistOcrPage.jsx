import { useCallback, useRef, useState } from "react";
import { useAuth } from "../../../features/auth/context/AuthContext";
import { usePatients } from "../../../features/patients/hooks/usePatients";
import { ReceptionistTopNavbar } from "../dashboard/components/ReceptionistTopNavbar";
import { UploadZone } from "./components/UploadZone";
import { UploadQueue } from "./components/UploadQueue";
import { PatientLinker } from "./components/PatientLinker";
import { OcrConfidenceBar } from "./components/OcrConfidenceBar";
import { ReportMetadataPanel } from "./components/ReportMetadataPanel";
import { ProcessingStatus } from "./components/ProcessingStatus";
import { ExtractedResultsTable } from "./components/ExtractedResultsTable";
import { ResultsSummary } from "./components/ResultsSummary";
import { ActionBar } from "./components/ActionBar";

let _uid = 1;
const uid = () => String(_uid++);

function buildDemoOcrResult() {
  const templates = [
    {
      metadata: {
        reportType: "Complete Blood Count (CBC)",
        labName: "MedLab Diagnostics",
        labDate: new Date().toLocaleDateString("en-PK"),
        referringPhysician: "Dr. Ahsan Raza",
      },
      confidence: 91,
      rows: [
        { id: uid(), testName: "Hemoglobin", value: "10.2", unit: "g/dL", referenceRange: "12–17", status: "low" },
        { id: uid(), testName: "WBC Count", value: "12.8", unit: "×10³/μL", referenceRange: "4.5–11", status: "high" },
        { id: uid(), testName: "Platelets", value: "198", unit: "×10³/μL", referenceRange: "150–400", status: "normal" },
        { id: uid(), testName: "RBC Count", value: "3.9", unit: "×10⁶/μL", referenceRange: "4.2–5.4", status: "low" },
        { id: uid(), testName: "Hematocrit (HCT)", value: "36", unit: "%", referenceRange: "38–50", status: "low" },
        { id: uid(), testName: "MCV", value: "82", unit: "fL", referenceRange: "80–100", status: "normal" },
      ],
    },
    {
      metadata: {
        reportType: "Lipid Profile",
        labName: "CityPath Labs",
        labDate: new Date().toLocaleDateString("en-PK"),
        referringPhysician: "Dr. Nadia Shah",
      },
      confidence: 78,
      rows: [
        { id: uid(), testName: "Total Cholesterol", value: "224", unit: "mg/dL", referenceRange: "<200", status: "high" },
        { id: uid(), testName: "LDL Cholesterol", value: "148", unit: "mg/dL", referenceRange: "<130", status: "high" },
        { id: uid(), testName: "HDL Cholesterol", value: "42", unit: "mg/dL", referenceRange: ">40", status: "normal" },
        { id: uid(), testName: "Triglycerides", value: "185", unit: "mg/dL", referenceRange: "<150", status: "high" },
        { id: uid(), testName: "VLDL", value: "37", unit: "mg/dL", referenceRange: "<30", status: "high" },
      ],
    },
  ];
  return templates[Math.floor(Math.random() * templates.length)];
}

export function ReceptionistOcrPage() {
  const { user, logout } = useAuth();
  const { patients, isLoading: patientsLoading } = usePatients();

  const [queueItems, setQueueItems] = useState([]);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [linkedPatient, setLinkedPatient] = useState(null);
  const [ocrResults, setOcrResults] = useState({});
  const [editMode, setEditMode] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedSet, setSavedSet] = useState(new Set());
  const processingRef = useRef(false);

  const addFiles = useCallback((files) => {
    const newItems = files.map((file) => ({ id: uid(), file, status: "pending" }));
    setQueueItems((prev) => {
      const updated = [...prev, ...newItems];
      if (selectedIdx === null) setSelectedIdx(prev.length);
      return updated;
    });
  }, [selectedIdx]);

  const removeItem = useCallback((idx) => {
    setQueueItems((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      return next;
    });
    setSelectedIdx((prev) => {
      if (prev === null) return null;
      if (prev === idx) return null;
      if (prev > idx) return prev - 1;
      return prev;
    });
  }, []);

  const processSelected = useCallback(async () => {
    if (selectedIdx === null || processingRef.current) return;
    const item = queueItems[selectedIdx];
    if (!item || item.status === "processed" || item.status === "processing") return;

    processingRef.current = true;

    setQueueItems((prev) =>
      prev.map((it, i) => (i === selectedIdx ? { ...it, status: "processing" } : it)),
    );

    await new Promise((r) => setTimeout(r, 2200));

    const result = buildDemoOcrResult(item.file);

    setQueueItems((prev) =>
      prev.map((it, i) => (i === selectedIdx ? { ...it, status: "processed" } : it)),
    );
    setOcrResults((prev) => ({ ...prev, [item.id]: result }));
    processingRef.current = false;
  }, [selectedIdx, queueItems]);

  const updateRow = useCallback((itemId, rowIdx, field, val) => {
    setOcrResults((prev) => {
      const result = prev[itemId];
      if (!result) return prev;
      const rows = result.rows.map((r, i) => (i === rowIdx ? { ...r, [field]: val } : r));
      return { ...prev, [itemId]: { ...result, rows } };
    });
  }, []);

  const handleSave = async () => {
    if (!selectedItem || !linkedPatient) return;
    setIsSaving(true);
    await new Promise((r) => setTimeout(r, 1200));
    setSavedSet((prev) => new Set([...prev, selectedItem.id]));
    setIsSaving(false);
  };

  const handleExport = () => {
    window.alert("PDF export will be implemented when the backend endpoint is available.");
  };

  const selectedItem = selectedIdx !== null ? queueItems[selectedIdx] : null;
  const selectedResult = selectedItem ? ocrResults[selectedItem.id] : null;
  const processingStatus = selectedItem?.status || null;
  const isSaved = selectedItem ? savedSet.has(selectedItem.id) : false;

  return (
    <div className="min-h-screen bg-slate-50">
      <ReceptionistTopNavbar user={user} onLogout={logout} />

      <div className="mx-auto w-full max-w-7xl px-4 py-8 md:px-8">
        <div className="mb-7">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-linear-to-br from-blue-600 to-indigo-600 shadow-md shadow-blue-200">
              <svg className="h-5 w-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">Report Digitalization & OCR</h1>
              <p className="text-xs text-slate-500">
                Upload scanned lab reports — OCR extracts structured results automatically.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="flex flex-col gap-5 lg:col-span-1">
            <UploadZone onFiles={addFiles} />
            <UploadQueue
              items={queueItems}
              onRemove={removeItem}
              onSelect={setSelectedIdx}
              selectedIdx={selectedIdx}
            />
            <PatientLinker
              patients={patients}
              isLoading={patientsLoading}
              linkedPatient={linkedPatient}
              onLink={setLinkedPatient}
            />

            {selectedItem && (
              <>
                {selectedItem.status === "pending" && (
                  <button
                    type="button"
                    onClick={processSelected}
                    disabled={!linkedPatient}
                    className={[
                      "flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold shadow-md transition-all",
                      linkedPatient
                        ? "bg-blue-600 text-white shadow-blue-200 hover:bg-blue-700 active:scale-[0.98]"
                        : "cursor-not-allowed bg-slate-200 text-slate-400",
                    ].join(" ")}
                  >
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                    {linkedPatient ? "Run OCR Processing" : "Link a patient first"}
                  </button>
                )}

                {selectedResult && (
                  <OcrConfidenceBar confidence={selectedResult.confidence} />
                )}
              </>
            )}
          </div>

          <div className="flex flex-col gap-5 lg:col-span-2">
            {!selectedItem && (
              <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed border-slate-200 bg-white py-24 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                  <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-600">No report selected</p>
                  <p className="mt-1 text-xs text-slate-400">Upload a file and select it from the queue to begin.</p>
                </div>
              </div>
            )}

            {selectedItem && (
              <>
                <ProcessingStatus status={processingStatus} />
                {selectedResult && <ReportMetadataPanel metadata={selectedResult.metadata} />}

                {selectedResult && (
                  <ExtractedResultsTable
                    rows={selectedResult.rows}
                    editMode={editMode}
                    onUpdate={(rowIdx, field, val) => updateRow(selectedItem.id, rowIdx, field, val)}
                  />
                )}

                {selectedResult && <ResultsSummary rows={selectedResult.rows} />}

                {selectedResult && (
                  <ActionBar
                    editMode={editMode}
                    onEdit={() => setEditMode((v) => !v)}
                    onExport={handleExport}
                    onSave={handleSave}
                    disabled={!linkedPatient || isSaved}
                    isSaving={isSaving}
                  />
                )}

                {isSaved && (
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Saved to {linkedPatient?.fullName}'s record successfully.
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
