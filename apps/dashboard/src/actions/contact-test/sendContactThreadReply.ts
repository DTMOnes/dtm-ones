"use server";

import { revalidatePath } from "next/cache";
import { emailTimeFor } from "@dtm/database/contact-email";

import { env } from "@/config/env";
import { db } from "@/lib/db";
import { staffActionClient } from "@/lib/safe-action";
import { contactThreadReplySchema } from "@/lib/validation/contact-threads";
import {
  addStaffReply,
  sendStaffReplyEmail,
  staffReplyOpensEmailWindow,
} from "@/utils/contact-threads";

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
    // One email per 2 minutes: null means this reply rides in the one on its way.
    const email = (await staffReplyOpensEmailWindow(db, parsedInput.threadId))
      ? await sendStaffReplyEmail(
          db,
          messageId,
          {
            resendApiKey: env.RESEND_API_KEY,
            contactLinkKey: env.CONTACT_LINK_KEY,
          },
          emailTimeFor(),
        )
      : null;

    revalidatePath("/contact-test");

    return { ok: true as const, email };
  });
