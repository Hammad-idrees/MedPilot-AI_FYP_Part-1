const { ALLERGY_CLASSES, CONTRAINDICATIONS, DRUG_CLASSES } = require("../data/drugDatabase");
const { ALL_INTERACTIONS } = require("../data/interactions");
const { containsPhrase, mentionsAffirmatively, tokenize, drugLabel } = require("./drugMatching");
const { evaluateDosing } = require("./dosing");

const SEVERITIES = ["critical", "warning", "info"];

// An aspirin allergy also points at NSAIDs, which share the cross-reactivity.
const EXTRA_ALLERGY_TRIGGERS = { nsaid: ["aspirin"] };

// The combined ACE/ARB group would double-report what the class-wide interaction rules already cover.
const DUPLICATE_CLASSES = DRUG_CLASSES.filter((group) => !group.name.includes("RAS blockade"));

// Manual GFR more than this far above the lab-derived value needs a reason.
const MANUAL_GFR_TOLERANCE = 1.25;

const labels = (drugs) => drugs.map(drugLabel).filter(Boolean);
const hasDrug = (names, term) => names.some((name) => containsPhrase(name, term));

// Interactions involving at least one drug that is being newly prescribed.
function checkInteractions(newDrugs, existingMeds) {
  const newNames = labels(newDrugs);
  const allNames = [...newNames, ...labels(existingMeds)];

  return ALL_INTERACTIONS.filter(
    (pair) =>
      (hasDrug(allNames, pair.a) && hasDrug(newNames, pair.b)) ||
      (hasDrug(allNames, pair.b) && hasDrug(newNames, pair.a)),
  ).map((pair) => ({
    id: `interaction:${pair.a}+${pair.b}`,
    drug1: pair.a,
    drug2: pair.b,
    severity: pair.severity,
    message: pair.msg,
  }));
}

function checkAllergies(newDrugs, allergyText) {
  const tokens = tokenize(allergyText);
  if (tokens.length === 0) return [];

  const allergyTerms = String(allergyText)
    .split(/[,;\n]/)
    .map((term) => term.trim())
    .filter((term) => term.length >= 3);
  const flags = new Map();

  labels(newDrugs).forEach((drug) => {
    Object.entries(ALLERGY_CLASSES).forEach(([allergen, members]) => {
      const allergenName = allergen.replace(/_/g, " ");
      const triggers = [allergenName, ...(EXTRA_ALLERGY_TRIGGERS[allergen] || [])];
      const trigger = triggers.find((t) => mentionsAffirmatively(allergyText, t));
      // "Allergic to aspirin" prescribing aspirin is already reported as a direct match.
      const coveredByDirectMatch = trigger && trigger !== allergenName && containsPhrase(drug, trigger);
      if (trigger && !coveredByDirectMatch && (containsPhrase(drug, allergenName) || members.some((member) => containsPhrase(drug, member)))) {
        flags.set(`allergy:${allergen}:${drug}`, {
          id: `allergy:${allergen}:${drug}`,
          drug,
          allergen,
          severity: "critical",
          message: `Patient has a known allergy to ${allergen} - ${drug} belongs to the same class and is contraindicated.`,
        });
      }
    });

    allergyTerms.forEach((term) => {
      // Either direction: allergy "aspirin allergy" vs drug "aspirin", or allergy "penicillin" vs drug "penicillin v".
      if (mentionsAffirmatively(term, drug) || (containsPhrase(drug, term) && mentionsAffirmatively(term, term))) {
        const id = `allergy:direct:${tokenize(term).join(" ")}:${drug}`;
        if (!flags.has(id)) {
          flags.set(id, {
            id,
            drug,
            allergen: term,
            severity: "critical",
            message: `Patient's allergy record mentions "${term}" - this matches "${drug}". Verify and avoid if confirmed allergy.`,
          });
        }
      }
    });
  });

  return [...flags.values()];
}

function checkContraindications(newDrugs, conditionText) {
  if (tokenize(conditionText).length === 0) return [];
  const flags = new Map();

  labels(newDrugs).forEach((drug) => {
    CONTRAINDICATIONS.forEach((rule) => {
      if (!containsPhrase(drug, rule.drug)) return;
      if (!rule.conditions.some((c) => mentionsAffirmatively(conditionText, c))) return;
      const id = `contraindication:${rule.drug}:${rule.conditions[0]}`;
      if (!flags.has(id)) flags.set(id, { id, drug, severity: rule.severity, message: rule.msg });
    });
  });

  return [...flags.values()];
}

// Two or more drugs of one class across the new and existing lists, at least one of them new.
// Prescribing something the patient already takes is reported as a repeat, not a pair.
function checkDuplicateTherapy(newDrugs, existingMeds) {
  const newNames = labels(newDrugs);
  const allNames = [...newNames, ...labels(existingMeds)];
  const inClass = (names, group) => names.filter((name) => group.drugs.some((d) => containsPhrase(name, d)));

  return DUPLICATE_CLASSES.flatMap((group) => {
    const all = inClass(allNames, group);
    if (all.length < 2 || inClass(newNames, group).length === 0) return [];

    const unique = [...new Set(all)];
    const message =
      unique.length === 1
        ? `${unique[0]} is already in the patient's current medications (${group.name}) - this would duplicate therapy.`
        : `Duplicate ${group.name} therapy - ${unique.join(" + ")} are both present. Consider reviewing whether both are necessary.`;
    return [{ id: `duplicate:${group.name}`, class: group.name, drugs: unique, severity: "warning", message }];
  });
}

// A clinician-entered GFR replaces the lab-derived clearance, so a much higher value silently
// switches off renal limits. Require a reason when that happens.
function checkRenalInput(renal) {
  if (renal?.source !== "manual" || renal.labCrcl == null || renal.crcl <= renal.labCrcl * MANUAL_GFR_TOLERANCE) return [];
  return [
    {
      id: `renal:manual-gfr@${renal.crcl}`,
      severity: "critical",
      message: `The entered GFR of ${renal.crcl} mL/min is well above the ${renal.labCrcl} mL/min calculated from the latest creatinine, so renal dose limits were relaxed. Confirm the value.`,
    },
  ];
}

const count = (flags, severity) => flags.filter((f) => f.severity === severity).length;

// Runs every check and returns the structure the UI and the save endpoint both rely on.
function runSafetyCheck({ prescription, existingMeds = [], patient = {}, renal = {}, hepaticStatus = null, isPregnant = false }) {
  const interactions = checkInteractions(prescription, existingMeds);
  const allergyFlags = checkAllergies(prescription, patient.allergies);
  // Pregnancy is supplied for this prescription rather than stored on the patient.
  const conditionText = [patient.chronicDiseases, isPregnant ? "pregnant" : ""].filter(Boolean).join("; ");
  const contraindications = checkContraindications(prescription, conditionText);
  const duplicates = checkDuplicateTherapy(prescription, existingMeds);
  const dosing = evaluateDosing(prescription, { crcl: renal.crcl ?? null, hepaticStatus });
  dosing.flags.push(...checkRenalInput(renal));

  const allFlags = [...interactions, ...allergyFlags, ...contraindications, ...duplicates, ...dosing.flags];

  return {
    interactions,
    allergyFlags,
    contraindications,
    duplicates,
    doseFlags: dosing.flags,
    dosing: dosing.rows,
    renal,
    summary: {
      total: allFlags.length,
      critical: count(allFlags, "critical"),
      warning: count(allFlags, "warning"),
      info: count(allFlags, "info"),
      safe: allFlags.length === 0,
    },
    flags: allFlags.sort((a, b) => SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity)),
  };
}

module.exports = {
  checkInteractions,
  checkAllergies,
  checkContraindications,
  checkDuplicateTherapy,
  runSafetyCheck,
};
