"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { staffActionClient } from "@/lib/safe-action";
import { contactThreadIdSchema } from "@/lib/validation/contact-threads";
import { deleteClosedContactThread } from "@/utils/contact-threads";

export const deleteContactThreadAction = staffActionClient
  .metadata({ actionName: "deleteContactThread" })
  .inputSchema(contactThreadIdSchema)
  .action(async ({ parsedInput }) => {
    await deleteClosedContactThread(db, parsedInput.threadId);

    revalidatePath("/contact-test");

    return { ok: true as const };
  });
