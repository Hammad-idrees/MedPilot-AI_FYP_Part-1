/**
 * Explainable Diagnosis — Symptom-Weight Rule Definitions
 *
 * Each condition maps to an object of { symptom: weight }.
 * Weights are floats in [0, 1] representing how strongly a symptom
 * correlates with the condition.  These are curated by clinical
 * heuristics; no ML model is involved.
 */

const CONDITION_RULES = {
  Influenza: {
    fever: 0.85,
    cough: 0.7,
    fatigue: 0.6,
    body_aches: 0.75,
    headache: 0.5,
    sore_throat: 0.45,
    chills: 0.65,
    runny_nose: 0.4,
  },

  "COVID-19": {
    fever: 0.8,
    cough: 0.75,
    fatigue: 0.65,
    loss_of_taste: 0.9,
    loss_of_smell: 0.9,
    shortness_of_breath: 0.85,
    body_aches: 0.55,
    sore_throat: 0.5,
    headache: 0.5,
  },

  "Common Cold": {
    runny_nose: 0.85,
    sneezing: 0.8,
    sore_throat: 0.7,
    cough: 0.55,
    mild_headache: 0.4,
    fatigue: 0.35,
  },

  Pneumonia: {
    fever: 0.9,
    cough: 0.85,
    shortness_of_breath: 0.9,
    chest_pain: 0.8,
    fatigue: 0.6,
    chills: 0.55,
    rapid_breathing: 0.75,
  },

  Migraine: {
    headache: 0.95,
    nausea: 0.7,
    sensitivity_to_light: 0.8,
    sensitivity_to_sound: 0.75,
    visual_disturbances: 0.65,
    fatigue: 0.4,
  },

  Malaria: {
    fever: 0.9,
    chills: 0.85,
    sweating: 0.8,
    headache: 0.65,
    nausea: 0.6,
    vomiting: 0.55,
    body_aches: 0.5,
    fatigue: 0.7,
  },

  "Strep Throat": {
    sore_throat: 0.95,
    fever: 0.75,
    swollen_lymph_nodes: 0.8,
    headache: 0.45,
    rash: 0.4,
    nausea: 0.35,
  },

  Dengue: {
    fever: 0.9,
    headache: 0.75,
    body_aches: 0.85,
    rash: 0.7,
    nausea: 0.55,
    vomiting: 0.5,
    fatigue: 0.65,
    eye_pain: 0.6,
  },

  Asthma: {
    shortness_of_breath: 0.9,
    wheezing: 0.85,
    chest_tightness: 0.8,
    cough: 0.7,
    rapid_breathing: 0.65,
  },

  Gastroenteritis: {
    nausea: 0.8,
    vomiting: 0.85,
    diarrhea: 0.9,
    abdominal_pain: 0.75,
    fever: 0.5,
    fatigue: 0.45,
    dehydration: 0.6,
  },

  "Urinary Tract Infection": {
    painful_urination: 0.9,
    frequent_urination: 0.85,
    abdominal_pain: 0.6,
    fever: 0.5,
    cloudy_urine: 0.7,
    fatigue: 0.35,
  },

  Tuberculosis: {
    cough: 0.9,
    fever: 0.75,
    night_sweats: 0.85,
    weight_loss: 0.8,
    fatigue: 0.7,
    chest_pain: 0.6,
    shortness_of_breath: 0.55,
  },
};

module.exports = CONDITION_RULES;
