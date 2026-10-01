/**
 * Curated treatment guidelines for the conditions MedPilot covers.
 *
 * READ BEFORE EDITING OR RELYING ON THIS FILE
 *  - This is a teaching and decision-support data set written from the cited public guidelines. It has NOT been
 *    reviewed or signed off by a clinician. `REVIEW_STATUS` says so and the API repeats it with every plan.
 *    Have a qualified clinician check every regimen, dose and caution before any claim of clinical use.
 *  - Doses are typical adult doses for a patient with normal kidney and liver function. Local formularies,
 *    resistance patterns and licences differ: the clinician decides.
 *  - A drug that is not in data/drugDatabase.js raises no safety flag. An empty safety result means
 *    "nothing known to be wrong", never "proven safe".
 *  - The rule table decides what is shown. No language model is involved.
 *
 * Shape of an entry
 *   id, name, category
 *   aliases   diagnosis wording that maps here (matched as whole words; see utils/treatmentPlan.js)
 *   excludes  words that stop an alias matching ("diabetes" must not match "diabetes insipidus")
 *   appliesTo who the content is written for: { minAge, sex, notPregnant }. Outside it the plan is withheld, not adapted.
 *   regimens  each: id, label, line (first | alternative | add-on), when, drugs[], cautions[]
 *             drug: drugName, dose, route, frequency, duration, note   (dose and frequency are parsed by the
 *             safety check, so keep them in the form "500 mg" / "Twice daily"; the whole course must be
 *             expressible in these fields, never only in the note)
 *   nonDrug, monitoring, redFlags, followUp, relatedCalculators, sources[]
 */

const REVIEW_STATUS = {
  reviewed: false,
  label: "Draft: not yet reviewed by a clinician",
  message:
    "Curated from the cited guidelines for teaching and decision support. It has not been clinically reviewed. " +
    "Check doses, local resistance and your formulary before prescribing.",
};

const GUIDELINES = [
  {
    id: "type2-diabetes",
    name: "Type 2 diabetes mellitus",
    category: "Endocrine",
    aliases: ["type 2 diabetes", "type ii diabetes", "t2dm", "diabetes mellitus type 2", "diabetes mellitus", "niddm", "adult onset diabetes"],
    excludes: [
      "insipidus", "gestational", "pregnancy", "type 1", "type i diabetes", "t1dm", "iddm", "insulin dependent", "juvenile", "lada",
      "ketoacidosis", "dka", "hyperosmolar", "hhs", "hypoglycaemia", "hypoglycemia", "neonatal", "steroid induced",
    ],
    appliesTo: { minAge: 18, notPregnant: true },
    summary: "Lifestyle change plus metformin first, with early addition of a second agent chosen for the patient's heart, kidney and weight profile.",
    nonDrug: [
      "Structured diabetes education and dietary review; aim for 5-10% weight loss if overweight",
      "At least 150 minutes of moderate activity a week, with resistance exercise twice a week",
      "Stop smoking; limit refined carbohydrate and sugary drinks",
    ],
    regimens: [
      {
        id: "metformin-first-line",
        label: "Metformin",
        line: "first",
        when: "First-line for most adults with eGFR of 45 or more and no contraindication.",
        drugs: [
          { drugName: "Metformin", dose: "500 mg", route: "Oral", frequency: "Twice daily", duration: "Long-term / Ongoing", note: "Start 500 mg once daily with a meal and increase over 2-4 weeks to 500-1000 mg twice daily (maximum 2000 mg/day) to limit stomach upset." },
        ],
        cautions: [
          "Do not start if eGFR is under 30. Review the dose if eGFR is 30-45.",
          "Stop temporarily during acute illness with dehydration, and around iodinated contrast.",
          "Long-term use can lower vitamin B12: check periodically.",
        ],
      },
      {
        id: "sglt2-add-on",
        label: "SGLT2 inhibitor (add-on)",
        line: "add-on",
        when: "Add (or use first if metformin is not suitable) for established cardiovascular disease, heart failure or chronic kidney disease, regardless of HbA1c.",
        drugs: [
          { drugName: "Empagliflozin", dose: "10 mg", route: "Oral", frequency: "Once daily", duration: "Long-term / Ongoing", note: "Dapagliflozin 10 mg once daily is an equivalent alternative." },
        ],
        cautions: [
          "Genital fungal infections are common; counsel on hygiene.",
          "Risk of euglycaemic ketoacidosis: stop when acutely unwell, fasting or before surgery.",
          "Glucose-lowering effect falls as eGFR falls; do not start empagliflozin below an eGFR of 20 (dapagliflozin below 25). Check eGFR before starting and during treatment.",
          "During Ramadan or other prolonged fasting, review the dose and timing beforehand: dehydration and ketoacidosis risk (IDF-DAR 2021).",
        ],
      },
      {
        id: "sulfonylurea-alternative",
        label: "Sulfonylurea (where cost limits other options)",
        line: "alternative",
        when: "Alternative second agent when newer drugs are unavailable or unaffordable.",
        drugs: [
          { drugName: "Gliclazide MR", dose: "30 mg", route: "Oral", frequency: "Once daily", duration: "Long-term / Ongoing", note: "Modified-release; titrate to 120 mg once daily." },
        ],
        cautions: [
          "Hypoglycaemia and weight gain; avoid in frail older adults and those with erratic meals.",
          "Reduce the dose in renal impairment.",
          "Fasting (Ramadan) raises the risk of hypoglycaemia: review the dose or choose another agent first.",
        ],
      },
    ],
    monitoring: [
      "HbA1c every 3 months until at target, then every 6 months (individualised target, commonly under 7%)",
      "Blood pressure, lipids, urine albumin-to-creatinine ratio and eGFR at least yearly",
      "Annual retinal screening and foot examination",
    ],
    redFlags: [
      "Vomiting, abdominal pain, rapid breathing or drowsiness: check ketones and glucose urgently (ketoacidosis).",
      "Glucose above 600 mg/dL, or confusion with marked dehydration: hyperosmolar state, emergency care.",
      "Sweating, tremor, palpitations, confusion or glucose under 70 mg/dL (especially on a sulfonylurea): treat the hypoglycaemia first, then review the regimen.",
    ],
    followUp: { interval: "3 months", note: "Review HbA1c, tolerability and adherence." },
    relatedCalculators: ["egfr", "bmi", "ascvd-10yr"],
    sources: [
      { name: "American Diabetes Association, Standards of Care in Diabetes", year: 2024, url: "https://diabetesjournals.org/care/issue/47/Supplement_1" },
      { name: "WHO guideline on pharmacological treatment of type 2 diabetes (essential medicines)", year: 2023 },
      { name: "IDF-DAR Practical Guidelines: diabetes and Ramadan", year: 2021 },
    ],
  },

  {
    id: "hypertension",
    name: "Hypertension",
    category: "Cardiovascular",
    aliases: ["hypertension", "high blood pressure", "htn", "essential hypertension"],
    excludes: [
      "pulmonary", "portal", "intracranial", "ocular", "intraocular", "pregnancy", "gestational", "pre-eclampsia", "preeclampsia",
      "crisis", "emergency", "urgency", "malignant", "accelerated", "renovascular", "secondary", "resistant", "white coat", "masked",
    ],
    appliesTo: { minAge: 18, notPregnant: true },
    summary: "Confirm with repeated readings, treat to under 130/80 mmHg where tolerated, and start two drugs together when blood pressure is 20/10 mmHg or more above target.",
    nonDrug: [
      "Salt intake under 5 g a day; more fruit, vegetables and potassium-rich food unless kidney disease",
      "Weight loss if overweight, regular aerobic exercise, limit alcohol, stop smoking",
    ],
    regimens: [
      {
        id: "acei-or-arb",
        label: "ACE inhibitor or ARB",
        line: "first",
        when: "First-line, especially with diabetes, chronic kidney disease with albuminuria, or heart failure.",
        drugs: [
          { drugName: "Lisinopril", dose: "10 mg", route: "Oral", frequency: "Once daily", duration: "Long-term / Ongoing", note: "Titrate to 20-40 mg. Losartan 50 mg once daily is the alternative if cough develops." },
        ],
        cautions: [
          "Contraindicated in pregnancy and in women planning pregnancy.",
          "Check potassium and creatinine 1-2 weeks after starting or changing the dose.",
          "Never combine an ACE inhibitor with an ARB.",
          "Use with great care if renal artery stenosis is suspected (a sudden creatinine rise after starting is the warning).",
        ],
      },
      {
        id: "ccb",
        label: "Calcium channel blocker",
        line: "first",
        when: "First-line, particularly in older patients or where ACE inhibitors and ARBs are unsuitable.",
        drugs: [
          { drugName: "Amlodipine", dose: "5 mg", route: "Oral", frequency: "Once daily", duration: "Long-term / Ongoing", note: "Increase to 10 mg after 2-4 weeks if needed." },
        ],
        cautions: ["Ankle swelling is common and dose-related.", "Use with care in heart failure with reduced ejection fraction (amlodipine is acceptable)."],
      },
      {
        id: "thiazide-like",
        label: "Thiazide-like diuretic",
        line: "first",
        when: "First-line, often combined with an ACE inhibitor or ARB.",
        drugs: [
          { drugName: "Chlorthalidone", dose: "12.5 mg", route: "Oral", frequency: "Once daily", duration: "Long-term / Ongoing", note: "Indapamide 1.5 mg modified-release once daily is an alternative." },
        ],
        cautions: ["Check sodium, potassium and uric acid; can worsen gout and glucose control.", "Less effective when eGFR is under 30."],
      },
      {
        id: "dual-start",
        label: "Two-drug start (stage 2 hypertension)",
        line: "first",
        when: "Blood pressure 20/10 mmHg or more above target: start an ACE inhibitor or ARB with a calcium channel blocker, ideally as a single combination tablet.",
        drugs: [
          { drugName: "Lisinopril", dose: "10 mg", route: "Oral", frequency: "Once daily", duration: "Long-term / Ongoing", note: "" },
          { drugName: "Amlodipine", dose: "5 mg", route: "Oral", frequency: "Once daily", duration: "Long-term / Ongoing", note: "" },
        ],
        cautions: ["See the cautions for each drug above.", "Review at 2-4 weeks and titrate."],
      },
    ],
    monitoring: [
      "Home or ambulatory readings to confirm the diagnosis and the response",
      "Recheck blood pressure every 2-4 weeks until at target, then every 3-6 months",
      "Potassium, creatinine and eGFR after starting or changing an ACE inhibitor, ARB or diuretic; annual lipids and glucose",
    ],
    redFlags: [
      "Blood pressure above 180/120 mmHg with chest pain, breathlessness, neurological symptoms, visual change or confusion: emergency care.",
      "Blood pressure above 180/120 mmHg without symptoms: same-day clinical review and repeat measurement.",
      "Sudden severe headache, or hypertension in pregnancy: urgent assessment.",
      "Onset before 30, very severe or resistant hypertension, or low potassium: look for a secondary cause.",
    ],
    followUp: { interval: "4 weeks", note: "Recheck blood pressure and electrolytes." },
    relatedCalculators: ["ascvd-10yr", "egfr"],
    sources: [
      { name: "2017 ACC/AHA Guideline for the Prevention, Detection, Evaluation, and Management of High Blood Pressure in Adults", year: 2017 },
      { name: "ESH Guidelines for the management of arterial hypertension", year: 2023 },
    ],
  },

  {
    id: "dyslipidaemia",
    name: "Dyslipidaemia and cardiovascular prevention",
    category: "Cardiovascular",
    aliases: ["dyslipidaemia", "dyslipidemia", "hyperlipidaemia", "hyperlipidemia", "hypercholesterolaemia", "hypercholesterolemia", "high cholesterol", "raised cholesterol", "elevated ldl"],
    // very high triglycerides need a different approach (fibrate, diet, secondary causes) and familial forms need a specialist
    excludes: ["familial", "homozygous", "heterozygous", "hypertriglyceridaemia", "hypertriglyceridemia", "triglycerides"],
    appliesTo: { minAge: 18, notPregnant: true },
    summary: "Statin intensity follows cardiovascular risk: high-intensity for established disease or LDL of 190 mg/dL or more, moderate-to-high by estimated risk otherwise.",
    nonDrug: ["Mediterranean-style diet, less saturated fat and refined carbohydrate", "Regular aerobic exercise, weight loss, stop smoking, limit alcohol"],
    regimens: [
      {
        id: "statin-high",
        label: "High-intensity statin",
        line: "first",
        when: "Established cardiovascular disease, LDL 190 mg/dL or more, or very high estimated 10-year risk.",
        drugs: [
          { drugName: "Atorvastatin", dose: "40 mg", route: "Oral", frequency: "Once daily", duration: "Long-term / Ongoing", note: "Increase to 80 mg if the LDL reduction is under 50%. Rosuvastatin 20 mg once daily is an alternative." },
        ],
        cautions: ["Check ALT before starting and if symptoms suggest liver injury.", "Report unexplained muscle pain or weakness; check creatine kinase.", "Avoid in pregnancy."],
      },
      {
        id: "statin-moderate",
        label: "Moderate-intensity statin",
        line: "first",
        when: "Diabetes aged 40-75 (whatever the calculated risk), or intermediate 10-year risk (7.5% to under 20%) after a risk discussion.",
        drugs: [
          { drugName: "Atorvastatin", dose: "20 mg", route: "Oral", frequency: "Once daily", duration: "Long-term / Ongoing", note: "Rosuvastatin 10 mg once daily is an alternative." },
        ],
        cautions: ["As above.", "Several drugs raise statin levels (clarithromycin, azole antifungals, amiodarone): the safety check covers the common ones."],
      },
    ],
    monitoring: ["Lipid profile 4-12 weeks after starting, then every 3-12 months", "ALT at baseline; repeat only if clinically indicated"],
    redFlags: [
      "LDL of 190 mg/dL or more, or a strong family history of early heart disease: consider familial hypercholesterolaemia and specialist review.",
      "Triglycerides above 500 mg/dL: risk of pancreatitis; a statin alone is not the treatment, so seek specialist advice.",
    ],
    followUp: { interval: "3 months", note: "Repeat lipids and check adherence." },
    relatedCalculators: ["ascvd-10yr"],
    sources: [{ name: "2018 AHA/ACC Guideline on the Management of Blood Cholesterol", year: 2018 }],
  },

  {
    id: "community-acquired-pneumonia",
    name: "Community-acquired pneumonia (adult, outpatient)",
    category: "Respiratory",
    aliases: ["community acquired pneumonia", "community-acquired pneumonia", "cap", "pneumonia", "lobar pneumonia", "bacterial pneumonia"],
    // "chest infection" and "lower respiratory tract infection" are deliberately not aliases: most are bronchitis and need no antibiotic
    excludes: ["aspiration", "hospital acquired", "hospital-acquired", "ventilator", "pneumocystis", "tuberculosis", "covid", "viral pneumonia", "interstitial", "atypical", "recurrent"],
    appliesTo: { minAge: 18 },
    summary: "Assess severity with CURB-65 first. Mild disease can be treated at home with amoxicillin or doxycycline; comorbidity calls for a broader combination.",
    nonDrug: ["Rest, fluids and paracetamol for fever and pain", "Review at 48 hours; stop smoking", "Consider a repeat chest X-ray at 6 weeks for smokers or patients over 50"],
    regimens: [
      {
        id: "cap-healthy",
        label: "Previously healthy, no comorbidity",
        line: "first",
        when: "No chronic heart, lung, liver or kidney disease, diabetes, alcohol use or immunosuppression, and no recent antibiotics.",
        drugs: [
          { drugName: "Amoxicillin", dose: "1 g", route: "Oral", frequency: "Three times daily", duration: "5 days", note: "Doxycycline 100 mg twice daily is the alternative." },
        ],
        cautions: [
          "Continue until clinically stable; the minimum course is 5 days.",
          "Penicillin allergy: use doxycycline, but not in pregnancy (use a macrolide instead).",
        ],
      },
      {
        id: "cap-comorbid",
        label: "With comorbidity or recent antibiotics",
        line: "first",
        when: "Chronic heart, lung, liver or kidney disease, diabetes, alcohol use, malignancy or antibiotics in the last 3 months.",
        drugs: [
          { drugName: "Amoxicillin-clavulanate", dose: "875 mg", route: "Oral", frequency: "Twice daily", duration: "5 days", note: "Combine with a macrolide or doxycycline." },
          { drugName: "Azithromycin", dose: "500 mg", route: "Oral", frequency: "Once daily", duration: "3 days", note: "A 3-day course (the alternative is 500 mg on day 1, then 250 mg daily for 4 days). Doxycycline 100 mg twice daily can replace it, but not in pregnancy." },
        ],
        cautions: [
          "A respiratory fluoroquinolone alone (levofloxacin 750 mg daily) is an alternative but should be avoided until tuberculosis is excluded: it partly treats TB, hides it and selects resistance, which matters in Pakistan. It also carries tendon and QT risks.",
          "Macrolides prolong the QT interval: check the interaction flags.",
        ],
      },
    ],
    monitoring: ["Clinical review at 48-72 hours: fever, breathing, oral intake", "Oxygen saturation if available; admit if it is below 92%"],
    redFlags: [
      "CURB-65 of 2 or more, oxygen saturation under 92%, confusion, respiratory rate of 30 or more or low blood pressure: hospital assessment.",
      "No improvement at 48-72 hours, haemoptysis, cough for more than 2 weeks, night sweats or weight loss: reassess, image the chest and send sputum for tuberculosis before repeating antibiotics.",
    ],
    followUp: { interval: "48 hours", note: "Phone or in-person review, then at the end of the course." },
    relatedCalculators: ["curb65"],
    sources: [
      { name: "ATS/IDSA Diagnosis and Treatment of Adults with Community-acquired Pneumonia", year: 2019 },
      { name: "BTS Guidelines for the management of community acquired pneumonia in adults", year: 2009 },
    ],
  },

  {
    id: "asthma",
    name: "Asthma (adult, maintenance)",
    category: "Respiratory",
    // "wheezing" is deliberately not an alias: wheeze can also be COPD, heart failure or anaphylaxis
    aliases: ["asthma", "bronchial asthma", "reactive airway disease"],
    excludes: ["cardiac asthma", "acute", "status asthmaticus", "exacerbation", "attack", "life threatening", "near fatal", "occupational", "aspirin"],
    appliesTo: { minAge: 18 },
    summary: "An inhaled corticosteroid is the foundation; relief with a short-acting beta-agonist alone is no longer advised.",
    nonDrug: ["Check inhaler technique and adherence at every visit", "Identify and reduce triggers (smoke, dust, pets, aspirin or beta-blockers if they provoke symptoms)", "Written action plan; yearly influenza vaccination"],
    regimens: [
      {
        id: "asthma-ics-formoterol",
        label: "Low-dose ICS-formoterol as needed (preferred)",
        line: "first",
        when: "Symptoms less than daily, or any adult with mild asthma. The same inhaler relieves symptoms and treats inflammation.",
        drugs: [
          { drugName: "Budesonide-formoterol", dose: "160 mcg", route: "Inhaled", frequency: "As needed (PRN)", duration: "Long-term / Ongoing", note: "One or two inhalations when symptoms occur (delivered dose 160/4.5 mcg). Maximum 12 inhalations in a day." },
        ],
        cautions: ["Do not use a beta-agonist reliever alone.", "Step up to regular low-dose ICS-formoterol if symptoms are frequent."],
      },
      {
        id: "asthma-ics-saba",
        label: "Low-dose inhaled steroid plus salbutamol as needed",
        line: "alternative",
        when: "When ICS-formoterol is unavailable.",
        drugs: [
          { drugName: "Beclometasone", dose: "100 mcg", route: "Inhaled", frequency: "Twice daily", duration: "Long-term / Ongoing", note: "Low-dose ICS; rinse the mouth after use." },
          { drugName: "Salbutamol", dose: "100 mcg", route: "Inhaled", frequency: "As needed (PRN)", duration: "Long-term / Ongoing", note: "Two puffs when symptoms occur." },
        ],
        cautions: ["More than two reliever uses a week means control is poor: review technique and step up."],
      },
    ],
    monitoring: ["Symptom control, reliever use and night waking at every review", "Peak flow or spirometry at diagnosis and yearly"],
    redFlags: ["Cannot complete sentences, silent chest, cyanosis, exhaustion, or peak flow under 50% of best: emergency treatment.", "Use of oral steroids twice in a year signals uncontrolled asthma: specialist review."],
    followUp: { interval: "4-8 weeks", note: "Review control and inhaler technique after any change." },
    relatedCalculators: [],
    sources: [{ name: "Global Initiative for Asthma (GINA) Global Strategy for Asthma Management and Prevention", year: 2024 }],
  },

  {
    id: "copd",
    name: "COPD (stable)",
    category: "Respiratory",
    aliases: ["copd", "chronic obstructive pulmonary disease", "chronic obstructive airway disease", "emphysema", "chronic bronchitis"],
    excludes: ["exacerbation", "acute exacerbation"],
    appliesTo: { minAge: 18 },
    summary: "Stop smoking, then a long-acting bronchodilator; dual bronchodilators when breathlessness limits daily life.",
    nonDrug: ["Smoking cessation is the single most effective intervention", "Pulmonary rehabilitation, annual influenza and pneumococcal vaccination", "Assess for long-term oxygen if resting saturation is 88% or below"],
    regimens: [
      {
        id: "copd-lama",
        label: "Long-acting antimuscarinic (LAMA)",
        line: "first",
        when: "Mild symptoms (mMRC under 2, CAT under 10) and few exacerbations.",
        drugs: [
          { drugName: "Tiotropium", dose: "18 mcg", route: "Inhaled", frequency: "Once daily", duration: "Long-term / Ongoing", note: "Dry-powder capsule inhaled through the device; do not swallow the capsule." },
        ],
        cautions: ["Caution in narrow-angle glaucoma and urinary retention."],
      },
      {
        id: "copd-laba-lama",
        label: "Dual bronchodilator (LABA + LAMA)",
        line: "first",
        when: "Breathlessness that limits daily life (mMRC 2 or more, CAT 10 or more), or symptoms despite a single long-acting bronchodilator.",
        drugs: [
          { drugName: "Tiotropium", dose: "18 mcg", route: "Inhaled", frequency: "Once daily", duration: "Long-term / Ongoing", note: "Fixed-dose LAMA/LABA combination inhalers are preferable where available, for adherence." },
          { drugName: "Formoterol", dose: "12 mcg", route: "Inhaled", frequency: "Twice daily", duration: "Long-term / Ongoing", note: "" },
        ],
        cautions: [
          "Add an inhaled corticosteroid only for frequent exacerbations with blood eosinophils of 300/uL or more (or 100 or more with two exacerbations a year). Inhaled steroids raise the risk of pneumonia.",
          "Avoid a LABA without a LAMA, and avoid an inhaled steroid alone.",
        ],
      },
      {
        id: "copd-saba",
        label: "Short-acting reliever",
        line: "add-on",
        when: "Reliever for breakthrough breathlessness alongside maintenance treatment.",
        drugs: [{ drugName: "Salbutamol", dose: "100 mcg", route: "Inhaled", frequency: "As needed (PRN)", duration: "Long-term / Ongoing", note: "One to two puffs when needed." }],
        cautions: ["Rising reliever use signals poor control or an exacerbation."],
      },
    ],
    monitoring: ["Symptom score (mMRC or CAT) and exacerbations at each review", "Spirometry at diagnosis and at least yearly", "Inhaler technique"],
    redFlags: [
      "Increasing breathlessness, purulent sputum or confusion: exacerbation, needs same-day assessment.",
      "Haemoptysis, weight loss, night sweats or clubbing: investigate for tuberculosis and lung cancer.",
    ],
    followUp: { interval: "3 months", note: "Review symptoms, technique and smoking status." },
    relatedCalculators: [],
    sources: [{ name: "Global Initiative for Chronic Obstructive Lung Disease (GOLD) Report", year: 2024 }],
  },

  {
    id: "uncomplicated-cystitis",
    name: "Uncomplicated cystitis (non-pregnant women)",
    category: "Infection",
    aliases: ["uncomplicated cystitis", "cystitis", "urinary tract infection", "uti", "lower urinary tract infection", "acute cystitis", "bladder infection"],
    excludes: [
      "pyelonephritis", "upper", "febrile", "urosepsis", "sepsis", "complicated", "catheter", "male", "men", "pregnancy", "pregnant",
      "prostatitis", "child", "paediatric", "pediatric", "recurrent", "renal", "kidney", "loin",
    ],
    appliesTo: { minAge: 18, sex: "FEMALE", notPregnant: true },
    summary: "A short course of nitrofurantoin or a single dose of fosfomycin; use trimethoprim-sulfamethoxazole only when a culture supports it.",
    nonDrug: ["Increase fluids; simple analgesia", "Send a urine culture if symptoms persist, recur within 4 weeks, or the patient is in a risk group"],
    regimens: [
      {
        id: "cystitis-nitrofurantoin",
        label: "Nitrofurantoin",
        line: "first",
        when: "First-line when eGFR is 30 or more.",
        drugs: [{ drugName: "Nitrofurantoin", dose: "100 mg", route: "Oral", frequency: "Twice daily", duration: "5 days", note: "Modified-release; take with food." }],
        cautions: [
          "Avoid when eGFR is under 30: it is ineffective and risks toxicity.",
          "Do not use for suspected kidney infection or in late pregnancy.",
          "Haemolysis in G6PD deficiency: ask about it (it is common in Pakistan).",
          "Rare lung and liver reactions with prolonged use.",
        ],
      },
      {
        id: "cystitis-fosfomycin",
        label: "Fosfomycin",
        line: "alternative",
        when: "Single-dose alternative, or when nitrofurantoin is unsuitable.",
        drugs: [{ drugName: "Fosfomycin", dose: "3 g", route: "Oral", frequency: "Once daily", duration: "1 day", note: "Single sachet dissolved in water, taken on an empty stomach." }],
        cautions: ["Slightly lower cure rates than other options in some studies."],
      },
      {
        id: "cystitis-tmp-smx",
        label: "Trimethoprim-sulfamethoxazole (culture-guided only)",
        line: "alternative",
        when: "Only when a culture shows susceptibility, or local resistance is known to be under about 20% and there has been no recent use. Resistance in Pakistan is usually well above that, so do not use it empirically.",
        drugs: [{ drugName: "Trimethoprim-sulfamethoxazole", dose: "160 mg", route: "Oral", frequency: "Twice daily", duration: "3 days", note: "160/800 mg tablet (trimethoprim component shown)." }],
        cautions: ["Resistance is high in many parts of South Asia: check the local antibiogram or the culture.", "Interacts with warfarin, ACE inhibitors and methotrexate; avoid in sulfonamide allergy and G6PD deficiency."],
      },
    ],
    monitoring: ["Symptom resolution within 2-3 days", "Culture result if sent"],
    redFlags: [
      "Fever, loin pain, vomiting or rigors: possible kidney infection, needs a longer course and often admission (nitrofurantoin does not reach kidney tissue).",
      "Pregnancy, diabetes with poor control, male patient, structural abnormality or catheter: treat as complicated.",
      "Recurrent infections (3 or more a year): investigate.",
    ],
    followUp: { interval: "1 week", note: "Only if symptoms persist." },
    relatedCalculators: ["egfr"],
    sources: [
      { name: "IDSA/ESCMID Guideline for acute uncomplicated cystitis and pyelonephritis in women", year: 2011 },
      { name: "European Association of Urology Guidelines on Urological Infections", year: 2024 },
    ],
  },

  {
    id: "streptococcal-pharyngitis",
    name: "Streptococcal pharyngitis (sore throat)",
    category: "Infection",
    // "sore throat" and plain "pharyngitis" are deliberately not aliases: most are viral and need no antibiotic
    aliases: ["streptococcal pharyngitis", "strep throat", "group a streptococcal pharyngitis", "bacterial pharyngitis", "bacterial tonsillitis", "streptococcal tonsillitis"],
    excludes: ["viral", "diphtheria", "peritonsillar", "quinsy", "epiglottitis", "abscess", "mononucleosis", "glandular fever"],
    appliesTo: { minAge: 18 },
    summary: "Most sore throats are viral. Treat only when group A streptococcus is likely or proven, with a 10-day penicillin.",
    nonDrug: ["Paracetamol or ibuprofen, fluids, throat lozenges", "Test (rapid antigen or culture) when Centor features are present: fever, tonsillar exudate, tender neck glands, no cough"],
    regimens: [
      {
        id: "strep-penicillin",
        label: "Penicillin V or amoxicillin",
        line: "first",
        when: "Confirmed or highly likely group A streptococcal infection.",
        drugs: [{ drugName: "Penicillin V", dose: "500 mg", route: "Oral", frequency: "Twice daily", duration: "10 days", note: "Amoxicillin 500 mg twice daily for 10 days is equivalent." }],
        cautions: ["Complete all 10 days to prevent rheumatic fever.", "Penicillin allergy: see the alternatives."],
      },
      {
        id: "strep-benzathine",
        label: "Benzathine penicillin G (single injection)",
        line: "alternative",
        when: "When completing 10 days of tablets is unlikely, or rheumatic fever has occurred before.",
        drugs: [{ drugName: "Benzathine penicillin", dose: "1.2 MU", route: "IM", frequency: "Once daily", duration: "1 day", note: "Single deep intramuscular dose of 1.2 million units." }],
        cautions: ["Painful injection; never give intravenously.", "Not for patients with a penicillin allergy."],
      },
      {
        id: "strep-allergy-mild",
        label: "Penicillin allergy, not severe",
        line: "alternative",
        when: "A past reaction that was not anaphylaxis, angioedema or a severe skin reaction.",
        drugs: [{ drugName: "Cefalexin", dose: "500 mg", route: "Oral", frequency: "Twice daily", duration: "10 days", note: "" }],
        cautions: ["Avoid if the penicillin reaction was immediate or severe."],
      },
      {
        id: "strep-allergy-severe",
        label: "Severe penicillin allergy",
        line: "alternative",
        when: "Anaphylaxis, angioedema or a severe skin reaction to penicillin.",
        drugs: [{ drugName: "Clindamycin", dose: "300 mg", route: "Oral", frequency: "Three times daily", duration: "10 days", note: "Azithromycin is a second choice, but streptococcal macrolide resistance is common." }],
        cautions: ["Clindamycin carries a risk of Clostridioides difficile infection."],
      },
    ],
    monitoring: ["Improvement within 48-72 hours", "No routine test of cure"],
    redFlags: [
      "Drooling, muffled voice, trismus, or unilateral swelling: peritonsillar abscess or epiglottitis, emergency.",
      "Difficulty breathing or swallowing saliva: emergency.",
      "A grey-white membrane on the tonsils or pharynx, or a swollen 'bull' neck: diphtheria (outbreaks occur in Pakistan). Isolate, take a throat swab and refer urgently.",
      "Sore throat in a patient taking carbimazole, methimazole or clozapine: stop the drug and check a full blood count the same day (agranulocytosis).",
      "Rash, joint pain or dark urine weeks after a sore throat: rheumatic fever or glomerulonephritis.",
    ],
    followUp: { interval: "As needed", note: "Review if no improvement at 72 hours." },
    relatedCalculators: [],
    sources: [{ name: "IDSA Clinical Practice Guideline for the Diagnosis and Management of Group A Streptococcal Pharyngitis", year: 2012 }],
  },

  {
    id: "acute-gastroenteritis",
    name: "Acute gastroenteritis (adult)",
    category: "Gastrointestinal",
    aliases: ["acute gastroenteritis", "gastroenteritis", "acute diarrhoea", "acute diarrhea", "infectious diarrhoea", "infectious diarrhea", "diarrhoea and vomiting", "stomach flu", "food poisoning"],
    excludes: [
      "bloody", "dysentery", "cholera", "c difficile", "clostridium", "traveller", "traveler", "chronic", "persistent", "child", "infant", "typhoid", "enteric",
    ],
    appliesTo: { minAge: 18 },
    summary: "Rehydration is the treatment. Antibiotics are not routinely needed.",
    nonDrug: ["Oral rehydration solution (low-osmolarity ORS) after each loose stool; continue eating as tolerated", "Hand hygiene and safe food and water; stay home until 48 hours after symptoms stop (food handlers and carers)"],
    regimens: [
      {
        id: "gastro-ors",
        label: "Oral rehydration",
        line: "first",
        when: "All patients.",
        drugs: [{ drugName: "Oral rehydration salts", dose: "1 sachet", route: "Oral", frequency: "As needed (PRN)", duration: "Until diarrhoea settles", note: "Dissolve one sachet in the volume of clean water stated on the packet; sip frequently." }],
        cautions: ["Avoid anti-motility drugs (loperamide) if there is blood in the stool or high fever."],
      },
      {
        id: "gastro-antiemetic",
        label: "Antiemetic for troublesome vomiting",
        line: "add-on",
        when: "Vomiting that prevents oral rehydration.",
        drugs: [{ drugName: "Ondansetron", dose: "4 mg", route: "Oral", frequency: "As needed (PRN)", duration: "1-2 days", note: "4 mg every 8 hours as needed, maximum 3 doses a day." }],
        cautions: ["Prolongs the QT interval: avoid with other QT-prolonging drugs or a known long QT."],
      },
    ],
    monitoring: ["Urine output, thirst, dizziness on standing", "Weight if available"],
    redFlags: [
      "Blood or mucus in the stool, fever above 39 C, or severe abdominal pain: stool culture and review for antibiotics.",
      "Fever lasting more than 3 days, or fever with abdominal pain and constipation or diarrhoea: think of enteric (typhoid) fever. Send a blood culture before antibiotics; extensively drug-resistant typhoid is common in Pakistan.",
      "Signs of dehydration (very dry mouth, little urine, dizziness, confusion) or inability to keep fluids down: IV fluids.",
      "Symptoms longer than 7 days, recent antibiotics or hospital stay, age over 70, pregnancy or immunosuppression: investigate (consider C. difficile).",
    ],
    followUp: { interval: "As needed", note: "Review if not improving in 48 hours." },
    relatedCalculators: [],
    sources: [
      { name: "WHO Oral rehydration salts: production of the new ORS", year: 2006 },
      { name: "ACG Clinical Guidelines: Diagnosis, Treatment, and Prevention of Acute Diarrheal Infections in Adults", year: 2016 },
    ],
  },

  {
    id: "gerd",
    name: "Gastro-oesophageal reflux disease",
    category: "Gastrointestinal",
    // plain "dyspepsia" is deliberately not an alias: it needs H. pylori testing first (see the cautions below)
    aliases: ["gerd", "gord", "gastro-oesophageal reflux disease", "gastroesophageal reflux disease", "acid reflux", "reflux oesophagitis", "reflux esophagitis", "heartburn"],
    excludes: ["barrett", "stricture", "achalasia", "infant", "child"],
    appliesTo: { minAge: 18 },
    summary: "Lifestyle advice and an 8-week proton pump inhibitor, then the lowest dose that controls symptoms.",
    nonDrug: ["Raise the head of the bed; avoid late meals; lose weight if overweight", "Reduce trigger foods, alcohol and smoking"],
    regimens: [
      {
        id: "gerd-ppi",
        label: "Proton pump inhibitor",
        line: "first",
        when: "Typical reflux symptoms with no alarm features.",
        drugs: [{ drugName: "Omeprazole", dose: "20 mg", route: "Oral", frequency: "Once daily", duration: "8 weeks", note: "Take 30 minutes before breakfast. Step down to the lowest effective dose or on-demand use afterwards." }],
        cautions: [
          "Interacts with clopidogrel (reduces its effect): pantoprazole is preferred.",
          "Long-term use: review the need regularly; low magnesium, B12 and fracture risk.",
          "Dyspepsia without typical reflux symptoms: test for and treat Helicobacter pylori first (common in Pakistan) rather than starting a long PPI course.",
        ],
      },
    ],
    monitoring: ["Symptom response at 4-8 weeks", "Review the need for long-term treatment at least yearly"],
    redFlags: [
      "Difficulty or pain swallowing, persistent vomiting, weight loss, gastrointestinal bleeding, anaemia, or new symptoms at age 60 or over: urgent endoscopy.",
      "Chest pain with exertion, sweating or breathlessness: treat as cardiac until proven otherwise.",
    ],
    followUp: { interval: "8 weeks", note: "Review response; endoscopy if symptoms persist." },
    relatedCalculators: [],
    sources: [{ name: "ACG Clinical Guideline for the Diagnosis and Management of Gastroesophageal Reflux Disease", year: 2022 }],
  },
];

const byId = new Map(GUIDELINES.map((g) => [g.id, g]));

module.exports = { GUIDELINES, REVIEW_STATUS, getGuideline: (id) => byId.get(id) ?? null };
