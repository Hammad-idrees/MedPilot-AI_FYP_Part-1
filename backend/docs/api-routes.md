## MedPilot AI Backend – Implemented API Routes (So Far)

This file is an up-to-date snapshot of all backend routes currently wired in `app.js`, including request bodies and role requirements.

### Base URL

- Local dev base: `/api`

### Auth

#### `POST /api/auth/login`

- **Auth**: Public
- **Body (JSON)**:
  - `email` (string, required, valid email)
  - `password` (string, required)
- **Success**: `200 OK`
  - `{ message: "Login successful", token: "<JWT>", user: { ... } }`
- **Errors**
  - `400` validation: `{ message: "Validation failed", errors: [{ field, message }] }`
  - `401` invalid credentials: `{ message: "Invalid email or password" }`

#### `POST /api/auth/admin/create-doctor`

- **Auth**: `Bearer <JWT>`
- **Role**: `SYSTEM_ADMIN`
- **Body (JSON)**:
  - `fullName` (string, required)
  - `email` (string, required, valid email)
  - `password` (string, required, min 8 chars)
  - `phoneNumber` (string, required)
  - `hospital` (string, required)
  - `specialization` (string, required)
  - `licenceNumber` (string, required, unique)
- **Success**: `201 Created`
  - `{ message: "Doctor account created successfully", user }`
- **Errors**
  - `400` validation: `{ message: "Validation failed", errors: [...] }`
  - `401` not authenticated / not admin: `{ message: "Authentication required" }` or `{ message: "System admin access required" }`
  - `409` email exists: `{ message: "An account with this email already exists" }`

#### `POST /api/auth/admin/create-receptionist`

- **Auth**: `Bearer <JWT>`
- **Role**: `SYSTEM_ADMIN`
- **Body (JSON)**:
  - `fullName` (string, required)
  - `email` (string, required, valid email)
  - `password` (string, required, min 8 chars)
  - `phoneNumber` (string, required)
  - `hospital` (string, required)
- **Success**: `201 Created`
  - `{ message: "Receptionist account created successfully", user }`
- **Errors**
  - `400` validation: `{ message: "Validation failed", errors: [...] }`
  - `401` not authenticated / not admin: `{ message: "Authentication required" }` or `{ message: "System admin access required" }`
  - `409` email exists: `{ message: "An account with this email already exists" }`

### Users

#### `GET /api/users/doctors`

- **Auth**: `Bearer <JWT>`
- **Role**: `RECEPTIONIST` or `SYSTEM_ADMIN`
- **Body**: None
- **Success**: `200 OK`
  - `{ doctors: [{ id, fullName, email, hospital, doctorProfile: { specialization } }] }`
- **Errors**
  - `401` auth/role failures: `{ message: "Authentication required" }` or `{ message: "Access denied" }`

### Admin – Users (System Admin)

All endpoints below require:

- `Authorization: Bearer <JWT>`
- Logged-in role: `SYSTEM_ADMIN`

#### `GET /api/admin/users`

- **Body**: None
- **Query (optional)**
  - `role`: `DOCTOR` or `RECEPTIONIST`
- **Success**: `200 OK`
  - `{ users: [...] }`

#### `GET /api/admin/users/:id`

- **Params**
  - `id` (user id, integer)
- **Body**: None
- **Success**: `200 OK`
  - `{ user: ... }`

#### `PATCH /api/admin/users/:id`

- **Params**
  - `id` (user id, integer)
- **Body (JSON)** (all optional; send only fields you want to change)
  - `fullName` (string)
  - `email` (string, valid email)
  - `password` (string, min 8 chars)
  - `phoneNumber` (string)
  - `hospital` (string)
  - Doctor-only fields (only applied if the target user is a `DOCTOR`)
    - `specialization` (string)
    - `licenceNumber` (string, unique)
- **Success**: `200 OK`
  - `{ message: "User updated successfully", user }`
- **Errors**
  - `400` validation/user errors (e.g. user not found): `{ message: "..." }` or `{ message: "Validation failed", errors: [...] }`
  - `401` auth failures: `{ message: "Authentication required" }` / `{ message: "System admin access required" }`
  - `409` conflicts: `{ message: "An account with this email already exists" }` or `{ message: "Licence number is already in use" }`

#### `DELETE /api/admin/users/:id`

- **Params**
  - `id` (user id, integer)
- **Body**: None
- **Success**: `200 OK`
  - `{ message: "User deleted successfully" }`
- **Errors**
  - `400` cannot delete (referenced by patients, or system admin): `{ message: "..." }`
  - `401` auth failures: `{ message: "Authentication required" }` / `{ message: "System admin access required" }`

### Admin – Dashboard Stats (System Admin)

#### `GET /api/admin/stats`

- **Auth**: `Bearer <JWT>`
- **Role**: `SYSTEM_ADMIN`
- **Body**: None
- **Success**: `200 OK`
  - `{ stats: { totalPatients, totalDoctors, totalReceptionists } }`

### Patients

#### `GET /api/patients`

- **Auth**: `Bearer <JWT>`
- **Role**: `RECEPTIONIST`
- **Body**: None
- **Success**: `200 OK`
  - `{ patients: [{ id, fullName, cnic, dateOfBirth, gender, bloodGroup, assignedDoctorId, createdAt }] }`
- **Errors**
  - `401` auth/role failures: `{ message: "Authentication required" }` or `{ message: "Access denied" }`

#### `POST /api/patients`

- **Auth**: `Bearer <JWT>`
- **Role**: `RECEPTIONIST`
- **Body (JSON)**:
  - `fullName` (string, required)
  - `dateOfBirth` (string, required, ISO date, e.g. `"1999-01-31"`)
  - `gender` (string, required: `"MALE" | "FEMALE" | "OTHER"`)
  - `phoneNumber` (string, required)
  - `cnic` (string, required, unique)
  - `bloodGroup` (string, required)
  - `allergies` (string, optional)
  - `chronicDiseases` (string, optional)
- **Success**: `201 Created`
  - `{ message: "Patient created successfully", patient }`
- **Errors**
  - `400` validation: `{ message: "Validation failed", errors: [...] }`
  - `401` auth/role failures: `{ message: "Authentication required" }` or `{ message: "Access denied" }`
  - `409` CNIC exists: `{ message: "A patient with this CNIC already exists" }`

#### `PUT /api/patients/:id/assign`

- **Auth**: `Bearer <JWT>`
- **Role**: `RECEPTIONIST`
- **Params**
  - `id` (patient id, integer)
- **Body (JSON)**:
  - `doctorId` (integer, required; must reference an existing `DOCTOR` user)
- **Success**: `200 OK`
  - `{ message: "Patient assigned successfully", patient }`
- **Errors**
  - `400` validation: `{ message: "Validation failed", errors: [...] }`
  - `400` patient not found: `{ message: "Patient not found" }`
  - `400` invalid doctor: `{ message: "doctorId must reference an existing DOCTOR user" }`
  - `401` auth/role failures: `{ message: "Authentication required" }` or `{ message: "Access denied" }`

#### `DELETE /api/patients/:id`

- **Auth**: `Bearer <JWT>`
- **Role**: `RECEPTIONIST`
- **Params**
  - `id` (patient id, integer)
- **Body**: None
- **Success**: `200 OK`
  - `{ message: "Patient deleted successfully" }`
- **Errors**
  - `400` validation/patient not found: `{ message: "..." }` or `{ message: "Validation failed", errors: [...] }`
  - `401` auth/role failures: `{ message: "Authentication required" }` or `{ message: "Access denied" }`

#### `GET /api/patients/my`

- **Auth**: `Bearer <JWT>`
- **Role**: `DOCTOR`
- **Body**: None
- **Success**: `200 OK`
  - `{ patients: [...] }` (only patients assigned to the logged-in doctor)
- **Errors**
  - `401` auth/role failures: `{ message: "Authentication required" }` or `{ message: "Access denied" }`

### Health

#### `GET /api/health`

- **Auth**: Public
- **Body**: None
- **Success**: `200 OK`
  - `{ status, timestamp }`

### Clinical Decision Support

#### `GET /api/clinical-support/patients/:id/differential`

- **Auth**: `Bearer <JWT>`
- **Role**: `DOCTOR`
- **Params**
  - `id` (patient id, integer; must be assigned to logged-in doctor)
- **Body**: None
- **Success**: `200 OK`
  - `{ support: { source, generatedAt, patientId, differentials: [...], explanation, disclaimer } }`
- **Errors**
  - `400` validation and request failures (e.g. invalid id, patient not assigned, ai-engine unavailable)
  - `401` auth/role failures

#### `POST /api/clinical-support/diagnosis`

- **Auth**: `Bearer <JWT>`
- **Role**: `DOCTOR`
- **Body (JSON)**:
  - `patientId` (integer, required; must be assigned to logged-in doctor)
  - `age` (integer, optional)
  - `gender` (`MALE|FEMALE|OTHER`, optional)
  - `chiefComplaint` (string, required)
  - `symptoms` (string array, required, non-empty)
  - `additionalNotes` (string, optional)
- **Success**: `200 OK`
  - `{ support: { source, generatedAt, patientId, patientSnapshot, inputs, differentials(top 3), explanation, disclaimer } }`
- **Errors**
  - `400` validation and ai-engine errors
  - `401` auth/role failures


### Clinical data (vitals, labs, visits)

All routes require `Bearer <JWT>`. `DOCTOR` may only access patients assigned to them (`403` otherwise).
`RECEPTIONIST` (lab staff) may only *enter* vitals and lab results for any patient; every read route and visits are doctor-only.
Lab results for a registered test code must use the registry unit (`400` otherwise). Unknown patient: `404`. Validation failure: `400` with `errors: [{ field, message }]`.

#### `GET /api/clinical-data/reference-ranges`

- **Role**: `DOCTOR`, `RECEPTIONIST`
- **Success**: `200` — `{ ranges: [{ testCode, testName, unit, category, sex, ageMinYears, ageMaxYears, low, high, criticalLow, criticalHigh }] }`
- Adult ranges only. A patient under 18 gets `NO_REFERENCE` flags rather than adult limits.

#### `POST /api/clinical-data/vitals`

- **Role**: `DOCTOR`, `RECEPTIONIST`
- **Body**: `patientId` (required) plus at least one of `systolicBp`, `diastolicBp`, `heartRate`, `respiratoryRate`,
  `temperatureC`, `spo2`, `glucoseMgDl`, `weightKg`; optional `recordedAt` (ISO), `notes`
- **Success**: `201` — `{ vitals }`

#### `POST /api/clinical-data/labs`

- **Role**: `DOCTOR`, `RECEPTIONIST`
- **Body**: `patientId`, `results: [{ testCode, value, unit?, testName?, refLow?, refHigh? }]` (1–100), optional `reportDate`, `labName`, `notes`
- Flags are computed server-side (any client-supplied `flag` is ignored) from the patient's age at `reportDate` and sex:
  `NORMAL | LOW | HIGH | CRITICAL_LOW | CRITICAL_HIGH | NO_REFERENCE`.
  Unknown test codes must supply `unit` (and may supply `refLow`/`refHigh`); without a range they are `NO_REFERENCE`.
- **Success**: `201` — `{ report: { id, reportDate, source: "MANUAL", results: [...], summary: { abnormalCount, criticalCount, noReferenceCount } } }`

#### `GET /api/clinical-data/patient/:patientId/overview`

- **Success**: `200` — `{ vitals, labReports, visits, abnormalResults }` (one round trip for the patient timeline)

Also: `GET /patient/:patientId/vitals`, `GET /patient/:patientId/labs`, `GET /patient/:patientId/visits`.

#### `GET /api/clinical-data/patient/:patientId/labs/trend?testCode=GLU_F`

- **Success**: `200` — `{ testCode, testName, unit, points: [{ date, value, flag, refLow, refHigh }] }` oldest first

#### `POST /api/clinical-data/visits`

- **Role**: `DOCTOR` (others get `401`)
- **Body**: `patientId`, `summary` (required), `plan`, `visitDate`
- **Success**: `201` — `{ visit }`

### Duplicate detection on patient creation

`POST /api/patients` returns `409` with `{ code: "POSSIBLE_DUPLICATE", duplicates: [{ id, fullName, cnic (masked), reason }] }`
when an existing patient has the same date of birth and a near-identical name, or the same phone number and a similar name.
Resend the same body with `confirmDuplicate: true` to create the patient anyway. A repeated CNIC is always a plain `409`.

### AI engine

#### `GET /api/ai-engine/health`

- **Role**: any authenticated role
- **Success**: `200` `{ status: "ok", ...upstream }`. Otherwise `502 { status: "degraded" }` or `503 { status: "offline", detail }`.

### Medication safety

All routes: `Bearer <JWT>`, role `DOCTOR`, and the patient must be assigned to the logged-in doctor
(`403` otherwise, `404` if the patient does not exist). The patient's saved allergies, conditions and current
medications are read server-side; nothing the client sends can add to or hide them.

#### `POST /api/medication-safety/check`

- **Body**: `patientId`, `prescription: [{ drugName, dose?, frequency? }]` (1-30 items), optional `gfr` (mL/min, 0-250;
  a clinician-entered value that overrides the lab-derived one), optional `hepaticStatus`
  (`Normal | Mild impairment | Moderate impairment | Severe impairment`), optional `isPregnant` (boolean; pregnancy is
  not stored on the patient, so it is supplied per prescription and switches on the pregnancy contraindications)
- **Success**: `200` — `{ result: { interactions, allergyFlags, contraindications, duplicates, doseFlags, dosing, renal, flags, summary } }`
  - Every flag has an `id`, a `severity` (`critical | warning | info`) and a `message`. `flags` is all of them, most severe
    first. Interaction, allergy, contraindication and duplicate ids describe the drugs (`interaction:warfarin+aspirin`).
    Dose, renal and hepatic ids end in `@<position>:<hash of dose and frequency>`, so an acknowledgement for one dose cannot
    be reused for a different dose or a second line of the same drug.
  - Dose findings: a single dose outside the range, the daily total (dose x frequency) over the adult maximum, renal
    avoid/reduce rules, hepatic cautions, and `renal:<drug>:unknown` (a warning) when a kidney-restricted drug is prescribed
    with no clearance available. A manual `gfr` more than 25% above the lab-derived clearance raises a critical
    `renal:manual-gfr@...` flag that needs a reason.
  - `dosing` has one row per drug with reference data: `{ index, drugName, unit, proposed, recommended: { min, max }, status: ok|high|low|unknown, renalAdjusted, note }`.
  - `renal`: `{ crcl, source: "lab" | "manual" | "unavailable", creatinineMgDl, asOf, stale }`. With `source: "lab"`, clearance is
    Cockcroft-Gault from the latest creatinine; `stale` is true after 90 days. Renal limits are skipped when unavailable.
  - Matching is whole-word and ignores negated mentions ("not pregnant"; negation only counts within the same comma or
    semicolon clause). Common brand names and spelling variants (Brufen, Augmentin, Panadol, sulpha, ...) map to the generic
    names, and an aspirin allergy also flags other NSAIDs. A drug with no entry in the knowledge base raises
    no flags, so an empty result means "nothing known", not "proven safe".

#### Saving is gated: `POST /api/patient-records/prescription`

The body gains `overrides: { [flagId]: reason }`, plus optional `gfr`, `hepaticStatus` and `isPregnant`. It is validated:
at most 30 drugs, text fields at most 50 characters (`notes` 500, prescription `notes` 1000), at most 100 overrides with
reasons up to 500 characters. The server re-runs the check on the
final drugs and answers `409 { code: "UNACKNOWLEDGED_CRITICAL", flags: [...] }` unless every critical flag has a reason of at
least 5 characters. On success the record stores a `safetyReview` JSON (summary, renal basis, flags with their `overrideReason`).

#### `GET /api/medication-safety/prescriptions/:id/pdf`

- **Role**: `DOCTOR`, only for prescriptions they wrote (`403` otherwise)
- **Success**: `200 application/pdf` attachment `prescription-<id>.pdf` with patient details, the drug table, the safety review
  and any acknowledgements. Text outside Latin-1 (for example Urdu names) is printed as `?` because the standard PDF fonts
  do not cover it.

### Predictive analytics

All routes: `Bearer <JWT>`, role `DOCTOR`, and the patient must be assigned to the logged-in doctor (`403` otherwise, `404`
if the patient does not exist). Patients under 18 are refused with `400` because the models were trained on adults.
Scores come from the local model service (`RISK_ENGINE_URL`, see `ai-engine/README.md`) and are shown together with
guideline-based statuses. If the service is down, slow, not configured, returns an error, rejects the values as out of
range (for example a crisis-range blood pressure) or returns a malformed answer, the assessment still succeeds with guideline
results only and `mlError` says why. The service's response is checked field by field and only whitelisted fields are kept.

#### `GET /api/predictive/patients/:patientId/inputs`

- **Success**: `200` — `{ patient, features, provenance, heightCm, weightKg, extraLabs }`
  - `features` are the values the models will use, read from the record: age and sex, the latest vitals with both blood
    pressure numbers, and the newest value of each lab (a newer result always replaces an older, worse one; several
    reports on one day are ordered by entry).
  - `provenance[feature]` is `{ source: "lab" | "vitals" | "patient" | "derived" | "clinician", date }`.
  - BMI appears only once a height is known. Height is not stored on the patient, so the last height a doctor entered is
    offered again (`heightCm`).

#### `POST /api/predictive/patients/:patientId/assess`

- **Body**: optional `overrides` — numbers the doctor typed, which replace the record for this assessment:
  `heightCm` (100-230), `bmi`, `systolicBp`, `diastolicBp`, `glucose`, `totalCholesterol`, `creatinine`, `urea`, `sodium`,
  `potassium`, `hemoglobin`, `exerciseAngina` (0 or 1). Unknown keys, non-numbers and implausible values (for example a
  systolic BP of 0) are a `400`. The limits are wide on purpose, so a crisis-range reading can still be entered. A typed glucose
  replaces every recorded glucose, in the guideline rules as well as for the model.
- **Success**: `201` — `{ id, createdAt, patientId, mlAvailable, mlError, modelVersion, topCategory, conditions, inputs, disclaimer }`
  - `conditions`, each `{ key, label, category, probability, mlCategory, ml, guideline, summary, interventions }`:
    `diabetes`, `heart`, `kidney` (model score, plus a guideline for diabetes and kidney), `hypertension` and
    `dyslipidaemia` (guideline only). A condition with neither a score nor a guideline result is omitted, except that
    model-only conditions stay as `category: "unknown"` cards with the reason when the model service is down.
  - `mlCategory` is the model's own band (under 30% low, under 60% medium, otherwise high), kept apart from the merged
    `category` so the score can be coloured honestly.
  - `category` is `low | medium | high | unknown`. It is the more severe of the model's score band (under 30% low, under 60%
    medium, otherwise high) and the guideline status, so a low score cannot hide a guideline-range result.
  - `ml` is the model service's result: `probability`, `prevalence`, `drivers` (what pushed the score up or down compared
    with a typical patient without the condition), `imputed`, `outOfRange`, `model`; or `status: "insufficient_data"`.
  - `guideline` is `{ status, category, detail, basis, measuredOn?, stale? }` from ACC/AHA (blood pressure), ADA (HbA1c and
    glucose), ATP III (lipids) or CKD-EPI 2021 / KDIGO (eGFR and category). Low blood pressure (under 90/60) and low glucose
    (under 70; under 54 is high) are reported rather than called normal. `measuredOn` is the newest date among the inputs
    used, and `stale` is true after a year; values the doctor typed carry neither.
  - `interventions` are suggested next steps for the category; they are prompts, not orders.
  - Scores are written as `>99%` or `<1%` in text, never 0% or 100%. The assessment is stored for the history.

#### `GET /api/predictive/patients/:patientId/history`

- **Success**: `200` — `{ assessments: [{ id, createdAt, topCategory, modelVersion, mlAvailable, conditions: [{ key, label, category, probability }] }] }`, newest first, at most 20.

#### `GET /api/predictive/cohort`

- **Success**: `200` — `{ patients: [{ id, fullName, age, gender, latest }] }` for the doctor's assigned patients, ordered from
  highest to lowest latest `topCategory`; patients never assessed come last. `latest` is the newest history summary or `null`.

#### `GET /api/predictive/models`

- **Success**: `200` — `{ available, cards }` with the model cards (rows, cross-validation, calibration, caveats) from the model
  service, or `{ available: false, reason, cards: {} }` if it cannot be reached.
