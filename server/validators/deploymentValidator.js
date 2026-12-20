import { z } from "zod";
import mongoose from "mongoose";

const objectIdSchema = (label) =>
  z
    .string()
    .trim()
    .refine((val) => mongoose.Types.ObjectId.isValid(val), {
      message: `${label} must be a valid ID`,
    });

const environmentEnum = z.enum(["prod", "staging", "dev"]);
const statusEnum = z.enum(["success", "failed", "rolled_back", "in_progress"]);

export const createDeploymentSchema = z.object({
  service: objectIdSchema("service"),
  version: z.string().trim().min(1, "Version is required"),
  environment: environmentEnum.optional(),
  status: statusEnum,
  deployedAt: z.coerce.date().optional(),
  notes: z.string().trim().optional(),
});

export const updateDeploymentSchema = z
  .object({
    version: z.string().trim().min(1, "Version cannot be empty").optional(),
    environment: environmentEnum.optional(),
    status: statusEnum.optional(),
    deployedAt: z.coerce.date().optional(),
    notes: z.string().trim().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });
