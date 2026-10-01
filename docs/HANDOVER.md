# MedPilot AI: handover

Written 2026-10-01 for whoever continues the project towards FYP Mid-II. It covers what exists, how to run it, and
everything that is still to do, in enough detail to start each item without asking the previous author. It replaces the
first handover (phases 0-4); the phase numbers below continue that numbering.

Reference document: *FYP Mid-I Report* (8 modules, use cases UC-01 to UC-18). OCR (Module 1) was deliberately left out
of the work so far; it is listed in section 4 so nothing is lost.

---

## 1. Where things stand

Everything below is committed on branch `feat/phase0-phase2-foundations-labs` (based on `main`). It has **not** been
pushed after the last commit, **never been built under Docker**, and **never run in CI**. First actions: push, open or
update the PR, build the images (section 2), get CI green.

### Done

| Phase | Area | Report module | What exists |
|---|---|---|---|
| 0-1 | Foundations | - | Dockerfiles and `docker-compose.yml`, GitHub Actions CI, `.env.example` files, README, test setups (Jest+Supertest, Vitest, pytest) |
| 2 | Patient data | 2 | Vitals, lab entry with automatic flagging (age/sex-specific ranges) and trends, visit summaries, abnormal-results banner, duplicate-patient detection |
| 3 | Medication safety | 5 | Server-side interaction/allergy/contraindication/duplicate checks, renal and hepatic dosing, daily-maximum checks, save gate needing a written reason for critical flags, prescription PDF |
| 4 | Predictive analytics | 4 | Three trained models (diabetes, heart, kidney) with explanations, guideline statuses, suggested next steps, assessment history, risk-ranked list |
| 6 | Security and data protection | 8 | Audit log and viewer; AES-256-GCM field encryption; login lockout; rate limits; sessions with rotating refresh tokens; new roles (`LAB_ADMIN`, `RESEARCHER`, `STUDENT`); de-identified export; startup checks; TLS proxy profile; non-root containers. Design: `backend/docs/security.md` |
| 7 | Alerts and follow-ups | 7 | Critical-lab, drug-conflict, high-risk and overdue-follow-up alerts to the assigned doctor; in-app bell and alerts page; follow-ups created from alerts or by hand; hourly overdue job |
| 8 | Clinical decision support | 3 | Six clinical calculators; 10 curated treatment guidelines whose regimens run through the prescription safety check; 29 lab-pattern rules suggesting follow-up tests; diagnosis explainability and data minimisation for the external AI |
| before this work | Diagnosis and X-ray | 3, 6 | AI differential diagnosis (external LLM) and X-ray analysis (external MedGemma), patient management, role dashboards |

Every phase had an independent code review, and phases 6 and 8 also a security or clinical-content review. Their valid
findings are fixed. What was accepted or left is in section 6.

### Verification status (what has and has not been proven)

| Check | Result when the work stopped |
|---|---|
| Backend tests | 663 pass (Jest; the integration suites use a real Postgres) |
| Python tests | 77 pass (they train models into a temporary folder; not re-run since phase 4) |
| Frontend tests | 135 pass (Vitest) |
| Frontend build | pass. Lint is clean on everything written in phases 6-8; about 26 older errors remain (6.4) |
| Server smoke test | the real server process refused to start without keys, refused placeholder secrets in production, and served a login. Done once, in phase 6 |
| **Docker images built** | **No.** The daemon was not running. `docker compose config` was valid in phase 1; the compose file changed a lot in phase 6 and has not been validated |
| **TLS proxy profile** | **No.** Never started |
| **CI run on GitHub** | **No** |
| UI walked through in a browser | phases 2-4 only. **Nothing from phases 6-8 has been opened in a browser** (login refresh, audit page, alerts, calculators, guidelines, lab panel) |
| Backend coverage | new code is well covered; whole-backend figure not re-measured since phase 4 (was about 65%, target 80%) |

---

## 2. Run it

Prerequisites: Node 22+, PostgreSQL 14+, Python 3.11+ (3.12 in Docker).

**New since the first handover: the server will not start without encryption keys.** Generate them once and keep them:

```bash
node -e "console.log('v1:'+require('crypto').randomBytes(32).toString('base64'))"   # DATA_ENCRYPTION_KEYS
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"         # BLIND_INDEX_KEY (never rotate)
```

**Losing these keys makes the encrypted patient data unreadable.** Back them up apart from the database.

```bash
# everything in containers (first build is slow: the ai-engine image trains the models)
cp .env.example .env             # fill in every value; the file says how to generate each one
docker compose up --build        # frontend :5173 (proxies /api), API :5000, models :8000
# with HTTPS: sh deploy/make-dev-cert.sh && docker compose --profile tls up --build   (set TRUST_PROXY=2, CLIENT_URL=https://localhost)
```

```bash
# without Docker
cd backend    && cp .env.example .env && npm install && npx prisma migrate deploy && npm run dev   # :5000
cd ai-engine  && pip install -r requirements.txt && python training/train.py && uvicorn app:app --port 8000
cd frontend   && cp .env.example .env && npm install && npm run dev                               # :5173
```

Set `RISK_ENGINE_URL=http://localhost:8000` in `backend/.env`. On first start the API creates the system admin from
`SYSTEM_ADMIN_*`, seeds the lab reference ranges, purges expired sessions and checks overdue follow-ups.
Existing data from before encryption existed: `node backend/scripts/encryptExistingData.js --dry-run`, then without the flag
(back up first; details in `backend/docs/security.md`).

### Tests

```bash
cd backend   && TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/medpilot_test npm test
cd ai-engine && python -m pytest -q
cd frontend  && npm test
```

- The backend integration tests **truncate tables** and refuse to run unless the database name contains `test`. Create that
  database and run `npx prisma migrate deploy` against it first. Without `TEST_DATABASE_URL` only the unit tests run, which skips
  the encryption, audit, session, role, alert and decision-support behaviour.
- On Windows, a scoop Postgres has no running service. A throwaway instance on another port works:
  `initdb -D <dir> -U postgres --auth=trust`, then `pg_ctl -D <dir> -o "-p 5544" start`, then `createdb`. Stop it with `pg_ctl stop`.
- Backend tests run with `--runInBand` (they share one database). The first Vitest run is slow.
- After any change to `schema.prisma`: create a migration **and** run `npx prisma generate`. `prisma migrate dev` refuses to run
  non-interactively and is wary of the drops in this schema's history, so migrations here were generated with
  `prisma migrate diff --from-url "$DATABASE_URL" --to-schema-datamodel prisma/schema.prisma --script` into a new
  `prisma/migrations/<timestamp>_<name>/migration.sql`. **`Alert_one_open_per_key` (a partial unique index) exists only in
  `20261003140000_alerts_and_follow_ups/migration.sql`** because Prisma cannot express it: keep it when squashing or regenerating.
- Backend integration tests that touch encrypted columns cannot filter or sort on them (`where: { fullName: ... }` throws by design).
  Fetch the rows and filter in the test.

---

## 3. Map of the code

```
backend/   Express 5 + Prisma 5 + Postgres          docs: backend/docs/api-routes.md (API reference), backend/docs/security.md (security design). Keep both current.
  routes/ controllers/ services/ validators/         one set per feature
  middleware/                                        authMiddleware (sessions, roles), auditMiddleware, rateLimiters, validation, errors
  utils/                                             pure logic: labFlagging, guidelines, medicationSafety, dosing, drugMatching, renalFunction,
                                                     riskReport, engineResponse, duplicateDetection, calculators, treatmentPlan, labInterpretation,
                                                     diagnosisExplainability, deidentify, auditEntry, startupChecks, authConfig
  utils/encryption/                                  keyProvider, fieldCrypto, encryptedFields (what is encrypted), prismaEncryption (the client extension)
  data/                                              knowledge bases: referenceRanges, drugDatabase, renalRules, interactions, interventions,
                                                     treatmentGuidelines, labPatterns
  scripts/encryptExistingData.js                     migration and key rotation for encrypted columns
  prisma/schema.prisma, prisma/migrations/           18 models
  tests/                                             unit tests + *.integration.test.js (need TEST_DATABASE_URL); helpers/session.js signs test users in
ai-engine/ FastAPI risk service (+ a stub /predict for the external diagnosis model)       docs: ai-engine/README.md
frontend/  React 19 + Vite + Tailwind 4 + Recharts
  src/features/<name>/   services + hooks + components per feature (auth, alerts, auditLog, decisionSupport, demo, research, ...)
  src/pages/doctor|receptionist|admin|auth|research|demo/
  src/services/httpClient.js                         one fetch wrapper: bearer token, silent refresh on 401, single shared refresh
deploy/    TLS proxy config and a dev-certificate script (profile "tls" in docker-compose.yml)
docs/      README-ARCHITECTURE.md (frontend structure, older), this file
```

Feature to where to look:

| Feature | Backend | Frontend |
|---|---|---|
| Sign-in, sessions, lockout | `authService`, `sessionService`, `authMiddleware`, `utils/authConfig.js` | `features/auth/*`, `services/httpClient.js` |
| Audit log | `middleware/auditMiddleware.js`, `utils/auditEntry.js`, `auditLog*` | `pages/admin/audit`, `features/auditLog` |
| Encryption | `utils/encryption/*`, `utils/prisma.js` | none (transparent) |
| Roles: lab admin, researcher, student | `researchExportService`, `utils/deidentify.js`, `demoController`, `routes/*` | `pages/research`, `pages/demo`, create-user cards |
| Vitals, labs, visits | `clinicalData*`, `utils/labFlagging.js` | `pages/doctor/patientProfile/*` |
| Medication safety | `medicationSafety*`, `utils/{medicationSafety,dosing,drugMatching,renalFunction}.js`, `prescriptionPdfService.js` | `pages/doctor/medicationSafety/*` |
| Predictive analytics | `riskAssessment*`, `riskInputService.js`, `utils/{guidelines,riskReport,engineResponse}.js` | `pages/doctor/predictiveAnalytics/*` |
| Alerts and follow-ups | `alertService.js`, `followUpService.js`, `alertRoutes.js` | `features/alerts/*`, `pages/doctor/alerts` |
| Calculators, guidelines, lab patterns | `decisionSupport*`, `utils/{calculators,treatmentPlan,labInterpretation}.js`, `data/{treatmentGuidelines,labPatterns}.js` | `features/decisionSupport/*`, `pages/doctor/decisionSupport/*` |
| Diagnosis explainability | `clinicalDecisionSupportService.js`, `utils/diagnosisExplainability.js` | `ExplainabilityPanel` in the diagnosis results |

### Conventions worth keeping

- **Safety logic lives on the server**, in pure functions with tests; the UI only displays and collects. The medication save gate
  re-runs the check on the server, so it cannot be bypassed from the browser.
- **Fail safe, say why.** Degraded modes return partial results plus a reason, never a silent omission or a fake number. "No flag" must
  never be presented as "proven safe". A guideline is **withheld, not adapted**, when the patient is outside who it was written for.
- **Validate at the boundary** with express-validator, bounded lengths, allow-lists; responses from other services are whitelisted field by field.
- **Patient text is encrypted columns:** add a column to `utils/encryption/encryptedFields.js` and run the migration script; never query it in SQL.
- **PHI never goes where it is not needed:** audit rows hold ids and route patterns only; alert keys are hashed; the external AI gets age, sex,
  weight, allergies, conditions and what the doctor typed, never a name or identifier.
- Errors: `AppError` subclasses in `utils/errors.js` (wrong role is **403**, not signed in is 401).
- Every new endpoint needs: a route test for auth/role/ownership, validation tests, an entry in `api-routes.md`.
- Clinical content (guidelines, lab rules, drug data) cites its source in the data and carries `reviewStatus`; keep that when editing.

---

## 4. Work still to do

Sizes are rough: S under a day, M 2-4 days, L about a week or more. Order matters: see section 5.

### 4.1 Advanced tools (Module 6, phase 9) - L

1. **Literature search (UC-13), S/M.** Backend proxy to PubMed E-utilities with a fixed timeout and a small cache, a search page, and a "search this
   diagnosis" button next to each differential. No key is needed at low volume; respect NCBI's 3 requests a second. Send only the doctor's search
   text, never patient data. Put it behind the same per-user rate limit as the AI routes.
2. **Guided clinical interview (UC-12), M.** A step-by-step question flow that turns answers into structured symptoms and fills the diagnosis form.
   Rule-based question trees per complaint are recommended first (predictable, testable). The diagnosis form's `symptoms`, `vitals` and
   `additionalNotes` fields are what to fill.
3. **Consultation-note PDF, M.** Built from the visit, diagnosis and prescription. Reuse `services/prescriptionPdfService.js` (pdfkit, cell truncation,
   shape-checked stored JSON). Stored diagnosis and prescription JSON is decrypted by the Prisma extension, so read it normally.
4. **Non-Latin text in PDFs, S.** Standard PDF fonts print Urdu and other non-Latin names as `?`. Bundle a Unicode font (Noto) and shape
   right-to-left text before calling the PDFs done; relevant for Pakistani patients. Applies to the prescription PDF already.
5. **X-ray overlay, L, optional.** Today the external MedGemma returns text. Add a Grad-CAM heat-map in `ai-engine` using a chest X-ray classifier
   (for example `torchxrayvision`) and overlay it in `frontend/.../xrayAnalysis/components/XrayViewer.jsx`. Heavy dependencies (PyTorch): check image
   size and CPU time first; keep MedGemma for the written findings; label the output research-grade.

### 4.2 Predictive analytics follow-ups (Module 4, phase 10) - S/M

- **Treatment outcome comparison** (in the report, not built). A "what if" panel that re-runs the model with modified inputs (BMI down, BP controlled)
  through `POST /predict/risk` and shows the change in score. Label it illustrative, not a prediction of treatment effect.
- **Height is not stored on patients.** Consider `Patient.heightCm` (forms, validators, migration, and the calculators' prefill) so BMI needs no typing.
- **Cap or prune assessments per patient** and add a per-patient throttle.
- **Model improvements if time allows:** a hypertension and dyslipidaemia model needs a dataset (NHANES). Calibration on local data is the most valuable thing.
- **Authentication on the ai-engine** (shared-secret header) before it is exposed beyond localhost; pin dependency versions with hashes; hash-check model files.
- **Follow-up buttons on risk and diagnosis results.** The follow-up API already accepts `sourceType` `risk` and `diagnosis`; the UI only offers "create from alert"
  and a standalone form (`features/alerts/components/FollowUpForm.jsx` is reusable).

### 4.3 Report digitalisation / OCR (Module 1, UC-01, UC-02, phase 11) - L, excluded so far

Not started, by decision. `pages/receptionist/reportDigitalization/ReceptionistOcrPage.jsx` is a **fake**: it waits 2.2 s and shows
`buildDemoOcrResult()`; there is no backend route and no OCR engine. The data model is ready: write results as a `LabReport` with `source: "OCR"` and they
flow into flagging, trends, alerts, lab interpretation and risk scoring automatically. Needed: an OCR engine (Tesseract or a cloud OCR), a parser from
extracted text to (test, value, unit, reference range), a confirmation screen before saving, and mapping of test names to `testCode`
(`data/referenceRanges.js`). Until it is built, hide the page or label it "demo". Receptionists can also enter labs only through the API today
(there is no screen); the OCR confirmation screen could be that screen.

### 4.4 Hardening, demo and report (phase 12) - M

- **Build and start the Docker images once** (also the `tls` profile), fix what breaks, confirm CI passes on a pull request. The compose file now requires
  `POSTGRES_PASSWORD`, `JWT_SECRET`, `DATA_ENCRYPTION_KEYS`, `BLIND_INDEX_KEY` and `SYSTEM_ADMIN_PASSWORD`; the frontend image is `nginx-unprivileged`
  on port 8080 and proxies `/api`. CI's backend job sets `JWT_SECRET` only, which is enough because Jest runs with `NODE_ENV=test` and a built-in test key.
- **Demo seed script** creating a user per role (including `LAB_ADMIN`, `RESEARCHER`, `STUDENT`), patients with realistic labs and a full demo path, and at least
  one fictional patient with `isDemo = true` for the student role. The researcher export refuses to run below 10 patients (`RESEARCH_MIN_COHORT`), so the
  seed needs at least that many. (During development this was done with throw-away scripts that were not kept.)
- **Walk the new UI in a browser:** token refresh after 15 minutes, logout, the audit page, create-user cards for the new roles, alerts bell and page,
  follow-ups, calculators (with and without a patient), guideline plans for a child, a pregnant woman and a penicillin-allergic patient, lab panel.
- **End-to-end test** (Playwright): login, patient, vitals/labs, alert appears, diagnosis, treatment plan, medication check, prescription PDF, risk assessment.
- **Raise backend coverage to 80%:** older code has few tests: `authService` create/update paths, `patientService`, admin user and stats routes,
  `patientRecordService` (diagnosis and X-ray saves), `xrayController`, `clinicalDecisionSupportService` outside the diagnosis route.
- **Fix frontend lint** (6.4), then make the CI lint step blocking (it is `continue-on-error`).
- **Report updates for Mid-II:** the ER diagram must show the new tables (`Vitals`, `LabReport`, `LabResult`, `ReferenceRange`, `Visit`, `RiskAssessment`,
  `AuditLog`, `Session`, `LoginFailure`, `Alert`, `FollowUp`, plus `PrescriptionRecord.safetyReview` and the `Patient` hash and `isDemo` columns); update the
  sequence diagrams for sign-in with refresh, prescription safety, alerts, predictive assessment and treatment plans; describe the model cards and their
  limits (6.1) and the security design honestly (what is and is not protected).
- **Dependency and secret review** before any demo on a shared network (`npm audit` reports advisories that were not triaged).

### 4.5 Left over from phases 6-8 (small, pick up when convenient)

- **Alert delivery:** in-app polling only. No email, push or server-sent events. A receptionist who enters a critical result gets `alerts.awaitingDoctor` or
  `alerts.failed` in the API response (`createLabReport`) but there is no screen for it; consider a banner in the lab entry UI. There is no periodic job that
  re-checks critical results that never got an alert (only the response reports a failure).
- **Audit log:** nothing deletes old rows (decide a retention period and add a job). It lives in the same database as the data, so an administrator of that
  database can edit it: ship it to write-once storage if that matters.
- **Roles:** the admin create-user page creates the three new roles, but the admin edit and delete pages still list doctors and receptionists only.
  `/api/admin/patients` (a read-only patient list for the system admin) returns name, CNIC and phone: decide if the admin should see that.
- **Treatment guidelines:** content for 10 conditions only; the matcher is deliberately strict. Adding a condition means a data entry plus its aliases,
  excludes and `appliesTo`, and the "all regimens are clear for a clean adult" test will tell you if the drug database disagrees with the guideline.
- **Calculators:** the cardiovascular risk equations are not validated for Pakistani patients (the result says so). A South Asian-specific score
  (QRISK or a WHO regional chart) would be better and needs sourced coefficients.
- **Accessibility:** the calculator result live region mounts with its content, the explainability summary has no disclosure marker, and the new
  navigation icons lack `aria-hidden`.
- **Time zones:** follow-up due dates and "overdue" use UTC days. In Pakistan (UTC+5) a task becomes overdue at 05:00 local the next day.

---

## 5. Suggested order and split

1. **Push, open or update the PR, build the Docker images, get CI green.** It will surface things; half a day.
2. **Phase 9 advanced tools** (4.1): literature search and the PDF work first, the interview next, X-ray overlay last and only if time allows.
3. **Phase 10** (4.2) is small and independent; the follow-up buttons can be done with phase 9.
4. **OCR (4.3)** only if the supervisor still requires Module 1 for Mid-II; it is independent of everything above.
5. **Phase 12** (4.4) during the last week, with the demo seed script and browser walk-through started early because they find bugs.

A split that matches the earlier plan: one person on hardening, coverage and the report (4.4, 4.5); one on ML and AI-backed features (X-ray overlay, interview,
4.2, OCR); one on clinical features (literature search, PDFs, getting clinical content reviewed).

---

## 6. Known issues and accepted limitations

### 6.1 The risk models (read before presenting them)

- Trained on three **small public datasets** (Pima diabetes n=768, statlog heart n=270, UCI kidney n=381 adults). Labels mean "has the condition
  now". A score is resemblance to patients with the condition, **not a forecast**; nothing was validated on local patients. Accuracy (nested
  cross-validation) is about 0.83, 0.79 and 0.99 AUC.
- Diabetes: trained on Pima women aged 21+, on 2-hour OGTT glucose; MedPilot has fasting or random glucose. Heart: referral population, cannot see chest
  pain, ECG or stress tests, a low score does not exclude disease. Kidney: one Indian hospital; missing sodium/potassium/haemoglobin was itself a signal.
- Inputs were deliberately removed where the data taught something misleading (chest pain type, fasting sugar, the hypertension and diabetes flags). The
  reasons are in each model card (`GET /risk/cards`, `ai-engine/README.md`). Do not re-add them without re-checking the direction of their effect.
- Everything shown next to a score (guideline status, dates, "assumed typical" lists, caveats) exists on purpose. Keep it.

### 6.2 Earlier team work not merged into this branch

Remote branches `origin/feature/explainable-diagnosis` and `origin/fyp-new-module` contain a rule-based explainable-diagnosis module
(`Medpilotai/backend/modules/explainable/{engine,rules,agent}.js`, by Abdullah) in an older folder layout. It was not integrated. The real diagnosis and
X-ray AI code (Colab notebooks) is **not in any branch**; `ai-engine/README.md` documents the contract the backend expects (`AI_ENGINE_URL`,
`XRAY_AI_URL`). Get those notebooks or services into the repo or document where they live.

### 6.3 Clinical content: unreviewed

- `data/treatmentGuidelines.js`, `data/labPatterns.js`, `utils/calculators.js`, `data/drugDatabase.js`, `data/renalRules.js`, `data/interventions.js` and the
  guideline thresholds are curated teaching sets. **No clinician has reviewed them.** The API and UI say so (`reviewStatus`) wherever guideline plans or lab
  suggestions appear. An independent reviewer found and the team fixed a number of errors in phase 8 (children and pregnant women shown adult regimens,
  prediabetes labelled diabetes, a one-dose azithromycin course, mismatching diagnoses): expect more until a clinician goes through them.
- A drug or condition the knowledge bases do not cover raises no flag. An empty result means "nothing known", never "safe".
- The cardiovascular risk equations (US-derived Pooled Cohort Equations) are not validated in Pakistani patients and tend to under-estimate risk in
  South Asians; the result states this.
- Doses in the guidelines are typical adult doses for normal kidney and liver function.
- Lab reference ranges are adult-only; patients under 18 get "Reference not available" on purpose, and every treatment guideline refuses patients under 18.

### 6.4 Security: accepted or open

- `Patient.dateOfBirth`, blood group, gender, numeric vitals and lab values, and staff accounts are **not** field-encrypted (they are queried or compared in SQL).
- Ciphertext is bound to its column but not to its row, so someone with write access to the database could swap a value between two patients.
- Access and refresh tokens are stored in the browser's `localStorage`; the frontend sets a CSP to make script injection hard, and httpOnly cookies would be the next step.
- Rate-limit counters are in memory (reset on restart, per process). Lockout is per (account, address), so people behind one shared NAT address share a counter.
- No multi-factor authentication, no forced first-login password change, passwords only checked for length (8 to 200 characters).
- The audit write is best effort: a failure is logged and never blocks the request.
- Medication override reasons need only 5 characters; this is a prompt, not a real control.
- 404 vs 403 on unassigned patients reveals which ids exist (alerts and follow-ups use 404 for foreign ids, which does not).
- Prescription PDF: the original prescriber keeps access after a patient is reassigned; non-Latin text prints as `?`.
- The patient-records `GET` parses stored JSON without a guard; corrupt legacy rows would return 500.
- A reassigned patient's follow-ups and open alerts move to the new doctor; **acknowledged** alerts keep their acknowledgement.
- Docker Compose database traffic inside the network is unencrypted; the Postgres port is not published.

### 6.5 Code cleanliness

- About 26 frontend ESLint errors predate this work (mostly `react-hooks/set-state-in-effect`, unused `motion` imports, components created during render in
  `pages/receptionist/dashboard` and `pages/doctor/medicationSafety`, `AuthContext` exporting a hook next to a component). CI lint is non-blocking for this reason.
- `features/medicationSafety/hooks/usePatientMedications` calls an endpoint that does not exist (the page does not use it); delete or implement.
- `pages/doctor/predictiveAnalytics/components/PaStepIndicator.jsx` is unused.
- `docs/README-ARCHITECTURE.md` is older and does not describe the newer pages.
- Several Phase 6 migrations add and later drop things (`failedLoginCount` on `User` became the `LoginFailure` table). They are correct in order but could be squashed before release.

---

## 7. Decisions still open (need an owner)

1. **Branch strategy.** Phases 6-8 went in as one commit on top of the earlier work. Is one pull request acceptable, or should the history be split by phase? (The migration names group naturally.)
2. Is OCR (Module 1) required for Mid-II? It is the largest untouched module in the report.
3. **What counts as "explainable AI" for the diagnosis model.** Phase 8 chose: show exactly what the external model was given and not given, plus the model's own evidence for and against. SHAP does not apply to an LLM. Confirm with the supervisor.
4. **Who reviews the clinical content** (drug interactions, renal rules, guideline plans, lab patterns, calculators) before the demo? This is more content than before and the most important open item for any claim of clinical use.
5. **Encryption keys.** Phase 6 used keys from environment variables behind a `keyProvider` interface; AWS KMS would be a new provider, not a rewrite. Is that acceptable for the demo, and where will the keys be backed up?
6. Can the Colab AI services stay online for the demo, and who owns restarting the tunnels (free ngrok URLs change on restart)?
7. **Alerts for patients with no assigned doctor** wait with no recipient until someone is assigned. Should an administrator or receptionist see them meanwhile?
8. **Retention** for the audit log and for expired sessions (sessions are purged daily; the audit log is kept forever).
9. **Research export threshold** (`RESEARCH_MIN_COHORT`, default 10) and what the researcher role should be allowed to see beyond the current de-identified dataset.

## 8. Environment gotchas

- The backend refuses to start without `DATA_ENCRYPTION_KEYS` and `BLIND_INDEX_KEY`; in production it also refuses placeholder or short secrets and the default `postgres:postgres` database credentials.
- Behind a proxy set `TRUST_PROXY` to the number of hops (1 for the frontend nginx, 2 with the TLS proxy), otherwise every client shares the proxy's address in the rate limiter and the audit log.
- Free ngrok URLs for `AI_ENGINE_URL` and `XRAY_AI_URL` change on every restart; update `backend/.env` and restart the backend.
- The model service must be trained before it starts (`python training/train.py`); the Docker image does this at build time. `models/` is git-ignored on purpose.
- Datasets are fetched from OpenML by `ai-engine/training/fetch_data.py`; the CSVs are committed, so training works offline.
- Old `.env` files from before phase 6 lack the new variables: copy the new keys from `backend/.env.example`.
- Existing access tokens from before phase 6 are refused (they have no session id): everyone signs in again after the upgrade.
- On Windows, Git Bash mangles backslashes and long heredocs in inline Python; put scripts in files. Line endings: the repo is checked out with CRLF in the working tree, so editing tools that match multi-line text should normalise first.
