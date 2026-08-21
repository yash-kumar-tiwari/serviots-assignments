import { z } from "zod";

export const createBookingSchema = z
  .object({
    space: z.string().min(1, "Space is required"),
    startAt: z.date({ required_error: "Start time is required" }),
    endAt: z.date({ required_error: "End time is required" }),
  })
  .refine((data) => data.startAt < data.endAt, {
    message: "End time must be after start time",
    path: ["endAt"],
  })
  .refine((data) => data.startAt.getTime() > Date.now(), {
    message: "Booking must be in the future",
    path: ["startAt"],
  });
