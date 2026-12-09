"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { staffActionClient } from "@/lib/safe-action";
import { renameClubSchema } from "@/lib/validation/clubs";
import { renameClub } from "@/utils/clubs";

export const renameClubAction = staffActionClient
  .metadata({ actionName: "renameClub" })
  .inputSchema(renameClubSchema)
  .action(async ({ parsedInput }) => {
    const entries = await renameClub(db, parsedInput.from, parsedInput.to);

    revalidatePath("/clubs");
    revalidatePath("/clients", "layout");

    return { ok: true as const, entries };
  });
