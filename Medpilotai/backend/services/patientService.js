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
      allergies: payload.allergies || null,
      chronicDiseases: payload.chronicDiseases || null,
      createdByReceptionistId: receptionistUserId,
    },
  });

  logger.info("Patient created", { patientId: patient.id, receptionistUserId });
  return patient;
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
      assignedDoctorId: true,
      createdAt: true,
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
      allergies: true,
      chronicDiseases: true,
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
  assignPatientToDoctor,
  listPatients,
  listAssignedPatientsForDoctor,
  deletePatient,
};

