/* ───────────────────────────────────────────────────────────────────────────
   Demo/simulation helpers for Predictive Analytics.
   Replace these with real AI model API calls when the backend is ready.
──────────────────────────────────────────────────────────────────────────── */

const RISK_RULES = [
  {
    condition: "Type 2 Diabetes",
    icon: "🩸",
    color: "violet",
    check: ({ bmi, bp, smoking, labs }) => {
      let score = 0;
      if (bmi >= 30) score += 30;
      else if (bmi >= 25) score += 15;
      if (smoking === "current") score += 20;
      const glucose = labs?.find((l) => /glucose|sugar/i.test(l.testName));
      if (glucose && parseFloat(glucose.value) >= 100) score += 35;
      const hba1c = labs?.find((l) => /hba1c|glycated/i.test(l.testName));
      if (hba1c && parseFloat(hba1c.value) >= 5.7) score += 25;
      return Math.min(score, 98);
    },
    factors: (inputs) => {
      const f = [];
      if (inputs.bmi >= 30) f.push({ label: "Obesity (BMI ≥ 30)", impact: "high" });
      if (inputs.smoking === "current") f.push({ label: "Active smoking", impact: "medium" });
      const g = inputs.labs?.find((l) => /glucose/i.test(l.testName));
      if (g) f.push({ label: `Fasting glucose ${g.value} mg/dL`, impact: parseFloat(g.value) >= 126 ? "high" : "medium" });
      return f;
    },
    interventions: [
      "Lifestyle modification — dietary counselling, 150 min/week exercise",
      "Metformin prophylaxis if HbA1c ≥ 5.7% with additional risk factors",
      "6-monthly fasting glucose and HbA1c monitoring",
      "Refer to endocrinology if glucose ≥ 126 mg/dL on repeat",
    ],
    explain: (score) => score >= 60
      ? "Elevated fasting glucose combined with high BMI and lifestyle factors indicate significant pre-diabetic risk. Early lifestyle intervention can reverse this trajectory."
      : "Borderline metabolic indicators. Dietary changes and weight management should be prioritised.",
  },
  {
    condition: "Hypertension",
    icon: "❤️",
    color: "red",
    check: ({ bp, age, bmi, labs }) => {
      let score = 0;
      const [sys] = (bp || "").split("/").map(Number);
      if (sys >= 140) score += 50;
      else if (sys >= 130) score += 30;
      else if (sys >= 120) score += 15;
      if (bmi >= 30) score += 20;
      if (age >= 55) score += 20;
      return Math.min(score, 98);
    },
    factors: (inputs) => {
      const f = [];
      const [sys] = (inputs.bp || "0/0").split("/").map(Number);
      if (sys >= 130) f.push({ label: `Systolic BP ${sys} mmHg`, impact: sys >= 140 ? "high" : "medium" });
      if (inputs.bmi >= 25) f.push({ label: `Elevated BMI (${inputs.bmi})`, impact: inputs.bmi >= 30 ? "high" : "medium" });
      if (inputs.age >= 55) f.push({ label: `Age ≥ 55 yrs`, impact: "medium" });
      return f;
    },
    interventions: [
      "DASH diet — reduce sodium to <2.3 g/day",
      "Weight reduction if BMI > 25",
      "Regular aerobic exercise (30 min/day, most days)",
      "Monthly BP monitoring; start ACE inhibitor if consistently ≥ 140/90",
    ],
    explain: (score) => score >= 60
      ? "Blood pressure readings and anthropometric data indicate high probability of developing essential hypertension. Pharmacotherapy may be required alongside lifestyle modification."
      : "Prehypertensive range. Lifestyle optimisation alone may prevent progression.",
  },
  {
    condition: "Dyslipidaemia",
    icon: "🫀",
    color: "amber",
    check: ({ labs }) => {
      let score = 0;
      const ldl = labs?.find((l) => /ldl/i.test(l.testName));
      const tc  = labs?.find((l) => /total.cholesterol|cholesterol/i.test(l.testName));
      const hdl = labs?.find((l) => /hdl/i.test(l.testName));
      if (ldl  && parseFloat(ldl.value) >= 130) score += 40;
      if (tc   && parseFloat(tc.value)  >= 200) score += 30;
      if (hdl  && parseFloat(hdl.value) < 40)  score += 25;
      return Math.min(score, 98);
    },
    factors: (inputs) => {
      const f = [];
      const ldl = inputs.labs?.find((l) => /ldl/i.test(l.testName));
      const hdl = inputs.labs?.find((l) => /hdl/i.test(l.testName));
      if (ldl) f.push({ label: `LDL ${ldl.value} mg/dL`, impact: parseFloat(ldl.value) >= 160 ? "high" : "medium" });
      if (hdl && parseFloat(hdl.value) < 40) f.push({ label: `Low HDL ${hdl.value} mg/dL`, impact: "high" });
      return f;
    },
    interventions: [
      "Mediterranean diet — increase omega-3, reduce saturated fat",
      "Statin therapy if 10-yr ASCVD risk > 7.5%",
      "Repeat lipid panel in 3 months after dietary change",
      "Refer to cardiology if LDL > 190 mg/dL",
    ],
    explain: (score) => score >= 60
      ? "Lipid panel shows unfavourable profile — elevated LDL with low HDL. Cardiovascular event risk is elevated; statin therapy should be considered."
      : "Borderline lipid values. Dietary modification and repeat testing recommended.",
  },
  {
    condition: "Chronic Kidney Disease",
    icon: "🫘",
    color: "blue",
    check: ({ labs }) => {
      let score = 0;
      const cr = labs?.find((l) => /creatinine/i.test(l.testName));
      const egfr = labs?.find((l) => /egfr|gfr/i.test(l.testName));
      if (cr   && parseFloat(cr.value) > 1.2)   score += 45;
      if (egfr && parseFloat(egfr.value) < 60)   score += 50;
      return Math.min(score, 98);
    },
    factors: (inputs) => {
      const f = [];
      const cr = inputs.labs?.find((l) => /creatinine/i.test(l.testName));
      const egfr = inputs.labs?.find((l) => /egfr|gfr/i.test(l.testName));
      if (cr) f.push({ label: `Creatinine ${cr.value} mg/dL`, impact: parseFloat(cr.value) > 2 ? "high" : "medium" });
      if (egfr && parseFloat(egfr.value) < 60) f.push({ label: `eGFR ${egfr.value} mL/min`, impact: "high" });
      return f;
    },
    interventions: [
      "Nephrology referral if eGFR < 45 mL/min",
      "Strict BP control (target < 130/80)",
      "Avoid nephrotoxic drugs (NSAIDs, contrast agents)",
      "Dietary protein restriction if eGFR < 30",
    ],
    explain: (score) => score >= 50
      ? "Renal function markers indicate impaired kidney filtration. Immediate nephrology input and medication review are recommended."
      : "Borderline renal function. Monitor closely with 3-monthly creatinine and eGFR.",
  },
];

export function runRiskModel(inputs) {
  return RISK_RULES.map((rule) => {
    const score = rule.check(inputs);
    const category = score >= 70 ? "high" : score >= 40 ? "medium" : "low";
    return {
      condition: rule.condition,
      icon: rule.icon,
      color: rule.color,
      score,
      category,
      factors: rule.factors(inputs),
      explanation: rule.explain(score),
      interventions: rule.interventions,
    };
  }).filter((r) => r.score > 10)
    .sort((a, b) => b.score - a.score);
}

export const DEMO_LAB_REPORTS = [
  {
    id: "r1",
    reportType: "Lipid Profile",
    labDate: "2026-04-10",
    rows: [
      { testName: "Total Cholesterol", value: "218", unit: "mg/dL", status: "high" },
      { testName: "LDL Cholesterol",   value: "142", unit: "mg/dL", status: "high" },
      { testName: "HDL Cholesterol",   value: "38",  unit: "mg/dL", status: "low"  },
      { testName: "Triglycerides",     value: "195", unit: "mg/dL", status: "high" },
    ],
  },
  {
    id: "r2",
    reportType: "Complete Blood Count + Metabolic",
    labDate: "2026-03-01",
    rows: [
      { testName: "Fasting Glucose",   value: "112", unit: "mg/dL", status: "high" },
      { testName: "HbA1c",             value: "5.9",  unit: "%",    status: "high" },
      { testName: "Creatinine",        value: "1.4",  unit: "mg/dL",status: "high" },
      { testName: "eGFR",              value: "58",   unit: "mL/min",status: "low" },
    ],
  },
];

export const TREND_DATA = [
  { date: "Jan",  diabetes: 28, hypertension: 35, dyslipidaemia: 44 },
  { date: "Feb",  diabetes: 32, hypertension: 38, dyslipidaemia: 51 },
  { date: "Mar",  diabetes: 44, hypertension: 46, dyslipidaemia: 58 },
  { date: "Apr",  diabetes: 56, hypertension: 55, dyslipidaemia: 65 },
  { date: "Now",  diabetes: 64, hypertension: 62, dyslipidaemia: 72 },
];
