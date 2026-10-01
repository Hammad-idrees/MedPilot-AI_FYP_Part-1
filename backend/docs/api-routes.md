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

### Lab Reports (Report Digitalization & OCR)

Requires the local OCR service (`ocr-service/`, see its README) at `OCR_SERVICE_URL` (default `http://localhost:8002`).
Report response shape: `{ id, patientId, status, confidence, metadata: { reportType, labName, labDate, referringPhysician }, rows: [{ id, testCode, testName, value, numericValue, unit, referenceRange, refLow, refHigh, status, confidence }] }`
where `status` per row is `normal | low | high | unknown`.

#### `POST /api/lab-reports/extract`

- **Auth**: `Bearer <JWT>`, **Role**: `RECEPTIONIST`
- **Body (multipart)**: `file` (JPG/PNG/WEBP/PDF, max 15 MB), `patientId` (integer)
- Runs OCR and stores the file plus a draft report with status `PENDING_REVIEW`.
- **Success**: `201` `{ report }`
- **Errors**: `400` bad file / unknown patient / unreadable image, `502` OCR service unreachable, `504` OCR timeout

#### `PUT /api/lab-reports/:id`

- **Auth**: `Bearer <JWT>`, **Role**: `RECEPTIONIST`
- **Body (JSON)**: `rows` (array of `{ testName, value, unit?, referenceRange? }`, required), `patientId` (optional, re-links the report), `metadata` (optional)
- Replaces the results with the reviewed rows, re-computes flags, marks the report `VERIFIED`.
- **Success**: `200` `{ message, report }`

#### `DELETE /api/lab-reports/:id`

- **Auth**: `Bearer <JWT>`, **Role**: `RECEPTIONIST`. Deletes the report, its results and the stored file.

#### `GET /api/lab-reports/patient/:patientId`

- **Auth**: `Bearer <JWT>`, **Role**: `RECEPTIONIST` or `DOCTOR` (doctor: assigned patients only, and only `VERIFIED` reports)
- **Query (optional)**: `status` = `PENDING_REVIEW | VERIFIED` (receptionist only)
- **Success**: `200` `{ reports: [...] }`

#### `GET /api/lab-reports/:id/file`

- **Auth**: `Bearer <JWT>`, **Role**: `RECEPTIONIST` or `DOCTOR` (same access rules). Streams the original uploaded file.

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

