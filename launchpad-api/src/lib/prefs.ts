import { z } from "zod";

export const prefsSchema = z
  .object({
    weeklyGoal: z.number().int().min(2).max(40),
    notify: z
      .object({ streak: z.boolean(), club: z.boolean(), review: z.boolean(), digest: z.boolean() })
      .strict(),
  })
  .strict();

export type Prefs = z.infer<typeof prefsSchema>;

export const DEFAULT_PREFS: Prefs = {
  weeklyGoal: 10,
  notify: { streak: true, club: true, review: true, digest: false },
};
