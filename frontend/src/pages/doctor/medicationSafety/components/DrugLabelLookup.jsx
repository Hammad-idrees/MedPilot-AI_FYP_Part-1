import { useState } from "react";
import { useAuth } from "../../../../features/auth/context/AuthContext";
import { getDrugLabel } from "../../../../features/medicationSafety/services/medicationSafetyService";

// For a drug the safety rules do not know: fetch its FDA label on request. Only the drug name is sent (by the server, to openFDA).
// The label is reference text, shown as plain text, never as a clearance.
export function DrugLabelLookup({ drug }) {
  const { token } = useAuth();
  const [state, setState] = useState({ status: "idle", label: null, error: null });

  const lookUp = async () => {
    setState({ status: "loading", label: null, error: null });
    try {
      setState({ status: "done", label: await getDrugLabel(token, drug), error: null });
    } catch (error) {
      setState({ status: "error", label: null, error: error?.message || "The lookup is not available right now." });
    }
  };

  const { status, label, error } = state;
  return (
    <div className="mt-2 rounded-lg border border-amber-200 bg-white/70 p-3" data-testid={`label-lookup-${drug}`}>
      {status !== "done" && (
        <button
          type="button"
          onClick={lookUp}
          disabled={status === "loading"}
          className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100 disabled:opacity-60"
        >
          {status === "loading" ? "Looking up…" : `Look up the FDA label for ${drug}`}
        </button>
      )}
      {status === "error" && (
        <p role="alert" className="mt-2 text-xs font-semibold text-red-700">
          {error} The drug is still unchecked.
        </p>
      )}
      {status === "done" && !label.found && (
        <p className="text-xs font-semibold text-slate-700">
          No FDA label was found for {drug}. That is not a finding of safety: the drug is still unchecked, so use another reference.
        </p>
      )}
      {status === "done" && label.found && (
        <div className="space-y-2 text-xs text-slate-800">
          <p className="font-bold">
            FDA label for {[...label.genericNames, ...label.brandNames].slice(0, 3).join(" / ") || drug}
            {label.effectiveDate ? ` (revised ${label.effectiveDate})` : ""}
          </p>
          {label.sections.length === 0 && <p>The label has no interaction, contraindication or warning section in the usual place. Open the full label.</p>}
          {label.sections.map((section) => (
            <details key={section.key} open={section.key === "boxed_warning" || section.key === "drug_interactions"}>
              <summary className="cursor-pointer font-bold">{section.title}</summary>
              <p className="mt-1 whitespace-pre-line leading-relaxed">{section.text}</p>
            </details>
          ))}
          {label.url && (
            <a href={label.url} target="_blank" rel="noopener noreferrer" className="font-bold text-blue-700 underline">
              Open the full label on DailyMed
            </a>
          )}
          <p className="text-[11px] text-slate-500">{label.disclaimer}</p>
        </div>
      )}
    </div>
  );
}
