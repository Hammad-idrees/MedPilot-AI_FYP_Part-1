const bcrypt = require("bcryptjs");
const prisma = require("../utils/prisma");
const logger = require("../utils/logger");
const { ConflictError, UnauthorizedError } = require("../utils/errors");

const sanitizeUser = (user) => {
  if (!user) return null;
  const { password, doctorProfileId, receptionistProfileId, ...safeUser } = user;
  return safeUser;
};

/**
 * Login: validate email/password and return user (no password).
 * Throws UnauthorizedError if invalid.
 */
async function login(email, password) {
  const user = await prisma.user.findUnique({
    where: { email: email?.trim()?.toLowerCase() },
    include: {
      doctorProfile: { select: { id: true, specialization: true, licenceNumber: true } },
      receptionistProfile: { select: { id: true } },
    },
  });

  if (!user) {
    throw new UnauthorizedError("Invalid email or password");
  }

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    throw new UnauthorizedError("Invalid email or password");
  }

  logger.info("User logged in", { userId: user.id, email: user.email, role: user.role });
  return sanitizeUser(user);
}

// System admin creates a doctor account
const createDoctorUser = async ({
  fullName,
  email,
  password,
  phoneNumber,
  hospital,
  specialization,
  licenceNumber,
}) => {
  const normalizedEmail = email?.trim()?.toLowerCase();

  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (existingUser) {
    throw new ConflictError("An account with this email already exists");
  }

  const existingLicence = await prisma.doctorProfile.findUnique({
    where: { licenceNumber },
    select: { id: true },
  });

  if (existingLicence) {
    throw new ConflictError("Licence number is already in use");
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      fullName,
      email: normalizedEmail,
      password: hashedPassword,
      phoneNumber,
      hospital,
      role: "DOCTOR",
      doctorProfile: {
        create: {
          specialization,
          licenceNumber,
        },
      },
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      phoneNumber: true,
      hospital: true,
      role: true,
      doctorProfile: {
        select: {
          id: true,
          specialization: true,
          licenceNumber: true,
        },
      },
      createdAt: true,
    },
  });

  logger.info("Doctor account created", { userId: user.id, email: user.email });

  return sanitizeUser(user);
};

// System admin creates a receptionist account
const createReceptionistUser = async ({
  fullName,
  email,
  password,
  phoneNumber,
  hospital,
}) => {
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw new ConflictError("An account with this email already exists");
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      fullName,
      email,
      password: hashedPassword,
      phoneNumber,
      hospital,
      role: "RECEPTIONIST",
      receptionistProfile: {
        create: {},
      },
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      phoneNumber: true,
      hospital: true,
      role: true,
      receptionistProfile: {
        select: {
          id: true,
        },
      },
      createdAt: true,
    },
  });

  logger.info("Receptionist account created", {
    userId: user.id,
    email: user.email,
  });

  return sanitizeUser(user);
};

module.exports = {
  login,
  createDoctorUser,
  createReceptionistUser,
};

