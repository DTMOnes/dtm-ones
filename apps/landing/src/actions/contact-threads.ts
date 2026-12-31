"use server";

import { after } from "next/server";
import {
  autoReplyEmail,
  EMAIL_REPLY_TO,
  lastBurst,
  sendEmail,
  waitForQuiet,
  staffNoticeEmail,
} from "@dtm/database/contact-email";
import {
  CONVERSATION_URL,
  createContactToken,
  encryptContactToken,
  hashContactToken,
} from "@dtm/database/contact-link";
import {
  createContactThread,
  getContactConversation,
  replyToContactThread,
  setContactThreadAutoReply,
} from "@dtm/database/contact-threads";

import { env } from "@/config/env";
import { db } from "@/lib/db";
import { actionClient } from "@/lib/safe-action";
import { blockedLink, LINK_ERRORS } from "@/lib/validation/allowed-links";
import {
  contactReplySchema,
  contactThreadSchema,
} from "@/lib/validation/contact-threads";
import { AppError } from "@/utils/errors";

/** /contact-test-2: saves the conversation, then emails the private link. */
export const createContactThreadAction = actionClient
  .metadata({ actionName: "createContactThread" })
  .inputSchema(contactThreadSchema())
  .action(async ({ parsedInput: input }) => {
    if (!env.CONTACT_LINK_KEY) {
      throw new AppError(
        "NOT_CONFIGURED",
        "This form can't send messages right now. Please use dtmones.com/contact instead.",
      );
    }
    const token = createContactToken();
    const tokenHash = hashContactToken(token);
    await createContactThread(db, {
      ...input,
      tokenHash,
      tokenEncrypted: encryptContactToken(token, env.CONTACT_LINK_KEY),
    });

    // The message is saved: a failed email only shows as "Auto-reply not sent" in the dashboard.
    const url = CONVERSATION_URL + token;
    const email = await sendEmail(
      env.RESEND_API_KEY,
      autoReplyEmail({
        to: input.email,
        firstName: input.firstName,
        url,
        language: input.language,
      }),
    );
    if (!email.sent) {
      console.error({
        actionName: "createContactThread",
        autoReply: email.reason,
      });
    }
    await setContactThreadAutoReply(db, tokenHash, email.sent);

    return { ok: true as const, url, emailed: email.sent };
  });

const REPLY_ERRORS: Record<
  "en" | "es",
  Record<"not_found" | "closed" | "limit" | "invalid" | "waiting", string>
> = {
  en: {
    not_found:
      "This conversation link isn't valid. Open the link from your DTMones email again.",
    closed:
      "DTMones closed this conversation, so it can't get new messages. To write again, use dtmones.com/contact.",
    limit:
      "You've sent 20 messages. Please wait for a reply from DTMones before writing again.",
    invalid: "Write between 1 and 2,000 characters.",
    waiting:
      "DTMones hasn't replied to your first message yet. You can write back here once we reply; we'll email you.",
  },
  es: {
    not_found:
      "El link de esta conversación no es válido. Vuelve a abrir el link del correo de DTMones.",
    closed:
      "DTMones cerró esta conversación, así que no recibe mensajes nuevos. Para escribirnos de nuevo, usa dtmones.com/contact.",
    limit:
      "Enviaste 20 mensajes. Espera una respuesta de DTMones antes de volver a escribir.",
    invalid: "Escribe entre 1 y 2.000 caracteres.",
    waiting:
      "DTMones todavía no respondió tu primer mensaje. Podrás escribir aquí cuando respondamos; te avisaremos por correo.",
  },
};

/** The private page's reply box. */
export const replyContactThreadAction = actionClient
  .metadata({ actionName: "replyContactThread" })
  .inputSchema(contactReplySchema)
  .action(async ({ parsedInput }) => {
    const host = blockedLink(parsedInput.body);
    if (host) {
      throw new AppError(
        "LINK_NOT_ALLOWED",
        LINK_ERRORS[parsedInput.lang](host),
      );
    }

    const tokenHash = hashContactToken(parsedInput.token);
    // After the form, the person writes again only once DTMones has replied; from then
    // on the database's rule applies (20 in a row). Not found and closed: the reply says.
    const conversation = await getContactConversation(db, tokenHash);
    if (
      conversation &&
      !conversation.closed &&
      !conversation.messages.some((m) => m.author === "staff")
    ) {
      throw new AppError(
        "REPLY_REFUSED",
        REPLY_ERRORS[parsedInput.lang].waiting,
      );
    }
    const result = await replyToContactThread(db, tokenHash, parsedInput.body);
    if (result.status !== "ok") {
      throw new AppError(
        "REPLY_REFUSED",
        REPLY_ERRORS[parsedInput.lang][result.status],
      );
    }

    // The notice waits 15 s and goes only if the person sent nothing newer meanwhile; the
    // newest message's wait sends it, with the whole burst. The first message is the
    // form's, which sends no notice, so it never counts.
    const personMessages = async () =>
      ((await getContactConversation(db, tokenHash))?.messages ?? [])
        .slice(1)
        .filter((m) => m.author === "person");
    const sentSoFar = (await personMessages()).length;
    after(async () => {
      await waitForQuiet();
      const messages = await personMessages();
      if (messages.length !== sentSoFar) return;

      // Saved: if the notice fails, the dashboard still shows the conversation as New.
      const notice = await sendEmail(
        env.RESEND_API_KEY,
        staffNoticeEmail({
          to: EMAIL_REPLY_TO,
          name: `${result.firstName} ${result.lastName}`,
          bodies: lastBurst(messages).map((m) => m.body),
          threadId: result.threadId,
        }),
      );
      if (!notice.sent) {
        console.error({
          actionName: "replyContactThread",
          notice: notice.reason,
        });
      }
    });

    return { ok: true as const };
  });
