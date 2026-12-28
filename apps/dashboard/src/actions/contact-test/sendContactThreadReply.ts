"use server";

import { revalidatePath } from "next/cache";

import { env } from "@/config/env";
import { db } from "@/lib/db";
import { staffActionClient } from "@/lib/safe-action";
import { contactThreadReplySchema } from "@/lib/validation/contact-threads";
import { addStaffReply, sendStaffReplyEmail } from "@/utils/contact-threads";

export const sendContactThreadReplyAction = staffActionClient
  .metadata({ actionName: "sendContactThreadReply" })
  .inputSchema(contactThreadReplySchema)
  .action(async ({ parsedInput, ctx }) => {
    // Saved first: if the email fails the reply is kept and can be emailed again.
    const { messageId } = await addStaffReply(db, {
      threadId: parsedInput.threadId,
      staffUserId: ctx.auth.user.id,
      body: parsedInput.body,
    });
    const email = await sendStaffReplyEmail(db, messageId, {
      resendApiKey: env.RESEND_API_KEY,
      contactLinkKey: env.CONTACT_LINK_KEY,
    });

    revalidatePath("/contact-test");

    return { ok: true as const, email };
  });
