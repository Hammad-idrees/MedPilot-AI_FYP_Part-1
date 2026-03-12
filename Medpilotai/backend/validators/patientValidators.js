const { body, param } = require("express-validator");

const createPatientValidator = [
  body("fullName").trim().notEmpty().withMessage("Full name is required"),
  body("dateOfBirth")
    .isISO8601()
    .withMessage("Date of birth must be a valid ISO date (YYYY-MM-DD)"),
  body("gender")
    .isIn(["MALE", "FEMALE", "OTHER"])
    .withMessage("Gender must be MALE, FEMALE, or OTHER"),
  body("phoneNumber").trim().notEmpty().withMessage("Phone number is required"),
  body("cnic").trim().notEmpty().withMessage("CNIC is required"),
  body("bloodGroup").trim().notEmpty().withMessage("Blood group is required"),
  body("allergies").optional().isString().withMessage("Allergies must be a string"),
  body("chronicDiseases")
    .optional()
    .isString()
    .withMessage("Chronic diseases must be a string"),
];

const assignPatientValidator = [
  param("id").isInt().withMessage("Patient id must be an integer"),
  body("doctorId").isInt().withMessage("doctorId must be an integer"),
];

const deletePatientValidator = [
  param("id").isInt().withMessage("Patient id must be an integer"),
];

module.exports = {
  createPatientValidator,
  assignPatientValidator,
  deletePatientValidator,
};

