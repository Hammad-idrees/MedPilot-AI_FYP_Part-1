const { body } = require("express-validator");

const loginValidator = [
  body("email").isEmail().withMessage("Valid email is required").normalizeEmail(),
  body("password").notEmpty().withMessage("Password is required"),
];

const commonFields = [
  body("fullName").trim().notEmpty().withMessage("Full name is required"),
  body("email")
    .isEmail()
    .withMessage("Valid email is required")
    .normalizeEmail(),
  body("password")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters long"),
  body("phoneNumber")
    .trim()
    .notEmpty()
    .withMessage("Phone number is required"),
  body("hospital")
    .trim()
    .notEmpty()
    .withMessage("Hospital/clinic name is required"),
];

// Used when system admin creates a doctor
const doctorCreateValidator = [
  ...commonFields,
  body("specialization")
    .trim()
    .notEmpty()
    .withMessage("Specialization is required"),
  body("licenceNumber")
    .trim()
    .notEmpty()
    .withMessage("Licence number is required"),
];

// Used when system admin creates a receptionist
const receptionistCreateValidator = [...commonFields];

module.exports = {
  loginValidator,
  doctorCreateValidator,
  receptionistCreateValidator,
};

