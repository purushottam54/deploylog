import { z } from "zod";
import mongoose from "mongoose";

const objectIdSchema = (label) =>
  z
    .string()
    .trim()
    .refine((val) => mongoose.Types.ObjectId.isValid(val), {
      message: `${label} must be a valid ID`,
    });

const severityEnum = z.enum(["low", "medium", "high", "critical"]);
const statusEnum = z.enum(["open", "investigating", "resolved"]);

export const createIncidentSchema = z.object({
  service: objectIdSchema("service"),
  deployment: objectIdSchema("deployment").nullable().optional(),
  title: z.string().trim().min(1, "Title is required"),
  description: z.string().trim().optional(),
  severity: severityEnum.optional(),
  status: statusEnum.optional(),
});

export const updateIncidentSchema = z
  .object({
    deployment: objectIdSchema("deployment").nullable().optional(),
    title: z.string().trim().min(1, "Title cannot be empty").optional(),
    description: z.string().trim().optional(),
    severity: severityEnum.optional(),
    status: statusEnum.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });
