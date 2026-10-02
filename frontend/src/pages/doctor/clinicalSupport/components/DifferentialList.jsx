import { DiagnosisCard } from "./DiagnosisCard";
import { DifferentialConfidenceBar } from "./DifferentialConfidenceBar";

export function DifferentialList({ differentials = [], patientId }) {
  return (
    <div className="space-y-3">
      <DifferentialConfidenceBar differentials={differentials} />

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Differential Diagnoses
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Ranked by AI confidence. Click any diagnosis to expand reasoning.
            </p>
          </div>
          <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 ring-1 ring-blue-100">
            {differentials.length}{" "}
            {differentials.length === 1 ? "result" : "results"}
          </span>
        </div>
        <div className="space-y-3 px-4 py-4">
          {differentials.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No differentials returned by model.
            </p>
          ) : (
            differentials.map((d, i) => (
              <DiagnosisCard
                key={`${d.rank}-${d.diagnosis}-${i}`}
                d={d}
                index={i}
                patientId={patientId}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
