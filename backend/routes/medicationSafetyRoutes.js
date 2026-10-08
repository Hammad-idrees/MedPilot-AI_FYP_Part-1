const express = require("express");
const validateRequest = require("../middleware/validationMiddleware");
const { requireAuth, requireRoles } = require("../middleware/authMiddleware");
const controller = require("../controllers/medicationSafetyController");
const { checkPrescriptionValidator, prescriptionIdValidator, drugLabelValidator } = require("../validators/medicationSafetyValidators");
const { aiLimiter } = require("../middleware/rateLimiters");

const router = express.Router();
const doctorsOnly = [requireAuth, requireRoles(["DOCTOR"])];

router.post("/check", ...doctorsOnly, checkPrescriptionValidator, validateRequest, controller.check);
// The FDA label for one drug name: only the name is sent to openFDA. Counted with the other outbound lookups.
router.get("/label", aiLimiter, ...doctorsOnly, drugLabelValidator, validateRequest, controller.drugLabel);
router.get("/prescriptions/:id/pdf", ...doctorsOnly, prescriptionIdValidator, validateRequest, controller.prescriptionPdf);

module.exports = router;
