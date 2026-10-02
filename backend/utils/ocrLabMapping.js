// Maps verified OCR rows (ocr-service test catalog) onto the clinical lab registry (data/referenceRanges.js)
// so they can be saved as a LabReport and flow into flagging, trends, alerts and risk scoring.
//
// Safety rule: a value is only passed on when its unit is the registry unit or a conversion we are sure of.
// Anything else is skipped with a reason, because a value in the wrong unit would be flagged wrongly.

const MG_DL_PER_MMOL = {
  glucose: 18.016,
  cholesterol: 38.67,
  triglycerides: 88.57,
  calcium: 4.008,
};

// ocrCode -> { code, name, unit (registry unit), factors: { normalizedUnit: multiplier } }
const MAPPINGS = {
  HGB: { code: "HB", unit: "g/dL", factors: { "g/dl": 1, "g/l": 0.1 } },
  RBC: { code: "RBC", unit: "x10^6/uL", factors: { "10^6/ul": 1 } },
  WBC: { code: "WBC", unit: "x10^3/uL", factors: { "10^3/ul": 1, "/cumm": 0.001 } },
  PLT: { code: "PLT", unit: "x10^3/uL", factors: { "10^3/ul": 1, "/cumm": 0.001 } },
  HCT: { code: "HCT", unit: "%", factors: { "%": 1 } },
  MCV: { code: "MCV", unit: "fL", factors: { fl: 1 } },
  ESR: { code: "ESR", unit: "mm/hr", factors: { "mm/hr": 1 } },
  CHOL: { code: "CHOL", unit: "mg/dL", factors: { "mg/dl": 1, "mmol/l": MG_DL_PER_MMOL.cholesterol } },
  LDL: { code: "LDL", unit: "mg/dL", factors: { "mg/dl": 1, "mmol/l": MG_DL_PER_MMOL.cholesterol } },
  HDL: { code: "HDL", unit: "mg/dL", factors: { "mg/dl": 1 } },
  TRIG: { code: "TG", unit: "mg/dL", factors: { "mg/dl": 1, "mmol/l": MG_DL_PER_MMOL.triglycerides } },
  GLU_F: { code: "GLU_F", unit: "mg/dL", factors: { "mg/dl": 1, "mmol/l": MG_DL_PER_MMOL.glucose } },
  GLU_R: { code: "GLU_R", unit: "mg/dL", factors: { "mg/dl": 1, "mmol/l": MG_DL_PER_MMOL.glucose } },
  HBA1C: { code: "HBA1C", unit: "%", factors: { "%": 1 } },
  TBIL: { code: "BILT", unit: "mg/dL", factors: { "mg/dl": 1, "umol/l": 1 / 17.1 } },
  ALT: { code: "ALT", unit: "U/L", factors: { "u/l": 1 } },
  AST: { code: "AST", unit: "U/L", factors: { "u/l": 1 } },
  ALP: { code: "ALP", unit: "U/L", factors: { "u/l": 1 } },
  ALB: { code: "ALB", unit: "g/dL", factors: { "g/dl": 1 } },
  BUN: { code: "BUN", unit: "mg/dL", factors: { "mg/dl": 1 } },
  CREA: { code: "CREAT", unit: "mg/dL", factors: { "mg/dl": 1, "umol/l": 1 / 88.4 } },
  URIC: { code: "URIC", unit: "mg/dL", factors: { "mg/dl": 1 } },
  NA: { code: "NA", unit: "mmol/L", factors: { "mmol/l": 1 } },
  K: { code: "K", unit: "mmol/L", factors: { "mmol/l": 1 } },
  CL: { code: "CL", unit: "mmol/L", factors: { "mmol/l": 1 } },
  CA: { code: "CA", unit: "mg/dL", factors: { "mg/dl": 1, "mmol/l": MG_DL_PER_MMOL.calcium } },
  TSH: { code: "TSH", unit: "mIU/L", factors: { "miu/l": 1 } },
  CRP: { code: "CRP", unit: "mg/L", factors: { "mg/l": 1 } },
};

// Spelling variants seen on Pakistani and international reports, reduced to one key per unit.
const UNIT_ALIASES = {
  "gm/dl": "g/dl",
  "gms/dl": "g/dl",
  "gm%": "g/dl",
  "iu/l": "u/l",
  "uiu/ml": "miu/l",
  "x10^3/ul": "10^3/ul",
  "10^9/l": "10^3/ul",
  "x10^9/l": "10^3/ul",
  "k/ul": "10^3/ul",
  "thou/ul": "10^3/ul",
  "10^3/mm3": "10^3/ul",
  "x10^6/ul": "10^6/ul",
  "10^12/l": "10^6/ul",
  "x10^12/l": "10^6/ul",
  "m/ul": "10^6/ul",
  "mill/cumm": "10^6/ul",
  "million/cumm": "10^6/ul",
  "millions/cumm": "10^6/ul",
  "cells/cumm": "/cumm",
  "/mm3": "/cumm",
  "/ul": "/cumm",
  cumm: "/cumm",
  "mm/1sthr": "mm/hr",
  "mm/1hr": "mm/hr",
};

function normalizeUnit(unit) {
  const compact = String(unit || "")
    .toLowerCase()
    .replace(/[µμ]/g, "u")
    .replace(/\s+/g, "")
    .replace(/×/g, "x")
    .replace(/\*/g, "^")
    .replace(/³/g, "^3")
    .replace(/⁶/g, "^6")
    .replace(/⁹/g, "^9")
    .replace(/¹²/g, "^12")
    .replace(/10e(\d+)/, "10^$1")
    .replace(/^(x?)10(\d+)\//, "$110^$2/");
  return UNIT_ALIASES[compact] || compact;
}

function skip(row, reason) {
  return { testName: row.testName || row.testCode || "Unnamed test", reason };
}

// rows: the verified rows as returned by labReportService (testCode, testName, numericValue, unit).
// Returns the clinical results to save plus every row that was left out and why.
function toClinicalResults(rows) {
  const results = [];
  const skipped = [];

  for (const row of rows || []) {
    const mapping = row.testCode ? MAPPINGS[row.testCode] : undefined;
    if (!row.testCode) {
      skipped.push(skip(row, "test not recognised"));
      continue;
    }
    if (!mapping) {
      skipped.push(skip(row, "not tracked in the clinical record"));
      continue;
    }
    if (typeof row.numericValue !== "number" || !Number.isFinite(row.numericValue)) {
      skipped.push(skip(row, "no numeric value"));
      continue;
    }
    const factor = mapping.factors[normalizeUnit(row.unit)];
    if (factor === undefined) {
      skipped.push(skip(row, `unit "${row.unit || "missing"}" cannot be converted safely to ${mapping.unit}`));
      continue;
    }
    results.push({
      testCode: mapping.code,
      testName: row.testName,
      value: Number((row.numericValue * factor).toPrecision(6)),
      unit: mapping.unit,
    });
  }
  return { results, skipped };
}

const DATE_PARTS = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

// OCR dates are free text. Day-first is assumed for slashes (the convention on local reports); anything
// impossible, unparseable or in the future falls back so a bad scan cannot date a result wrongly.
function parseReportDate(text, fallback) {
  const raw = String(text ?? "").trim();
  if (!raw) return fallback;

  let year;
  let month;
  let day;
  const iso = ISO_DATE.exec(raw);
  const dmy = DATE_PARTS.exec(raw);
  if (iso) [, year, month, day] = iso;
  else if (dmy) [, day, month, year] = dmy;
  else return fallback;

  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  const valid =
    date.getUTCFullYear() === Number(year) &&
    date.getUTCMonth() === Number(month) - 1 &&
    date.getUTCDate() === Number(day);
  if (!valid || date.getTime() > Date.now()) return fallback;
  return date;
}

module.exports = { toClinicalResults, parseReportDate, normalizeUnit, MAPPINGS };
