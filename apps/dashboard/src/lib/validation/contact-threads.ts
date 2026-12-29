import { z } from "zod";

export const contactThreadIdSchema = z.object({
  threadId: z.uuid(),
});

export const contactThreadMessageIdSchema = z.object({
  messageId: z.uuid(),
});

export const STAFF_REPLY_MAX = 5000;

export const contactThreadReplySchema = z.object({
  threadId: z.uuid(),
  body: z
    .string()
    .trim()
    .min(1, "Write a reply before sending.")
    .max(
      STAFF_REPLY_MAX,
      `A reply can have up to ${STAFF_REPLY_MAX} characters. Shorten it or send it in two parts.`,
    ),
});
