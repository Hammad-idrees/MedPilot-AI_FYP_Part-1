/**
 * Explainable Diagnosis — Scoring Engine
 *
 * Pure-logic module: receives a symptoms array and the rule-set,
 * returns scored results for every condition.
 *
 * No side-effects, no I/O — easy to unit-test.
 */

const CONDITION_RULES = require("./rules");

/**
 * Normalise a single symptom string so it matches the rule keys.
 *   "Loss of Taste" → "loss_of_taste"
 */
function normalise(symptom) {
  return symptom
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

/**
 * Score every condition against the supplied symptoms.
 *
 * @param {string[]} symptoms — raw user-supplied symptom strings
 * @returns {{ condition: string, score: number, maxScore: number,
 *             confidence: number, matched: {symptom:string,weight:number}[],
 *             missing: {symptom:string,weight:number}[] }[]}
 *         Array sorted descending by confidence.
 */
function scoreAll(symptoms) {
  const normalised = symptoms.map(normalise);

  const results = Object.entries(CONDITION_RULES).map(
    ([condition, symptomWeights]) => {
      const matched = [];
      const missing = [];
      let score = 0;
      let maxScore = 0;

      for (const [symptom, weight] of Object.entries(symptomWeights)) {
        maxScore += weight;

        if (normalised.includes(symptom)) {
          score += weight;
          matched.push({ symptom, weight });
        } else {
          missing.push({ symptom, weight });
        }
      }

      // Confidence is the ratio of matched weight to total possible weight
      const confidence = maxScore > 0 ? parseFloat((score / maxScore).toFixed(4)) : 0;

      return { condition, score, maxScore, confidence, matched, missing };
    },
  );

  // Sort by confidence descending, then by absolute score as tiebreaker
  results.sort((a, b) => b.confidence - a.confidence || b.score - a.score);

  return results;
}

module.exports = { scoreAll, normalise };
