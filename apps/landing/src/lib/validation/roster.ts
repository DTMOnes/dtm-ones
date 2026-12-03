import { z } from "zod";
import type { RosterTab } from "@dtm/database";

import { ROSTER_TAB_LABELS } from "@/lib/roster/constants";

export const loadRosterSchema = z.object({
  q: z
    .string()
    .trim()
    .max(50)
    .optional()
    .transform((value) => (value === "" ? undefined : value)),
  categoryIds: z.array(z.uuid()).max(20).optional(),
  tab: z
    .enum(Object.keys(ROSTER_TAB_LABELS) as [RosterTab, ...RosterTab[]])
    .optional(),
  offset: z.number().int().min(0).max(10_000),
});

export type LoadRosterInput = z.infer<typeof loadRosterSchema>;
