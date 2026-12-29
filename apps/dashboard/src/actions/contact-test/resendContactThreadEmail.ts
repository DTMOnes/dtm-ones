"use server";

import { revalidatePath } from "next/cache";

import { env } from "@/config/env";
import { db } from "@/lib/db";
import { staffActionClient } from "@/lib/safe-action";
import { contactThreadMessageIdSchema } from "@/lib/validation/contact-threads";
import { sendStaffReplyEmail } from "@/utils/contact-threads";
import { AppError } from "@/utils/errors";

export const resendContactThreadEmailAction = staffActionClient
  .metadata({ actionName: "resendContactThreadEmail" })
  .inputSchema(contactThreadMessageIdSchema)
  .action(async ({ parsedInput }) => {
    const email = await sendStaffReplyEmail(db, parsedInput.messageId, {
      resendApiKey: env.RESEND_API_KEY,
      contactLinkKey: env.CONTACT_LINK_KEY,
    });

    revalidatePath("/contact-test");

    if (!email.sent) {
      throw new AppError(
        "EMAIL_NOT_SENT",
        `The email was not sent: ${email.reason}`,
      );
    }
    return { ok: true as const };
  });
