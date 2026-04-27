/**
 * Explainable Diagnosis — Agent (Orchestration Layer)
 *
 * Controls the flow:  input validation → engine scoring → formatted output.
 * This is the single entry-point consumed by the route handler.
 */

const { scoreAll } = require("./engine");

/**
 * Run the explainable diagnosis pipeline.
 *
 * @param {string[]} symptoms — array of symptom strings from the client
 * @returns {{ success: boolean, data?: object, error?: string }}
 */
function diagnose(symptoms) {
  // ── Input validation ───────────────────────────────────────────────
  if (!Array.isArray(symptoms) || symptoms.length === 0) {
    return {
      success: false,
      error: "A non-empty array of symptoms is required.",
    };
  }

  // Sanitise: keep only non-empty strings
  const cleaned = symptoms
    .map((s) => (typeof s === "string" ? s.trim() : ""))
    .filter(Boolean);

  if (cleaned.length === 0) {
    return {
      success: false,
      error: "No valid symptom strings found in the input array.",
    };
  }

  // ── Engine execution ──────────────────────────────────────────────
  const results = scoreAll(cleaned);

  // Top result is the predicted diagnosis
  const top = results[0];

  if (!top || top.confidence === 0) {
    return {
      success: true,
      data: {
        predictedCondition: null,
        confidence: 0,
        explanation: {
          matchedSymptoms: [],
          missingSymptoms: [],
        },
        message:
          "No matching condition found for the provided symptoms. Please consult a healthcare professional.",
        inputSymptoms: cleaned,
        allResults: [],
      },
    };
  }

  // ── Format output ─────────────────────────────────────────────────
  return {
    success: true,
    data: {
      predictedCondition: top.condition,
      confidence: top.confidence,
      explanation: {
        matchedSymptoms: top.matched, // [{ symptom, weight }]
        missingSymptoms: top.missing, // [{ symptom, weight }]
      },
      inputSymptoms: cleaned,
      // Include runners-up so the frontend can optionally show them
      allResults: results.slice(0, 5).map((r) => ({
        condition: r.condition,
        confidence: r.confidence,
        matchedCount: r.matched.length,
        totalSymptoms: r.matched.length + r.missing.length,
      })),
    },
  };
}

module.exports = { diagnose };
