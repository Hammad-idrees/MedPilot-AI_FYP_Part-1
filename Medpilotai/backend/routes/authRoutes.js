const express = require("express");
const {
  loginValidator,
  doctorCreateValidator,
  receptionistCreateValidator,
} = require("../validators/authValidators");
const validateRequest = require("../middleware/validationMiddleware");
const { requireAuth, requireSystemAdmin } = require("../middleware/authMiddleware");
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

module.exports = router;

