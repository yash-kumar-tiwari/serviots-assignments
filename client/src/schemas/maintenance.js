import { z } from "zod";

export const createMaintenanceSchema = z
  .object({
    space: z.string().min(1, "Space is required"),
    startAt: z.date({ required_error: "Start time is required" }),
    endAt: z.date({ required_error: "End time is required" }),
    reason: z.string().max(500).default(""),
  })
  .refine((data) => data.startAt < data.endAt, {
    message: "End time must be after start time",
    path: ["endAt"],
  });
