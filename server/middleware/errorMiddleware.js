import { ZodError } from "zod";

/**
 * Handles requests to unknown routes.
 */
export const notFound = (req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
};

/**
 * Central error-handling middleware.
 * Normalizes Mongoose, Zod, and application errors into clean JSON responses.
 */
export const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal server error";
  let errors;

  // Invalid MongoDB ObjectId (e.g., /api/services/123)
  if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  // MongoDB duplicate key error (e.g., duplicate email or { owner, name })
  if (err.code === 11000) {
    statusCode = 409;
    const fields = Object.keys(err.keyPattern || {});
    if (fields.includes("email")) {
      message = "An account with this email already exists";
    } else if (fields.includes("name") && fields.includes("owner")) {
      message = "You already have a service with this name";
    } else {
      message = `Duplicate value for: ${fields.join(", ")}`;
    }
  }

  // Mongoose schema validation error
  if (err.name === "ValidationError") {
    statusCode = 400;
    message = "Validation failed";
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  }

  // Zod validation error (if thrown directly)
  if (err instanceof ZodError) {
    statusCode = 400;
    message = "Validation failed";
    errors = err.issues.map((issue) => ({
      field: issue.path.join(".") || "body",
      message: issue.message,
    }));
  }

  const response = { message };
  if (errors) {
    response.errors = errors;
  }
  if (process.env.NODE_ENV === "development") {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
};
