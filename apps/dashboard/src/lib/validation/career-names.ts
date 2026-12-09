import { z } from "zod";

/** The names Staff type in a Career: clubs and leagues, and award titles. */
export const NAME_KINDS = ["club", "league", "title"] as const;
export type NameKind = (typeof NAME_KINDS)[number];

export const renameNameSchema = z.object({
  kind: z.enum(NAME_KINDS),
  /** The spellings to replace, exactly as saved. */
  from: z.array(z.string().min(1)).min(1).max(20),
  to: z.string().trim().min(1, "Type the name.").max(120),
});
