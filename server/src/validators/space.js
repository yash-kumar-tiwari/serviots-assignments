const { z } = require("zod");

const spaceTypeEnum = z.enum(["desk", "meeting_room"]);

const paginationQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
});

const listSpacesQuery = paginationQuery.extend({
  search: z.string().trim().max(100).optional(),
  type: spaceTypeEnum.optional(),
  capacity: z.coerce.number().int().min(1).optional(),
  includeAll: z.coerce.boolean().default(false),
});

const createSpaceBody = z.object({
  name: z.string().min(1, "Name is required").max(100, "Name must be at most 100 characters").trim(),
  type: spaceTypeEnum,
  capacity: z.number().int().min(1, "Capacity must be at least 1"),
  amenities: z.array(z.string().trim().max(50).min(1)).max(20).default([]),
  description: z.string().trim().max(500).default(""),
  isActive: z.boolean().default(true),
});

const updateSpaceBody = z.object({
  name: z.string().min(1).max(100).trim().optional(),
  type: spaceTypeEnum.optional(),
  capacity: z.number().int().min(1).optional(),
  amenities: z.array(z.string().trim().max(50).min(1)).max(20).optional(),
  description: z.string().trim().max(500).optional(),
  isActive: z.boolean().optional(),
}).refine((data) => Object.keys(data).length > 0, {
  message: "At least one field must be provided for update",
});

const availabilityQuery = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"),
});

module.exports = {
  spaceTypeEnum,
  listSpacesQuery,
  createSpaceBody,
  updateSpaceBody,
  availabilityQuery,
};
