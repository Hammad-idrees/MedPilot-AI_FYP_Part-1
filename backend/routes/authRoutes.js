const express = require("express");
const {
  loginValidator,
  doctorCreateValidator,
  receptionistCreateValidator,
} = require("../validators/authValidators");
const { doctorAccountUpdateValidator } = require("../validators/accountValidators");
const validateRequest = require("../middleware/validationMiddleware");
const { requireAuth, requireSystemAdmin, requireRoles } = require("../middleware/authMiddleware");
const authController = require("../controllers/authController");

const router = express.Router();

// --- Public: login (doctors, receptionists, and system admin use this)
router.post(
  "/login",
  loginValidator,
  validateRequest,
  authController.login,
);

// --- Protected: only system admin can create users
router.post(
  "/admin/create-doctor",
  requireAuth,
  requireSystemAdmin,
  doctorCreateValidator,
  validateRequest,
  authController.createDoctor,
);

router.post(
  "/admin/create-receptionist",
  requireAuth,
  requireSystemAdmin,
  receptionistCreateValidator,
  validateRequest,
  authController.createReceptionist,
);

// --- Authenticated doctor: update own account (name, phone, password)
router.patch(
  "/me",
  requireAuth,
  requireRoles(["DOCTOR"]),
  doctorAccountUpdateValidator,
  validateRequest,
  authController.patchMyDoctorAccount,
);

module.exports = router;

