import { z } from "zod";

export const renameClubSchema = z.object({
  /** The spellings to replace, exactly as saved. */
  from: z.array(z.string().min(1)).min(1).max(20),
  to: z.string().trim().min(1, "Type the club's name.").max(120),
});
