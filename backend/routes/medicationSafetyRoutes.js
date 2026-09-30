const express = require("express");
const validateRequest = require("../middleware/validationMiddleware");
const { requireAuth, requireRoles } = require("../middleware/authMiddleware");
const controller = require("../controllers/medicationSafetyController");
const { checkPrescriptionValidator, prescriptionIdValidator } = require("../validators/medicationSafetyValidators");

const router = express.Router();
const doctorsOnly = [requireAuth, requireRoles(["DOCTOR"])];

router.post("/check", ...doctorsOnly, checkPrescriptionValidator, validateRequest, controller.check);
router.get("/prescriptions/:id/pdf", ...doctorsOnly, prescriptionIdValidator, validateRequest, controller.prescriptionPdf);

module.exports = router;
