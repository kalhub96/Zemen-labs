import { z } from "zod";

export const email = z.string().trim().toLowerCase().email().max(254);
export const password = z
  .string()
  .min(8, "At least 8 characters")
  .max(128)
  .regex(/[A-Za-z]/, "Needs a letter")
  .regex(/\d/, "Needs a number");
export const role = z.enum(["admin", "mentor", "student"]);
export const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9](?:[a-z0-9-]{1,30}[a-z0-9])$/, "Use 3 to 32 letters, numbers or dashes");
