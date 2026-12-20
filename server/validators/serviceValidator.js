import { z } from "zod";

const optionalUrl = z
  .string()
  .trim()
  .refine(
    (val) => val === "" || /^https?:\/\/.+/.test(val),
    "repoUrl must be a valid http/https URL"
  )
  .optional();

export const createServiceSchema = z.object({
  name: z.string().trim().min(1, "Service name is required"),
  description: z.string().trim().optional(),
  repoUrl: optionalUrl,
});

export const updateServiceSchema = z
  .object({
    name: z.string().trim().min(1, "Service name cannot be empty").optional(),
    description: z.string().trim().optional(),
    repoUrl: optionalUrl,
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });
