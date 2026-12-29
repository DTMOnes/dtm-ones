"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { staffActionClient } from "@/lib/safe-action";
import { contactThreadIdSchema } from "@/lib/validation/contact-threads";
import { closeContactThread } from "@/utils/contact-threads";

export const closeContactThreadAction = staffActionClient
  .metadata({ actionName: "closeContactThread" })
  .inputSchema(contactThreadIdSchema)
  .action(async ({ parsedInput }) => {
    await closeContactThread(db, parsedInput.threadId);

    revalidatePath("/contact-test");

    return { ok: true as const };
  });
