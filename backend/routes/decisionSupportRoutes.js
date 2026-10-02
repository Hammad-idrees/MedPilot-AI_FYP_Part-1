const express = require("express");
const validateRequest = require("../middleware/validationMiddleware");
const { requireAuth, requireRoles } = require("../middleware/authMiddleware");
const controller = require("../controllers/decisionSupportController");
const {
  treatmentPlanValidator,
  patientScopedValidator,
  runCalculatorValidator,
  interviewSummaryValidator,
  interviewIdValidator,
} = require("../validators/decisionSupportValidators");

const router = express.Router();

// Rule-based tools for doctors: calculators, guideline treatment plans, lab-pattern suggestions.
// None of these call an AI service, so they sit outside the AI rate limit.
router.use(requireAuth, requireRoles(["DOCTOR"]));

router.get("/calculators", controller.listCalculators);
router.post("/calculators/:id", runCalculatorValidator, validateRequest, controller.runCalculator);
router.get("/patients/:patientId/calculator-inputs", patientScopedValidator, validateRequest, controller.calculatorInputs);

router.get("/interviews", controller.listInterviews);
router.get("/interviews/:id", interviewIdValidator, validateRequest, controller.getInterview);
router.post("/interviews/:id/summary", interviewSummaryValidator, validateRequest, controller.summarizeInterview);

router.get("/guidelines", controller.listGuidelines);
router.post("/patients/:patientId/treatment-plan", treatmentPlanValidator, validateRequest, controller.treatmentPlan);

router.get("/patients/:patientId/lab-interpretation", patientScopedValidator, validateRequest, controller.labInterpretation);

module.exports = router;
