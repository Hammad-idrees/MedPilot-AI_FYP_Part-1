const { param } = require("express-validator");
const { body } = require("express-validator");

const patientDifferentialValidator = [
  param("id").isInt({ min: 1 }).withMessage("Patient id must be a positive integer"),
];

const runDiagnosisValidator = [
  body("patientId").isInt({ min: 1 }).withMessage("patientId must be a positive integer"),
  body("age")
    .optional()
    .isInt({ min: 0, max: 120 })
    .withMessage("age must be between 0 and 120"),
  body("gender")
    .optional()
    .isIn(["MALE", "FEMALE", "OTHER"])
    .withMessage("gender must be MALE, FEMALE, or OTHER"),
  body("chiefComplaint")
    .isString()
    .trim()
    .notEmpty()
    .withMessage("chiefComplaint is required"),
  body("symptoms")
    .isArray({ min: 1 })
    .withMessage("symptoms must be a non-empty array"),
  body("symptoms.*")
    .isString()
    .trim()
    .notEmpty()
    .withMessage("each symptom must be a non-empty string"),
  body("additionalNotes")
    .optional()
    .isString()
    .withMessage("additionalNotes must be a string"),
];

module.exports = {
  patientDifferentialValidator,
  runDiagnosisValidator,
};
