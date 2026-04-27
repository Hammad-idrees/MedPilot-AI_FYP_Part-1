import { useState } from "react";
import { Button } from "../../components/ui/Button";
import { Alert } from "../../components/ui/Alert";
import { httpRequest } from "../../services/httpClient";

/* ── Available symptoms (matches backend rules.js keys) ──────────── */
const SYMPTOM_OPTIONS = [
  "fever",
  "cough",
  "fatigue",
  "body_aches",
  "headache",
  "sore_throat",
  "chills",
  "runny_nose",
  "sneezing",
  "shortness_of_breath",
  "chest_pain",
  "nausea",
  "vomiting",
  "diarrhea",
  "abdominal_pain",
  "loss_of_taste",
  "loss_of_smell",
  "sensitivity_to_light",
  "sensitivity_to_sound",
  "visual_disturbances",
  "sweating",
  "night_sweats",
  "weight_loss",
  "rash",
  "swollen_lymph_nodes",
  "eye_pain",
  "wheezing",
  "chest_tightness",
  "rapid_breathing",
  "dehydration",
  "painful_urination",
  "frequent_urination",
  "cloudy_urine",
  "mild_headache",
];

function humanise(key) {
  return key
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function ExplainDiagnosis() {
  const [selected, setSelected] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  function toggle(symptom) {
    setSelected((prev) =>
      prev.includes(symptom)
        ? prev.filter((s) => s !== symptom)
        : [...prev, symptom],
    );
  }

  async function handleSubmit() {
    if (selected.length === 0) return;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await httpRequest("/explain", {
        method: "POST",
        body: { symptoms: selected },
      });
      setResult(res.data);
    } catch (err) {
      setError(err.message || "Request failed");
    } finally {
      setLoading(false);
    }
  }

  function handleReset() {
    setSelected([]);
    setResult(null);
    setError(null);
  }

  const confidencePct = result ? Math.round(result.confidence * 100) : 0;

  return (
    <div className="rounded-xl border border-[color:var(--border)] bg-[color:var(--card)] p-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-lg font-semibold text-[color:var(--text)]">
            🧠 Explainable Diagnosis
          </div>
          <div className="mt-1 text-sm text-[color:var(--muted)]">
            Select observed symptoms and receive a rule-based diagnostic
            prediction with a full explanation.
          </div>
        </div>
        {(selected.length > 0 || result) && (
          <Button variant="secondary" onClick={handleReset}>
            Reset
          </Button>
        )}
      </div>

      {/* Symptom selector */}
      <div className="mt-4">
        <div className="text-xs font-semibold uppercase tracking-wide text-[color:var(--muted)] mb-2">
          Symptoms ({selected.length} selected)
        </div>
        <div className="flex flex-wrap gap-2">
          {SYMPTOM_OPTIONS.map((s) => {
            const active = selected.includes(s);
            return (
              <button
                key={s}
                type="button"
                onClick={() => toggle(s)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-all
                  ${
                    active
                      ? "border-[color:var(--primary)] bg-[color:var(--primary)] text-white shadow-sm"
                      : "border-[color:var(--border)] bg-white text-[color:var(--text)] hover:border-[color:var(--primary)] hover:text-[color:var(--primary)]"
                  }`}
              >
                {humanise(s)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Submit */}
      <div className="mt-5">
        <Button
          onClick={handleSubmit}
          disabled={selected.length === 0 || loading}
        >
          {loading ? "Analysing…" : "Run Diagnosis"}
        </Button>
      </div>

      {/* Error */}
      {error && (
        <div className="mt-4">
          <Alert tone="error" title="Diagnosis failed">
            {error}
          </Alert>
        </div>
      )}

      {/* Result */}
      {result && (
        <div className="mt-6 space-y-5">
          {/* Predicted condition */}
          {result.predictedCondition ? (
            <>
              <div className="rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)] p-5">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wide text-[color:var(--muted)]">
                      Predicted Condition
                    </div>
                    <div className="mt-1 text-2xl font-bold text-[color:var(--text)]">
                      {result.predictedCondition}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-semibold uppercase tracking-wide text-[color:var(--muted)]">
                      Confidence
                    </div>
                    <div
                      className={`mt-1 text-2xl font-bold ${
                        confidencePct >= 60
                          ? "text-[color:var(--success)]"
                          : confidencePct >= 35
                            ? "text-[color:var(--warning)]"
                            : "text-[color:var(--error)]"
                      }`}
                    >
                      {confidencePct}%
                    </div>
                  </div>
                </div>

                {/* Confidence bar */}
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[color:var(--border)]">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      confidencePct >= 60
                        ? "bg-[color:var(--success)]"
                        : confidencePct >= 35
                          ? "bg-[color:var(--warning)]"
                          : "bg-[color:var(--error)]"
                    }`}
                    style={{ width: `${confidencePct}%` }}
                  />
                </div>
              </div>

              {/* Explanation breakdown */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* Matched */}
                <div className="rounded-xl border border-[color:var(--success)] bg-[color:var(--success-bg)] p-4">
                  <div className="text-xs font-semibold uppercase tracking-wide text-[color:var(--success)] mb-2">
                    ✅ Matched Symptoms
                  </div>
                  {result.explanation.matchedSymptoms.length > 0 ? (
                    <ul className="space-y-1">
                      {result.explanation.matchedSymptoms.map((m) => (
                        <li
                          key={m.symptom}
                          className="flex items-center justify-between text-sm text-[color:var(--text)]"
                        >
                          <span>{humanise(m.symptom)}</span>
                          <span className="rounded-md bg-white/70 px-2 py-0.5 text-xs font-mono text-[color:var(--muted)]">
                            w={m.weight}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="text-sm text-[color:var(--muted)]">
                      None
                    </div>
                  )}
                </div>

                {/* Missing */}
                <div className="rounded-xl border border-[color:var(--warning)] bg-[color:var(--warning-bg)] p-4">
                  <div className="text-xs font-semibold uppercase tracking-wide text-[color:var(--warning)] mb-2">
                    ⚠️ Missing Symptoms
                  </div>
                  {result.explanation.missingSymptoms.length > 0 ? (
                    <ul className="space-y-1">
                      {result.explanation.missingSymptoms.map((m) => (
                        <li
                          key={m.symptom}
                          className="flex items-center justify-between text-sm text-[color:var(--text)]"
                        >
                          <span>{humanise(m.symptom)}</span>
                          <span className="rounded-md bg-white/70 px-2 py-0.5 text-xs font-mono text-[color:var(--muted)]">
                            w={m.weight}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="text-sm text-[color:var(--muted)]">
                      None
                    </div>
                  )}
                </div>
              </div>

              {/* Runner-up conditions */}
              {result.allResults && result.allResults.length > 1 && (
                <div className="rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)] p-4">
                  <div className="text-xs font-semibold uppercase tracking-wide text-[color:var(--muted)] mb-3">
                    Other Possible Conditions
                  </div>
                  <div className="space-y-2">
                    {result.allResults.slice(1).map((r) => (
                      <div
                        key={r.condition}
                        className="flex items-center justify-between rounded-lg bg-white border border-[color:var(--border)] px-3 py-2"
                      >
                        <span className="text-sm font-medium text-[color:var(--text)]">
                          {r.condition}
                        </span>
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-[color:var(--muted)]">
                            {r.matchedCount}/{r.totalSymptoms} symptoms
                          </span>
                          <span
                            className={`text-sm font-semibold ${
                              Math.round(r.confidence * 100) >= 60
                                ? "text-[color:var(--success)]"
                                : Math.round(r.confidence * 100) >= 35
                                  ? "text-[color:var(--warning)]"
                                  : "text-[color:var(--error)]"
                            }`}
                          >
                            {Math.round(r.confidence * 100)}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <Alert tone="info" title="No match">
              {result.message}
            </Alert>
          )}
        </div>
      )}
    </div>
  );
}
