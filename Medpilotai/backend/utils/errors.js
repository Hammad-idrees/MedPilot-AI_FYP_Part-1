class AppError extends Error {
  constructor(message, statusCode, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
  }
}

class ValidationError extends AppError {
  constructor(message = "Validation failed") {
    super(message, 400);
  }
}

class ConflictError extends AppError {
  constructor(message = "Resource conflict") {
    super(message, 409);
  }
}

class UnauthorizedError extends AppError {
  constructor(message = "Unauthorized") {
    super(message, 401);
  }
}

class InternalServerError extends AppError {
  constructor(message = "Something went wrong") {
    super(message, 500, false);
  }
}

module.exports = {
  AppError,
  ValidationError,
  ConflictError,
  UnauthorizedError,
  InternalServerError,
};

