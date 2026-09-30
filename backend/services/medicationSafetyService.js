const prisma = require("../utils/prisma");
const { ForbiddenError, NotFoundError, ConflictError } = require("../utils/errors");
const { ageInYears } = require("../utils/labFlagging");
const { resolveRenalFunction } = require("../utils/renalFunction");
const { runSafetyCheck } = require("../utils/medicationSafety");

const MIN_OVERRIDE_REASON = 5;

async function loadPatientForDoctor(doctorUserId, patientId) {
  const patient = await prisma.patient.findUnique({
    where: { id: Number(patientId) },
    select: {
      id: true,
      fullName: true,
      dateOfBirth: true,
      gender: true,
      weight: true,
      allergies: true,
      chronicDiseases: true,
      currentMedications: true,
      assignedDoctorId: true,
    },
  });
  if (!patient) throw new NotFoundError("Patient not found");
  if (patient.assignedDoctorId !== doctorUserId) {
    throw new ForbiddenError("You can only check prescriptions for your assigned patients");
  }
  return patient;
}

// The patient's saved medication list is the source of truth for "existing meds";
// the client cannot supply or hide them.
function parseCurrentMedications(text) {
  return String(text || "")
    .split(/[,;\n]/)
    .map((name) => name.trim())
    .filter(Boolean)
    .map((drugName) => ({ drugName, dose: "", frequency: "" }));
}

async function latestCreatinine(patientId) {
  const row = await prisma.labResult.findFirst({
    where: { testCode: "CREAT", labReport: { patientId } },
    orderBy: { labReport: { reportDate: "desc" } },
    include: { labReport: { select: { reportDate: true } } },
  });
  return row ? { value: row.value, date: row.labReport.reportDate } : null;
}

async function checkPrescription(doctorUserId, payload) {
  const patient = await loadPatientForDoctor(doctorUserId, payload.patientId);

  const renal = resolveRenalFunction({
    manualCrcl: payload.gfr == null || payload.gfr === "" ? null : Number(payload.gfr),
    latestCreatinine: await latestCreatinine(patient.id),
    patient: { ageYears: ageInYears(patient.dateOfBirth), weightKg: patient.weight, gender: patient.gender },
  });

  const result = runSafetyCheck({
    prescription: payload.prescription,
    existingMeds: parseCurrentMedications(patient.currentMedications),
    patient,
    renal,
    hepaticStatus: payload.hepaticStatus,
    isPregnant: payload.isPregnant === true,
  });
  return { patient, result };
}

const isAcknowledged = (overrides, id) => {
  const reason = overrides?.[id];
  return typeof reason === "string" && reason.trim().length >= MIN_OVERRIDE_REASON;
};

// Re-runs the check on the final drug list and refuses critical flags that were not
// acknowledged with a reason, so the rule cannot be bypassed by skipping the UI.
async function reviewForSave(doctorUserId, { patientId, drugs, overrides, gfr, hepaticStatus, isPregnant }) {
  const { result } = await checkPrescription(doctorUserId, {
    patientId,
    prescription: drugs,
    gfr,
    hepaticStatus,
    isPregnant,
  });

  const unacknowledged = result.flags.filter((f) => f.severity === "critical" && !isAcknowledged(overrides, f.id));
  if (unacknowledged.length > 0) {
    throw new ConflictError("Critical safety flags must be acknowledged with a reason before saving", {
      code: "UNACKNOWLEDGED_CRITICAL",
      flags: unacknowledged.map(({ id, severity, message }) => ({ id, severity, message })),
    });
  }

  return {
    checkedAt: new Date().toISOString(),
    summary: result.summary,
    renal: { crcl: result.renal.crcl, source: result.renal.source },
    flags: result.flags.map(({ id, severity, message }) => ({
      id,
      severity,
      message,
      ...(isAcknowledged(overrides, id) ? { overrideReason: String(overrides[id]).trim() } : {}),
    })),
  };
}

module.exports = { checkPrescription, reviewForSave, parseCurrentMedications, loadPatientForDoctor };
