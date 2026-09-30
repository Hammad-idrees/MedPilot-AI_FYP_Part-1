# MedPilot AI: handover

Written 2026-10-01 for whoever continues the project towards FYP Mid-II. It covers what exists, how to run it, and
everything that is still to do, in enough detail to start each item without asking the previous author.

Reference document: *FYP Mid-I Report* (8 modules, use cases UC-01 to UC-18). OCR (Module 1) was deliberately left out of
the work so far; it is listed at the end so nothing is lost.

---

## 1. Where things stand

**Nothing in this handover's "done" list is committed.** All work sits uncommitted on branch
`feat/phase0-phase2-foundations-labs` (based on `main`, about 80 changed or new files). **First action: review and commit it,
push the branch, open a PR.** Until then it exists only on one laptop.

### Done

| Area | Report module | What exists |
|---|---|---|
| Foundations | - | Dockerfiles and `docker-compose.yml`, GitHub Actions CI (backend, frontend, ai-engine), `.env.example` files, README, test setups (Jest+Supertest, Vitest, pytest) |
| Patient data | 2 | Vitals, lab entry with automatic flagging (age/sex-specific ranges) and trends, visit summaries, abnormal-results banner, duplicate-patient detection |
| Medication safety | 5 | Server-side interaction/allergy/contraindication/duplicate checks, renal (Cockcroft-Gault from labs) and hepatic dosing, daily-maximum checks, save gate that needs a written reason for critical flags, prescription PDF |
| Predictive analytics | 4 | Three trained models (diabetes, heart disease, kidney disease) with explanations, guideline statuses (BP, glycaemia, lipids, eGFR), suggested next steps, assessment history, risk-ranked patient list |
| Existing before this work | 3, 6 | Diagnosis (external LLM) and X-ray analysis (external MedGemma), patient management, role dashboards |

### Verification status (what has and has not been proven)

| Check | Result when the work stopped |
|---|---|
| Backend tests | 296 pass (Jest, real Postgres for the integration suites) |
| Python tests | 77 pass (they train models into a temporary folder) |
| Frontend tests | 70 pass (Vitest) |
| Frontend build and lint of new code | pass (lint has about 26 errors in older files, see 6.4) |
| UI walked through in a browser | lab entry, duplicate warning, medication flow end to end (incl. PDF), predictive flow (high-risk and healthy patient) |
| **Docker images built** | **No.** The Docker daemon was not running. `docker compose config` validates; images were never built or started |
| **CI run on GitHub** | **No.** The workflow file has never executed |
| Backend coverage | new code 92-100%; whole backend about 65% (older auth/patient/admin code has no tests). The 80% target is **not** met |
| Independent reviews | Each phase was reviewed by code, security and (for ML) ML-engineering reviewers; their valid findings are fixed. Remaining accepted items are in section 6 |

---

## 2. Run it

Prerequisites: Node 22+, PostgreSQL 14+, Python 3.11+ (3.12 in Docker).

```bash
# everything in containers (first build is slow: the ai-engine image trains the models)
export JWT_SECRET=$(openssl rand -hex 32)
export SYSTEM_ADMIN_PASSWORD='choose-a-strong-one'
docker compose up --build        # frontend :5173, API :5000, models :8000
```

```bash
# without Docker
cd backend    && cp .env.example .env && npm install && npx prisma migrate deploy && npm run dev   # :5000
cd ai-engine  && pip install -r requirements.txt && python training/train.py && uvicorn app:app --port 8000
cd frontend   && cp .env.example .env && npm install && npm run dev                               # :5173
```

Set `RISK_ENGINE_URL=http://localhost:8000` in `backend/.env`. On first start the API creates the system admin from
`SYSTEM_ADMIN_*` and seeds the lab reference ranges.

### Tests

```bash
cd backend   && TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/medpilot_test npm test
cd ai-engine && python -m pytest -q
cd frontend  && npm test
```

- The backend integration tests **truncate tables** and refuse to run unless the database name contains `test`. Create that
  database and run `npx prisma migrate deploy` against it first. Without `TEST_DATABASE_URL` only the unit tests run.
- Backend tests run with `--runInBand` (they share one database). The first Vitest run is slow (about a minute).
- After any change to `schema.prisma`: create a migration (`npx prisma migrate dev --name ...`) **and** run
  `npx prisma generate`, otherwise the running code fails with "Unknown argument".

---

## 3. Map of the code

```
backend/   Express 5 + Prisma 5 + Postgres          docs: backend/docs/api-routes.md (the API reference; keep it current)
  routes/ controllers/ services/ validators/         one set per feature
  utils/                                             pure logic: labFlagging, guidelines, medicationSafety, dosing,
                                                     drugMatching, renalFunction, riskReport, engineResponse, duplicateDetection
  data/                                              knowledge bases: referenceRanges, drugDatabase, renalRules, interactions, interventions
  prisma/schema.prisma, prisma/migrations/           13 models
  tests/
ai-engine/ FastAPI risk service (+ a stub /predict for the external diagnosis model)       docs: ai-engine/README.md
  risk_engine/   schema.py (features and limits), training.py, predict.py, transformers.py
  training/      fetch_data.py (datasets), train.py
  data/raw/      three small public CSVs + PROVENANCE.json (committed)
frontend/  React 19 + Vite + Tailwind 4 + Recharts
  src/features/<name>/   services + hooks per feature
  src/pages/doctor|receptionist|admin|auth/
docs/      README-ARCHITECTURE.md (frontend structure, older), this file
```

Feature → where to look:

| Feature | Backend | Frontend |
|---|---|---|
| Vitals, labs, visits | `clinicalData*`, `utils/labFlagging.js`, `data/referenceRanges.js` | `pages/doctor/patientProfile/components/*` (tab "Vitals & Labs") |
| Medication safety | `medicationSafety*`, `utils/{medicationSafety,dosing,drugMatching,renalFunction}.js`, `services/prescriptionPdfService.js` | `pages/doctor/medicationSafety/*` |
| Predictive analytics | `riskAssessment*`, `riskInputService.js`, `utils/{guidelines,riskReport,engineResponse}.js` | `pages/doctor/predictiveAnalytics/*`, `features/predictive/*` |
| Models | - | `ai-engine/risk_engine/*` |

### Conventions worth keeping

- **Safety logic lives on the server**, in pure functions with tests; the UI only displays and collects. The medication save gate
  re-runs the check on the server, so it cannot be bypassed from the browser.
- **Fail safe, say why.** Degraded modes (model service down, data missing) return partial results plus a reason, never a
  silent omission or a fake number. "No flag" must never be presented as "proven safe".
- **Validate at the boundary** with express-validator, bounded lengths, allow-lists; responses from other services are
  whitelisted field by field (`utils/engineResponse.js`).
- Errors: `AppError` subclasses in `utils/errors.js`; `ConflictError` can carry `details` that are merged into the JSON body.
- Every new endpoint needs: a route test for auth/role/ownership, validation tests, and an entry in `api-routes.md`.

---

## 4. Work still to do

Sizes are rough: S under a day, M 2-4 days, L about a week or more. Order matters: see section 5.

### 4.1 Security and data protection (Module 8) - L, highest priority

The report promises AES-256, audit logging, RBAC, key management; only JWT, bcrypt, roles and helmet exist.

1. **Audit log.** New `AuditLog` table (userId, action, entity, entityId, patientId, ip, userAgent, createdAt). Express middleware
   that records every read and write of patient data, plus failed logins and denied access (UC-01 A3). Start in
   `backend/middleware/`, attach per router. Admin-only viewer page (Lab Administrator user class). Do not log PHI values, only ids.
2. **Field-level AES-256-GCM encryption** for patient PII and free text: `Patient` (fullName, phoneNumber, cnic, allergies,
   chronicDiseases, currentMedications), `Visit.summary/plan`, lab `notes`, risk and prescription JSON if desired. Approach: a
   Prisma client extension encrypting on write and decrypting on read, key from env behind a `keyProvider` interface so AWS KMS
   can replace it. CNIC is searched and is unique, so add a deterministic HMAC column for lookups and uniqueness. Write a
   one-off migration script to encrypt existing rows, and test it on a copy. Duplicate detection
   (`utils/duplicateDetection.js`, `patientService.findDuplicateCandidates`) currently queries plaintext DOB and phone, so it
   needs blind-index columns or a redesign; do this with the encryption work, not after.
3. **Brute-force protection:** `express-rate-limit` on login and the AI-backed routes, account lockout after repeated failures,
   no user enumeration in login errors.
4. **Session hygiene:** JWT expiry is 7 days with no refresh or revocation. Add short-lived access tokens plus refresh, and
   logout invalidation.
5. **Roles:** add `RESEARCHER` (de-identified, read-only export), `STUDENT` (read-only demo data), `LAB_ADMIN` to the `Role` enum,
   route guards and `RoleGate` entries. Decide what "de-identified" means (strip name, CNIC, phone; bucket ages and dates).
6. **Transport and secrets:** TLS at the reverse proxy in Docker; refuse to start in production with placeholder secrets
   (`change-me`) or a short `JWT_SECRET`; run containers non-root (backend and ai-engine already do; the frontend nginx does not).
7. **Consistency:** `requireRoles` returns 401 for a wrong role; it should be 403. Check that the frontend does not treat 401 as
   "log out" before changing it.
8. Tests for each item, including that audit rows are written for denied requests and that ciphertext, not plaintext, is in the DB.

### 4.2 Alerts, notifications and follow-ups (Module 7, UC-14) - M/L

Not started; no code exists.

- **Models:** `Alert` (type, severity, patientId, source entity, message, createdAt, acknowledgedAt/By, resolvedAt) and
  `FollowUp` (patientId, task, dueDate, status, createdBy, sourceAlertId).
- **Triggers (call a small `alertService.raise(...)`, do not scatter inserts):**
  - critical lab value: `clinicalDataService.createLabReport`, where `summary.criticalCount > 0` is already computed;
  - severe drug conflict on save: `medicationSafetyService.reviewForSave` (critical flags with their overrides);
  - high predictive risk: `riskAssessmentService.assess` (`topCategory === "high"`);
  - overdue follow-up: a scheduled job (node-cron) that marks due items.
- **Delivery:** in-app first (notification bell with unread count, alerts page, acknowledge/resolve); start with polling every
  30 s, SSE if time allows. Email (nodemailer) is optional and needs SMTP config.
- **Alert fatigue** is named in the report's problem statement: de-duplicate (same patient + type within a window), cap per
  patient, make severity meaningful, and let doctors create a follow-up straight from an alert, a diagnosis or a risk result.
- **Who sees what:** alerts go to the assigned doctor; receptionists who enter labs may need a "result entered" acknowledgement.
  Decide and document.
- Acceptance: entering a critical potassium creates exactly one alert for the assigned doctor, visible in the bell, acknowledgeable,
  and audited.

### 4.3 Clinical decision support additions (Module 3) - M/L

Already present: AI differential diagnosis (external) and saved diagnosis reports.

1. **Guideline-based treatment (UC-06):** a curated `Guideline` data set (condition → first-line treatment, cautions, source
   citation) for the in-scope conditions: diabetes, hypertension, pneumonia and other respiratory, common infections,
   cardiovascular. Endpoint: given a selected diagnosis and the patient, return the guideline plan **and** run it through the
   existing medication safety check so a suggested drug the patient is allergic to is flagged. The rule table decides; an LLM may
   only explain. Cite sources; have a clinician review the content.
2. **Clinical calculators:** pure, unit-tested functions plus one page: BMI, eGFR (already in `utils/guidelines.js`),
   Cockcroft-Gault (in `utils/renalFunction.js`), CURB-65, CHA2DS2-VASc, a 10-year cardiovascular risk score.
3. **Lab interpretation with suggested follow-up tests:** a rule table keyed on abnormal-result patterns (for example low
   haemoglobin + low MCV → iron studies) on top of the flags already stored; show it in the patient profile and the diagnosis page.
4. **Explainability for diagnosis (report calls out SHAP/XAI):** the diagnosis model is an external LLM, so SHAP does not apply
   directly. Options: (a) reuse the rule-based explainable module from the earlier branches (see 6.2); (b) show the evidence
   for/against the LLM already returns, plus which inputs it was given. Decide with the supervisor what counts as "XAI" here.

### 4.4 Advanced tools (Module 6) - L

1. **X-ray overlay:** today the external MedGemma returns text. Add a Grad-CAM (or similar) heat-map in `ai-engine` using a
   chest X-ray classifier (for example `torchxrayvision`), overlay it in `frontend/.../xrayAnalysis/components/XrayViewer.jsx`.
   Heavy dependencies (PyTorch); check image size and CPU inference time; keep MedGemma for the written findings. Label output
   as research-grade; the report excludes CT/MRI and real deployment.
2. **Guided clinical interview (UC-12):** a step-by-step question flow that turns answers into structured symptoms and pre-fills
   the diagnosis form. Either rule-based question trees per complaint (predictable, testable) or LLM-driven through
   `AI_ENGINE_URL` (needs the external service up). Rule-based first is recommended.
3. **Literature search (UC-13):** backend proxy to PubMed E-utilities with a cache and a fixed timeout, a search page, and a
   "search this diagnosis" shortcut. No API key needed at low volume; respect NCBI rate limits.
4. **Smart documentation:** a consultation-note PDF built from the visit, diagnosis and prescription. Reuse the pattern in
   `services/prescriptionPdfService.js` (pdfkit, cell truncation, shape-checked stored JSON).
5. **Non-Latin text in PDFs:** standard PDF fonts print Urdu and other non-Latin names as `?`. Bundle a Unicode font (Noto) and
   shape right-to-left text before calling this done; relevant for Pakistani patients.

### 4.5 Predictive analytics follow-ups (Module 4) - S/M

- **Treatment outcome comparison** (named in the report, not built). Practical version: a "what if" panel that re-runs the model
  with modified inputs (BMI down, systolic BP controlled, glucose controlled) through `POST /predict/risk` and shows the change
  in score. It needs no new data and fits the existing engine. Label it as illustrative, not a prediction of treatment effect.
- **Height is not stored on patients.** Consider adding `Patient.heightCm` (patient forms, validators, migration) so BMI is
  available without typing it each time.
- **Cap or prune assessments per patient** (no limit today) and add a per-patient throttle.
- **Model improvements if time allows:** a hypertension and dyslipidaemia model would need a dataset (NHANES is the usual
  source; it is large and needs care). Calibration checks on local data would be the most valuable thing of all.
- **Authentication on the ai-engine** (shared-secret header) before it is exposed beyond localhost; pin exact dependency
  versions with hashes; add a SHA-256 check of model files.

### 4.6 Report digitalisation / OCR (Module 1, UC-01, UC-02) - L, excluded so far

Not started, by decision. The receptionist page `pages/receptionist/reportDigitalization/ReceptionistOcrPage.jsx` is a **fake**:
it waits 2.2 s and shows `buildDemoOcrResult()`; there is no backend route and no OCR engine. The data model is ready: write
results as a `LabReport` with `source: "OCR"` into the existing tables and they flow into flagging, trends, alerts and risk
scoring automatically. Needed: an OCR engine (Tesseract or a cloud OCR), a parser from extracted text to (test, value, unit,
reference range), a confirmation screen before saving (the report requires user confirmation and manual correction), and mapping
of test names to `testCode` (see `data/referenceRanges.js`). Until this is built, either hide the page or label it "demo".

### 4.7 Hardening, demo and report - M

- **End-to-end test** (Playwright): login → patient → vitals/labs → diagnosis → medication check → prescription PDF → risk
  assessment. Skip flaky timing; wait on elements.
- **Demo seed script** creating users for each role, patients with realistic labs and a full demo path, so a demo does not depend
  on hand-entered data. (During development this was done with throw-away scripts that were not kept.)
- **Raise backend coverage to 80%:** write tests for the older code: `authService`, `patientService`, admin user and stats
  routes, `patientRecordService` (diagnosis and X-ray saves), `xrayController`, `clinicalDecisionSupportService`.
- **Fix frontend lint** (see 6.4), then make the CI lint step blocking (it is currently `continue-on-error`).
- **Build and start the Docker images** once, fix what breaks, then confirm the CI workflow passes on a pull request.
- **Report updates for Mid-II:** the ER diagram must show the new tables (`Vitals`, `LabReport`, `LabResult`,
  `ReferenceRange`, `Visit`, `RiskAssessment`, and `PrescriptionRecord.safetyReview`); update the sequence diagrams for
  prescription safety and predictive assessment; describe the model cards and their limits honestly (section 6.1).
- **Dependency and secret review** before any demo on a shared network.

---

## 5. Suggested order and split

1. **Commit, push, open a PR.** Then build the Docker images and get CI green (half a day; it will surface things).
2. **Security (4.1)** first among features: encryption changes how data is stored, and everything built afterwards should be
   written against it. Do the audit log before the rest so later features get audited from the start.
3. **Alerts (4.2)**, then **decision-support additions (4.3)**, then **advanced tools (4.4)**; the last two are independent and
   can run in parallel.
4. **OCR (4.6)** if the supervisor still requires Module 1 for Mid-II; it is independent of everything above.
5. **Hardening and report (4.7)** during the last week, with coverage work spread earlier.

A split that matches the earlier plan: one person on security and audit (4.1, 4.7 coverage), one on ML and AI-backed features
(4.4 X-ray overlay and interview, 4.5, 4.6 OCR), one on clinical features (4.2, 4.3, literature search, PDFs).

---

## 6. Known issues and accepted limitations

### 6.1 The risk models (read before presenting them)

- Trained on three **small public datasets** (Pima diabetes n=768, statlog heart n=270, UCI kidney n=381 adults). Labels mean
  "has the condition now". A score is resemblance to patients with the condition, **not a forecast**; nothing was validated on
  local patients. Accuracy (nested cross-validation) is about 0.83, 0.79 and 0.99 AUC.
- Diabetes: trained on Pima women aged 21+, on 2-hour OGTT glucose; MedPilot has fasting or random glucose. The UI warns for men
  and people under 21. Heart: referral population, cannot see chest pain, ECG or stress tests, a low score does not exclude disease.
  Kidney: one Indian hospital; missing sodium/potassium/haemoglobin was itself a signal the model cannot use.
- Inputs were deliberately removed where the data taught something misleading (chest pain type, fasting sugar, the hypertension
  and diabetes flags). The reasons are in each model card (`GET /risk/cards`, `ai-engine/README.md`). Do not re-add them without
  re-checking the direction of their effect.
- Everything shown next to a score (guideline status, dates, "assumed typical" lists, caveats) exists on purpose. Keep it.

### 6.2 Earlier team work not merged into this branch

Remote branches `origin/feature/explainable-diagnosis` and `origin/fyp-new-module` contain a rule-based explainable-diagnosis
module (`Medpilotai/backend/modules/explainable/{engine,rules,agent}.js`, by Abdullah) in an older folder layout. It was not
integrated. The real diagnosis and X-ray AI code (Colab notebooks) is **not in any branch**; `ai-engine/README.md` documents the
contract the backend expects (`AI_ENGINE_URL`, `XRAY_AI_URL`). Get those notebooks or services into the repo or document where they live.

### 6.3 Accepted from the reviews (decided not to fix yet)

- Prescription PDF: the original prescriber keeps access after a patient is reassigned; non-Latin text prints as `?`.
- Medication override reasons only need 5 characters; this is a prompt, not a real control.
- 404 vs 403 on unassigned resources reveals which ids exist.
- Knowledge bases (`drugDatabase.js`, `renalRules.js`, `interventions.js`, guideline thresholds) are curated teaching sets,
  not licensed formularies. A drug or condition they do not cover raises no flag. Have a clinician review them before any claim of clinical use.
- Unknown drug names raise no flags: an empty result means "nothing known".
- The patient-records `GET` parses stored JSON without a guard; corrupt legacy rows would return 500.
- Receptionists can enter labs only through the API; there is no screen for it.
- Lab reference ranges are adult-only; patients under 18 get "Reference not available" on purpose.
- Docker Compose defaults the Postgres password to `postgres` (the port is not published).

### 6.4 Code cleanliness

- About 26 frontend ESLint errors predate this work (mostly `react-hooks/set-state-in-effect`, unused `motion` imports, components
  created during render in `pages/receptionist/dashboard` and `pages/doctor/medicationSafety`). CI lint is non-blocking for this reason.
- `features/medicationSafety/hooks/usePatientMedications` calls an endpoint that does not exist (the page does not use it); delete or implement.
- `pages/doctor/predictiveAnalytics/components/PaStepIndicator.jsx` is unused.
- `README.md` was rewritten; `docs/README-ARCHITECTURE.md` is older and does not describe the newer pages.

---

## 7. Decisions still open (need an owner)

1. Branch strategy: one PR for Phases 0-4 or split per feature? (It is large; splitting by phase is possible from the migration history.)
2. Is OCR (Module 1) required for Mid-II? It is the largest untouched module in the report.
3. What will count as "explainable AI" for the diagnosis model (4.3.4)?
4. Who reviews the clinical content (drug interactions, renal rules, guideline plans, interventions) before the demo?
5. Real AWS KMS, or an env-held master key behind the same interface, for the encryption work?
6. Can the Colab AI services stay online for the demo, and who owns restarting the tunnels (free ngrok URLs change on restart)?

## 8. Environment gotchas

- Free ngrok URLs for `AI_ENGINE_URL` and `XRAY_AI_URL` change on every restart; update `backend/.env` and restart the backend.
- The model service must be trained before it starts (`python training/train.py`); the Docker image does this at build time.
  `models/` is git-ignored on purpose.
- Datasets are fetched from OpenML by `ai-engine/training/fetch_data.py`; the CSVs are committed, so training works offline.
- On Windows, Postgres installed via scoop has no running service; start a throw-away instance on another port for tests rather than
  touching a real database.
- Windows Git Bash mangles backslashes and long heredocs in inline Python; put scripts in files.
