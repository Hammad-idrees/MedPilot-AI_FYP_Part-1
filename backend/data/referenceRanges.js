// Adult reference ranges in conventional units. Children (<18) have no range
// on purpose, so their results are flagged NO_REFERENCE instead of mis-flagged.
const ADULT = { ageMinYears: 18, ageMaxYears: 150 };

function r(testCode, testName, unit, category, low, high, criticalLow, criticalHigh, sex = null) {
  return { testCode, testName, unit, category, sex, low, high, criticalLow, criticalHigh, ...ADULT };
}

const REFERENCE_RANGES = [
  // Haematology
  r("HB", "Haemoglobin", "g/dL", "Haematology", 13.5, 17.5, 7, 20, "MALE"),
  r("HB", "Haemoglobin", "g/dL", "Haematology", 12.0, 15.5, 7, 20, "FEMALE"),
  r("WBC", "White blood cells", "x10^3/uL", "Haematology", 4.0, 11.0, 2, 30),
  r("PLT", "Platelets", "x10^3/uL", "Haematology", 150, 450, 50, 1000),
  r("HCT", "Haematocrit", "%", "Haematology", 41, 53, 20, 60, "MALE"),
  r("HCT", "Haematocrit", "%", "Haematology", 36, 46, 20, 60, "FEMALE"),
  r("RBC", "Red blood cells", "x10^6/uL", "Haematology", 4.5, 5.9, null, null, "MALE"),
  r("RBC", "Red blood cells", "x10^6/uL", "Haematology", 4.1, 5.1, null, null, "FEMALE"),
  r("MCV", "Mean corpuscular volume", "fL", "Haematology", 80, 100, null, null),
  r("ESR", "Erythrocyte sedimentation rate", "mm/hr", "Haematology", 0, 15, null, null, "MALE"),
  r("ESR", "Erythrocyte sedimentation rate", "mm/hr", "Haematology", 0, 20, null, null, "FEMALE"),
  r("INR", "INR", "", "Haematology", 0.8, 1.2, null, 5),

  // Diabetes
  r("GLU_F", "Glucose (fasting)", "mg/dL", "Diabetes", 70, 99, 40, 500),
  r("GLU_R", "Glucose (random)", "mg/dL", "Diabetes", 70, 140, 40, 500),
  r("HBA1C", "HbA1c", "%", "Diabetes", 4.0, 5.6, null, 14),

  // Lipids
  r("CHOL", "Total cholesterol", "mg/dL", "Lipids", null, 199, null, null),
  r("LDL", "LDL cholesterol", "mg/dL", "Lipids", null, 99, null, null),
  r("HDL", "HDL cholesterol", "mg/dL", "Lipids", 40, null, null, null, "MALE"),
  r("HDL", "HDL cholesterol", "mg/dL", "Lipids", 50, null, null, null, "FEMALE"),
  r("TG", "Triglycerides", "mg/dL", "Lipids", null, 149, null, null),

  // Renal
  r("CREAT", "Creatinine", "mg/dL", "Renal", 0.7, 1.3, null, 7, "MALE"),
  r("CREAT", "Creatinine", "mg/dL", "Renal", 0.6, 1.1, null, 7, "FEMALE"),
  r("BUN", "Blood urea nitrogen", "mg/dL", "Renal", 7, 20, null, 100),
  r("URIC", "Uric acid", "mg/dL", "Renal", 3.5, 7.2, null, null, "MALE"),
  r("URIC", "Uric acid", "mg/dL", "Renal", 2.6, 6.0, null, null, "FEMALE"),

  // Electrolytes
  r("NA", "Sodium", "mmol/L", "Electrolytes", 135, 145, 120, 160),
  r("K", "Potassium", "mmol/L", "Electrolytes", 3.5, 5.0, 2.5, 6.5),
  r("CL", "Chloride", "mmol/L", "Electrolytes", 98, 107, null, null),
  r("CA", "Calcium", "mg/dL", "Electrolytes", 8.5, 10.5, 6.5, 13),

  // Liver
  r("ALT", "ALT", "U/L", "Liver", 7, 56, null, null),
  r("AST", "AST", "U/L", "Liver", 10, 40, null, null),
  r("ALP", "Alkaline phosphatase", "U/L", "Liver", 44, 147, null, null),
  r("BILT", "Total bilirubin", "mg/dL", "Liver", 0.1, 1.2, null, 15),
  r("ALB", "Albumin", "g/dL", "Liver", 3.5, 5.0, null, null),

  // Endocrine / inflammation / cardiac
  r("TSH", "TSH", "mIU/L", "Endocrine", 0.4, 4.0, null, null),
  r("CRP", "C-reactive protein", "mg/L", "Inflammation", null, 5, null, null),
  r("TROP", "Troponin I", "ng/mL", "Cardiac", null, 0.04, null, 0.4),
];

module.exports = { REFERENCE_RANGES };
