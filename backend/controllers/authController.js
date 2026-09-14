const authService = require("../services/authService");
const { sign } = require("../utils/jwt");

const login = async (req, res, next) => {
  try {
    const user = await authService.login(req.body.email, req.body.password);
    const token = sign({
      userId: user.id,
      role: user.role,
      email: user.email,
    });
    res.json({ message: "Login successful", token, user });
  } catch (error) {
    next(error);
  }
};

// System admin creates a doctor user
const createDoctor = async (req, res, next) => {
  try {
    const user = await authService.createDoctorUser(req.body);
    res.status(201).json({
      message: "Doctor account created successfully",
      user,
    });
  } catch (error) {
    next(error);
  }
};

// System admin creates a receptionist user
const createReceptionist = async (req, res, next) => {
  try {
    const user = await authService.createReceptionistUser(req.body);
    res.status(201).json({
      message: "Receptionist account created successfully",
      user,
    });
  } catch (error) {
    next(error);
  }
};

const patchMyDoctorAccount = async (req, res, next) => {
  try {
    const user = await authService.updateDoctorAccount(req.user.id, {
      fullName: req.body.fullName,
      phoneNumber: req.body.phoneNumber,
      currentPassword: req.body.currentPassword,
      newPassword: req.body.newPassword,
    });
    res.json({ message: "Account updated successfully", user });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  login,
  createDoctor,
  createReceptionist,
  patchMyDoctorAccount,
};

