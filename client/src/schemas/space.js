import { z } from "zod";

export const createSpaceSchema = z.object({
  name: z.string().min(1, "Name is required").max(100, "Name is too long"),
  type: z.enum(["desk", "meeting_room"], { required_error: "Type is required" }),
  capacity: z.number().int().min(1, "Capacity must be at least 1"),
  amenities: z.array(z.string()).default([]),
  description: z.string().max(500).default(""),
  isActive: z.boolean().default(true),
});

export const updateSpaceSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  type: z.enum(["desk", "meeting_room"]).optional(),
  capacity: z.number().int().min(1).optional(),
  amenities: z.array(z.string()).optional(),
  description: z.string().max(500).optional(),
  isActive: z.boolean().optional(),
});
