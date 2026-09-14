const prisma = require("../utils/prisma");
const { verify } = require("../utils/jwt");
const { UnauthorizedError } = require("../utils/errors");

/**
 * Require a valid JWT. Sets req.user from the database (id, email, role, etc.).
 */
async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
      throw new UnauthorizedError("Authentication required");
    }
    const token = header.slice(7);
    const payload = verify(token);

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        phoneNumber: true,
        hospital: true,
      },
    });

    if (!user) {
      throw new UnauthorizedError("User not found");
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Require that the authenticated user is a system admin.
 * Must be used after requireAuth.
 */
function requireSystemAdmin(req, res, next) {
  if (req.user?.role !== "SYSTEM_ADMIN") {
    return next(new UnauthorizedError("System admin access required"));
  }
  next();
}

function requireRoles(roles) {
  return (req, res, next) => {
    if (!req.user?.role) {
      return next(new UnauthorizedError("Authentication required"));
    }
    if (!roles.includes(req.user.role)) {
      return next(new UnauthorizedError("Access denied"));
    }
    next();
  };
}

module.exports = { requireAuth, requireSystemAdmin, requireRoles };
