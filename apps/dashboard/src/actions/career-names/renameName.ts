"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { staffActionClient } from "@/lib/safe-action";
import { renameNameSchema } from "@/lib/validation/career-names";
import { renameName } from "@/utils/career-names";

export const renameNameAction = staffActionClient
  .metadata({ actionName: "renameName" })
  .inputSchema(renameNameSchema)
  .action(async ({ parsedInput }) => {
    const changed = await renameName(
      db,
      parsedInput.kind,
      parsedInput.from,
      parsedInput.to,
    );

    revalidatePath("/career-names");
    revalidatePath("/clients", "layout");

    return { ok: true as const, changed };
  });
