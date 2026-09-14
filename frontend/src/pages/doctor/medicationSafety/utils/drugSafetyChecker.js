/**
 * Rule-based Drug Safety Checker
 * Pure functions — no side effects, fully testable.
 */
import {
  INTERACTIONS,
  ALLERGY_CLASSES,
  CONTRAINDICATIONS,
  DRUG_CLASSES,
} from "../data/drugDatabase";

// ── helpers ──────────────────────────────────────────────────────────────────

/** Normalize a drug name to a lowercase, whitespace-stripped token */
function norm(str) {
  return String(str || "").toLowerCase().replace(/\s+/g, " ").trim();
}

/** Check whether a drug string contains a keyword token */
function drugContains(drugStr, token) {
  return norm(drugStr).includes(norm(token));
}

/** Check whether a condition string contains any of the given keyword tokens */
function conditionMatch(conditionStr, tokens) {
  const c = norm(conditionStr);
  return tokens.some((t) => c.includes(norm(t)));
}

/** Build a flat list of normalized names for a drug list (prescription + existing) */
function toDrugNames(list) {
  return list.map((d) => norm(d.drugName || d.name || "")).filter(Boolean);
}

// ── 1. Drug–Drug Interactions ─────────────────────────────────────────────────
/**
 * Checks bidirectional interactions between:
 *   - every NEW drug vs ALL drugs (new + existing)
 * A flag fires if drug A appears anywhere in the combined list AND
 * drug B appears in the new prescription (or vice-versa).
 * This catches: new vs existing and new vs new.
 */
export function checkInteractions(newDrugs, existingMeds) {
  const newNames = toDrugNames(newDrugs);
  const allNames = [...newNames, ...toDrugNames(existingMeds)];
  const seen = new Set();
  const results = [];

  for (const pair of INTERACTIONS) {
    const aInAll = allNames.some((d) => drugContains(d, pair.a));
    const bInAll = allNames.some((d) => drugContains(d, pair.b));
    const aInNew = newNames.some((d) => drugContains(d, pair.a));
    const bInNew = newNames.some((d) => drugContains(d, pair.b));

    // At least one drug must be NEW for the flag to be relevant
    if ((aInAll && bInNew) || (bInAll && aInNew)) {
      const key = `${pair.a}|${pair.b}`;
      if (!seen.has(key)) {
        seen.add(key);
        results.push({
          drug1: pair.a,
          drug2: pair.b,
          severity: pair.severity,
          message: pair.msg,
        });
      }
    }
  }

  return results;
}

// ── 2. Allergy Conflicts ──────────────────────────────────────────────────────
/**
 * For each new drug:
 *   a) check if the patient's allergy string mentions any ALLERGY_CLASS key,
 *      and the drug belongs to that class.
 *   b) check direct name match against the allergy list.
 */
export function checkAllergies(newDrugs, allergyStr) {
  const allergies = norm(allergyStr || "");
  if (!allergies) return [];

  const newNames = toDrugNames(newDrugs);
  const seen = new Set();
  const results = [];

  // known allergy tokens split by comma / semicolon
  const allergyTokens = allergies
    .split(/[,;]/)
    .map((a) => a.trim())
    .filter(Boolean);

  for (const drugName of newNames) {
    // a) class-based cross-reactivity
    for (const [allergen, classList] of Object.entries(ALLERGY_CLASSES)) {
      if (allergies.includes(norm(allergen))) {
        if (classList.some((c) => drugContains(drugName, c))) {
          const key = `class:${allergen}:${drugName}`;
          if (!seen.has(key)) {
            seen.add(key);
            results.push({
              drug: drugName,
              allergen,
              severity: "critical",
              message: `Patient has a known allergy to ${allergen} — ${drugName} belongs to the same class and is contraindicated.`,
            });
          }
        }
      }
    }

    // b) direct name match
    for (const token of allergyTokens) {
      if (token.length >= 3 && drugContains(drugName, token)) {
        const key = `direct:${token}:${drugName}`;
        if (!seen.has(key)) {
          seen.add(key);
          results.push({
            drug: drugName,
            allergen: token,
            severity: "critical",
            message: `Patient's allergy record mentions "${token}" — this matches "${drugName}". Verify and avoid if confirmed allergy.`,
          });
        }
      }
    }
  }

  return results;
}

// ── 3. Contraindications ──────────────────────────────────────────────────────
/**
 * For each new drug, check every contraindication rule.
 * The patient's chronicDiseases / conditions string is matched against
 * the rule's conditions array.
 */
export function checkContraindications(newDrugs, conditionStr) {
  const conditions = norm(conditionStr || "");
  if (!conditions) return [];

  const newNames = toDrugNames(newDrugs);
  const seen = new Set();
  const results = [];

  for (const drugName of newNames) {
    for (const rule of CONTRAINDICATIONS) {
      if (drugContains(drugName, rule.drug) && conditionMatch(conditions, rule.conditions)) {
        const key = `${rule.drug}:${rule.conditions[0]}`;
        if (!seen.has(key)) {
          seen.add(key);
          results.push({
            drug: drugName,
            severity: rule.severity,
            message: rule.msg,
          });
        }
      }
    }
  }

  return results;
}

// ── 4. Duplicate Therapy ──────────────────────────────────────────────────────
/**
 * Detect when ≥ 2 drugs from the same pharmacological class are present
 * (across new + existing). At least one must be new.
 */
export function checkDuplicateTherapy(newDrugs, existingMeds) {
  const newNames  = toDrugNames(newDrugs);
  const allNames  = [...newNames, ...toDrugNames(existingMeds)];
  const results   = [];

  for (const group of DRUG_CLASSES) {
    const inAll = allNames.filter((d) => group.drugs.some((gd) => drugContains(d, gd)));
    const inNew = newNames.filter((d) => group.drugs.some((gd) => drugContains(d, gd)));

    // Only flag if ≥2 in combined list AND at least one is new
    if (inAll.length >= 2 && inNew.length >= 1) {
      // De-duplicate the found drug names
      const unique = [...new Set(inAll)];
      results.push({
        class: group.name,
        drugs: unique,
        severity: "warning",
        message: `Duplicate ${group.name} therapy — ${unique.join(" + ")} are both present. Consider reviewing whether both are necessary.`,
      });
    }
  }

  return results;
}

// ── Master runner ─────────────────────────────────────────────────────────────
/**
 * Run all four checks and return a structured result object.
 *
 * @param {object} params
 * @param {Array}  params.prescription   - new drugs being prescribed
 * @param {Array}  params.existingMeds   - patient's current medications
 * @param {object} params.patient        - patient record (allergies, chronicDiseases)
 */
export function runSafetyCheck({ prescription, existingMeds, patient }) {
  const interactions     = checkInteractions(prescription, existingMeds);
  const allergyFlags     = checkAllergies(prescription, patient?.allergies);
  const contraindications = checkContraindications(prescription, patient?.chronicDiseases);
  const duplicates       = checkDuplicateTherapy(prescription, existingMeds);

  const allFlags = [...interactions, ...allergyFlags, ...contraindications, ...duplicates];
  const criticalCount = allFlags.filter((f) => f.severity === "critical").length;
  const warningCount  = allFlags.filter((f) => f.severity === "warning").length;

  return {
    interactions,
    allergyFlags,
    contraindications,
    duplicates,
    summary: {
      total: allFlags.length,
      critical: criticalCount,
      warning: warningCount,
      info: allFlags.filter((f) => f.severity === "info").length,
      safe: allFlags.length === 0,
    },
  };
}
