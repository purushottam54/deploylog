import mongoose from "mongoose";

/**
 * Validates req.body against a Zod schema.
 * Returns 400 with field-level error messages on failure.
 */
export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);

  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      field: issue.path.join(".") || "body",
      message: issue.message,
    }));

    return res.status(400).json({
      message: "Validation failed",
      errors,
    });
  }

  // Replace req.body with the validated & stripped data
  req.body = result.data;
  next();
};

/**
 * Validates that a route parameter is a valid MongoDB ObjectId.
 */
export const validateObjectId = (paramName = "id") => (req, res, next) => {
  const id = req.params[paramName];

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ message: `Invalid ${paramName} format` });
  }

  next();
};
