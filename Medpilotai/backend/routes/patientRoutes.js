const express = require("express");
const validateRequest = require("../middleware/validationMiddleware");
const { requireAuth, requireRoles } = require("../middleware/authMiddleware");
const patientController = require("../controllers/patientController");
const {
  createPatientValidator,
  assignPatientValidator,
  deletePatientValidator,
} = require("../validators/patientValidators");

const router = express.Router();

// Receptionist lists patients (for assignment UI)
router.get(
  "/",
  requireAuth,
  requireRoles(["RECEPTIONIST"]),
  patientController.listPatients,
);

// Doctor lists only their assigned patients
router.get(
  "/my",
  requireAuth,
  requireRoles(["DOCTOR"]),
  patientController.listMyAssignedPatients,
);

// Receptionist creates patients
router.post(
  "/",
  requireAuth,
  requireRoles(["RECEPTIONIST"]),
  createPatientValidator,
  validateRequest,
  patientController.createPatient,
);

// Receptionist assigns patient to a doctor
router.put(
  "/:id/assign",
  requireAuth,
  requireRoles(["RECEPTIONIST"]),
  assignPatientValidator,
  validateRequest,
  patientController.assignPatientToDoctor,
);

// Receptionist deletes patient (even if assigned to a doctor)
router.delete(
  "/:id",
  requireAuth,
  requireRoles(["RECEPTIONIST"]),
  deletePatientValidator,
  validateRequest,
  patientController.deletePatient,
);

module.exports = router;

