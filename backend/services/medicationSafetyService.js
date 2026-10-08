const prisma = require("../utils/prisma");
const { ForbiddenError, NotFoundError, ConflictError } = require("../utils/errors");
const { ageInYears } = require("../utils/labFlagging");
const { resolveRenalFunction } = require("../utils/renalFunction");
const { runSafetyCheck, uncheckedItems } = require("../utils/medicationSafety");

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
      heightCm: true,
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

// The patient and their kidney function, loaded once so several prescriptions can be checked against them.
async function loadCheckContext(doctorUserId, patientId, gfr) {
  const patient = await loadPatientForDoctor(doctorUserId, patientId);
  const renal = resolveRenalFunction({
    manualCrcl: gfr == null || gfr === "" ? null : Number(gfr),
    latestCreatinine: await latestCreatinine(patient.id),
    patient: { ageYears: ageInYears(patient.dateOfBirth), weightKg: patient.weight, gender: patient.gender },
  });
  return { patient, renal };
}

const runCheck = ({ patient, renal }, { prescription, hepaticStatus, isPregnant }) =>
  runSafetyCheck({
    prescription,
    existingMeds: parseCurrentMedications(patient.currentMedications),
    patient,
    renal,
    hepaticStatus,
    isPregnant: isPregnant === true,
  });

async function checkPrescription(doctorUserId, payload) {
  const context = await loadCheckContext(doctorUserId, payload.patientId, payload.gfr);
  return { patient: context.patient, result: runCheck(context, payload) };
}

/** Several candidate prescriptions for one patient, with the patient and kidney function read once. */
async function checkPrescriptions(doctorUserId, patientId, prescriptions, { isPregnant, hepaticStatus } = {}) {
  const context = await loadCheckContext(doctorUserId, patientId);
  return {
    patient: context.patient,
    results: prescriptions.map((prescription) => runCheck(context, { prescription, isPregnant, hepaticStatus })),
  };
}

const isAcknowledged = (overrides, id) => {
  const reason = overrides?.[id];
  return typeof reason === "string" && reason.trim().length >= MIN_OVERRIDE_REASON;
};

// Re-runs the check on the final drug list and refuses critical flags that were not
// acknowledged with a reason, so the rule cannot be bypassed by skipping the UI.
async function reviewForSave(doctorUserId, { patientId, drugs, overrides, gfr, hepaticStatus, isPregnant, uncheckedAcknowledged }) {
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

  // Drugs the rules could not fully check need the prescriber's explicit acknowledgement, so "no flag" is never mistaken for "checked".
  // Only a real `true` counts; the acknowledgement is stored with who gave it and what it covered.
  const unchecked = uncheckedItems(result.summary);
  if (unchecked && uncheckedAcknowledged !== true) {
    throw new ConflictError("Some drugs could not be fully checked: acknowledge that you have checked them in another reference before saving", {
      code: "UNACKNOWLEDGED_UNCHECKED",
      unchecked,
    });
  }

  const checkedAt = new Date().toISOString();
  return {
    checkedAt,
    summary: result.summary,
    ...(unchecked ? { uncheckedAcknowledgement: { acknowledged: true, at: checkedAt, byDoctorId: doctorUserId, items: unchecked } } : {}),
    renal: { crcl: result.renal.crcl, source: result.renal.source },
    flags: result.flags.map(({ id, severity, message }) => ({
      id,
      severity,
      message,
      ...(isAcknowledged(overrides, id) ? { overrideReason: String(overrides[id]).trim() } : {}),
    })),
  };
}

module.exports = { checkPrescription, checkPrescriptions, reviewForSave, parseCurrentMedications, loadPatientForDoctor, loadCheckContext };
