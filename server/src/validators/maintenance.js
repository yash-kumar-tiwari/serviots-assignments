const { z } = require("zod");

const createMaintenanceBody = z.object({
  space: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid space ID"),
  startAt: z.string().datetime({ message: "startAt must be a valid ISO 8601 datetime" }),
  endAt: z.string().datetime({ message: "endAt must be a valid ISO 8601 datetime" }),
  reason: z.string().trim().max(500).default(""),
}).refine((data) => new Date(data.startAt) < new Date(data.endAt), {
  message: "startAt must be before endAt",
  path: ["startAt"],
});

const updateMaintenanceBody = z.object({
  space: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid space ID").optional(),
  startAt: z.string().datetime({ message: "startAt must be a valid ISO 8601 datetime" }).optional(),
  endAt: z.string().datetime({ message: "endAt must be a valid ISO 8601 datetime" }).optional(),
  reason: z.string().trim().max(500).optional(),
}).refine((data) => Object.keys(data).length > 0, {
  message: "At least one field must be provided for update",
}).refine((data) => {
  if (data.startAt && data.endAt) {
    return new Date(data.startAt) < new Date(data.endAt);
  }
  return true;
}, {
  message: "startAt must be before endAt",
  path: ["startAt"],
});

const listMaintenanceQuery = z.object({
  space: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid space ID").optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

module.exports = { createMaintenanceBody, updateMaintenanceBody, listMaintenanceQuery };
