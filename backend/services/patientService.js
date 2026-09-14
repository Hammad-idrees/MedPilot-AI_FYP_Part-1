const prisma = require("../utils/prisma");
const logger = require("../utils/logger");
const { ConflictError, ValidationError } = require("../utils/errors");

async function createPatient(receptionistUserId, payload) {
  const existing = await prisma.patient.findUnique({
    where: { cnic: payload.cnic },
  });

  if (existing) {
    throw new ConflictError("A patient with this CNIC already exists");
  }

  const patient = await prisma.patient.create({
    data: {
      fullName: payload.fullName,
      dateOfBirth: new Date(payload.dateOfBirth),
      gender: payload.gender,
      phoneNumber: payload.phoneNumber,
      cnic: payload.cnic,
      bloodGroup: payload.bloodGroup,
      weight:
        payload.weight != null && payload.weight !== ""
          ? Number(payload.weight)
          : null,
      allergies: payload.allergies || null,
      chronicDiseases: payload.chronicDiseases || null,
      currentMedications: Array.isArray(payload.currentMedications)
        ? payload.currentMedications.filter(Boolean).join(", ") || null
        : payload.currentMedications || null,
      createdByReceptionistId: receptionistUserId,
    },
  });

  logger.info("Patient created", { patientId: patient.id, receptionistUserId });
  return patient;
}

async function getPatientById(patientId) {
  const id = Number(patientId);
  if (!Number.isInteger(id) || id < 1) {
    throw new ValidationError("Patient id must be a positive integer");
  }
  const patient = await prisma.patient.findUnique({
    where: { id },
    select: {
      id: true,
      fullName: true,
      dateOfBirth: true,
      gender: true,
      phoneNumber: true,
      cnic: true,
      bloodGroup: true,
      weight: true,
      allergies: true,
      chronicDiseases: true,
      currentMedications: true,
      assignedDoctorId: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  if (!patient) {
    throw new ValidationError("Patient not found");
  }
  return patient;
}

async function updatePatient(_receptionistUserId, patientId, payload) {
  const id = Number(patientId);
  const existing = await prisma.patient.findUnique({ where: { id } });
  if (!existing) {
    throw new ValidationError("Patient not found");
  }

  if (payload.cnic !== existing.cnic) {
    const cnicTaken = await prisma.patient.findUnique({
      where: { cnic: payload.cnic },
    });
    if (cnicTaken) {
      throw new ConflictError("A patient with this CNIC already exists");
    }
  }

  const currentMedicationsStr = Array.isArray(payload.currentMedications)
    ? payload.currentMedications.filter(Boolean).join(", ") || null
    : payload.currentMedications || null;

  const patient = await prisma.patient.update({
    where: { id },
    data: {
      fullName: payload.fullName,
      dateOfBirth: new Date(payload.dateOfBirth),
      gender: payload.gender,
      phoneNumber: payload.phoneNumber,
      cnic: payload.cnic,
      bloodGroup: payload.bloodGroup,
      weight:
        payload.weight != null && payload.weight !== ""
          ? Number(payload.weight)
          : null,
      allergies: payload.allergies || null,
      chronicDiseases: payload.chronicDiseases || null,
      currentMedications: currentMedicationsStr,
    },
  });

  logger.info("Patient updated", { patientId: id });
  return patient;
}

async function removePatientAssignment(receptionistUserId, patientId) {
  const patient = await prisma.patient.findUnique({ where: { id: Number(patientId) } });
  if (!patient) throw new ValidationError("Patient not found");
  if (!patient.assignedDoctorId) throw new ValidationError("Patient is not currently assigned to any doctor");

  const updated = await prisma.patient.update({
    where: { id: Number(patientId) },
    data: { assignedDoctorId: null },
  });

  logger.info("Patient assignment removed", { patientId, receptionistUserId });
  return updated;
}

async function assignPatientToDoctor(receptionistUserId, patientId, doctorId) {
  const doctor = await prisma.user.findUnique({
    where: { id: doctorId },
    select: { id: true, role: true },
  });

  if (!doctor || doctor.role !== "DOCTOR") {
    throw new ValidationError("doctorId must reference an existing DOCTOR user");
  }

  const patient = await prisma.patient.findUnique({
    where: { id: patientId },
  });

  if (!patient) {
    throw new ValidationError("Patient not found");
  }

  const updated = await prisma.patient.update({
    where: { id: patientId },
    data: { assignedDoctorId: doctorId },
  });

  logger.info("Patient assigned to doctor", {
    patientId,
    doctorId,
    receptionistUserId,
  });

  return updated;
}

async function listPatients() {
  return await prisma.patient.findMany({
    select: {
      id: true,
      fullName: true,
      cnic: true,
      dateOfBirth: true,
      gender: true,
      bloodGroup: true,
      weight: true,
      assignedDoctorId: true,
      assignedDoctor: {
        select: { id: true, fullName: true },
      },
      createdByReceptionistId: true,
      createdByReceptionist: {
        select: { id: true, fullName: true },
      },
      createdAt: true,
      updatedAt: true,
    },
    orderBy: { createdAt: "desc" },
    take: 500,
  });
}

async function listAssignedPatientsForDoctor(doctorUserId) {
  return await prisma.patient.findMany({
    where: { assignedDoctorId: doctorUserId },
    select: {
      id: true,
      fullName: true,
      dateOfBirth: true,
      gender: true,
      phoneNumber: true,
      cnic: true,
      bloodGroup: true,
      weight: true,
      allergies: true,
      chronicDiseases: true,
      currentMedications: true,
      assignedDoctorId: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: { updatedAt: "desc" },
    take: 500,
  });
}

async function deletePatient(receptionistUserId, patientId) {
  const patient = await prisma.patient.findUnique({
    where: { id: patientId },
    select: { id: true, assignedDoctorId: true, createdByReceptionistId: true },
  });

  if (!patient) {
    throw new ValidationError("Patient not found");
  }

  // For now, any receptionist can delete. If you want to restrict it to the creator,
  // enforce: patient.createdByReceptionistId === receptionistUserId
  await prisma.patient.delete({ where: { id: patientId } });

  logger.info("Patient deleted", {
    patientId,
    receptionistUserId,
    assignedDoctorId: patient.assignedDoctorId,
  });

  return { id: patientId };
}

module.exports = {
  createPatient,
  getPatientById,
  updatePatient,
  assignPatientToDoctor,
  removePatientAssignment,
  listPatients,
  listAssignedPatientsForDoctor,
  deletePatient,
};

