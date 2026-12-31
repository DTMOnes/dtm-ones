import { asc, desc, eq, sql } from "drizzle-orm";
import { schema, type Database } from "@dtm/database";
import {
  sendEmail,
  staffReplyEmail,
  type EmailResult,
} from "@dtm/database/contact-email";
import {
  CONVERSATION_URL,
  decryptContactToken,
} from "@dtm/database/contact-link";

import type {
  ContactThread,
  ContactThreadMessage,
  ContactThreadRow,
} from "@/types/contact-thread";
import { ConflictError, NotFoundError } from "@/utils/errors";

const threads = schema.contactThreads;
const messages = schema.contactThreadMessages;

const threadColumns = {
  id: threads.id,
  reason: threads.reason,
  firstName: threads.firstName,
  lastName: threads.lastName,
  email: threads.email,
  status: threads.status,
  autoReplySent: threads.autoReplySent,
  closedAt: threads.closedAt,
  createdAt: threads.createdAt,
};

/** Newest activity first. */
export async function listContactThreads(
  db: Database,
): Promise<ContactThreadRow[]> {
  const [rows, latest] = await Promise.all([
    db.select(threadColumns).from(threads).orderBy(desc(threads.updatedAt)),
    db
      .selectDistinctOn([messages.threadId], {
        threadId: messages.threadId,
        author: messages.author,
        body: messages.body,
        createdAt: messages.createdAt,
      })
      .from(messages)
      .orderBy(messages.threadId, desc(messages.createdAt)),
  ]);
  const byThread = new Map(latest.map(({ threadId, ...m }) => [threadId, m]));
  return rows.map((row) => ({
    ...row,
    lastMessage: byThread.get(row.id) ?? null,
  }));
}

export async function getContactThread(
  db: Database,
  id: string,
): Promise<ContactThread | null> {
  const [thread] = await db
    .select({
      ...threadColumns,
      phone: threads.phone,
      language: threads.language,
      staffReadAt: threads.staffReadAt,
    })
    .from(threads)
    .where(eq(threads.id, id));
  if (!thread) {
    return null;
  }
  const rows: ContactThreadMessage[] = await db
    .select({
      id: messages.id,
      author: messages.author,
      body: messages.body,
      emailSent: messages.emailSent,
      createdAt: messages.createdAt,
    })
    .from(messages)
    .where(eq(messages.threadId, id))
    .orderBy(asc(messages.createdAt));
  return { ...thread, messages: rows };
}

/**
 * Opening a conversation records the newest message Staff saw (the next visit marks
 * only later ones as new) and turns New into Read.
 */
export async function markContactThreadSeen(
  db: Database,
  id: string,
  seenUpTo: Date,
): Promise<void> {
  await db
    .update(threads)
    .set({
      staffReadAt: seenUpTo,
      status: sql`CASE WHEN ${threads.status} = 'new' THEN 'read'::contact_thread_status ELSE ${threads.status} END`,
    })
    .where(eq(threads.id, id));
}

/** Deletes a closed conversation and its messages for good. Open ones must be closed first. */
export async function deleteClosedContactThread(
  db: Database,
  id: string,
): Promise<void> {
  const [row] = await db
    .delete(threads)
    .where(sql`${threads.id} = ${id} AND ${threads.closedAt} IS NOT NULL`)
    .returning({ id: threads.id });
  if (row) return;
  const [exists] = await db
    .select({ id: threads.id })
    .from(threads)
    .where(eq(threads.id, id));
  if (!exists) {
    throw new NotFoundError("Conversation");
  }
  throw new ConflictError(
    "Only closed conversations can be deleted. Close it first, then delete it.",
  );
}

export async function closeContactThread(
  db: Database,
  id: string,
): Promise<void> {
  const [row] = await db
    .update(threads)
    .set({
      closedAt: sql`coalesce(${threads.closedAt}, now())`,
      updatedAt: new Date(),
    })
    .where(eq(threads.id, id))
    .returning({ id: threads.id });
  if (!row) {
    throw new NotFoundError("Conversation");
  }
}

/** Saves the reply; the email is sent after, by sendStaffReplyEmail. */
export async function addStaffReply(
  db: Database,
  params: { threadId: string; staffUserId: string; body: string },
): Promise<{ messageId: string }> {
  const [thread] = await db
    .select({ closedAt: threads.closedAt })
    .from(threads)
    .where(eq(threads.id, params.threadId));
  if (!thread) {
    throw new NotFoundError("Conversation");
  }
  if (thread.closedAt) {
    throw new ConflictError(
      "This conversation is closed, so it can't get new replies. Write to the person by email or phone instead.",
    );
  }
  const [message] = await db
    .insert(messages)
    .values({
      threadId: params.threadId,
      author: "staff",
      body: params.body,
      staffUserId: params.staffUserId,
    })
    .returning({ id: messages.id });
  await db
    .update(threads)
    .set({ status: "replied", staffReadAt: sql`now()`, updatedAt: new Date() })
    .where(eq(threads.id, params.threadId));
  return { messageId: message!.id };
}

/** The newest staff message of a conversation: only its email goes out (see waitForQuiet). */
export async function latestStaffMessageId(
  db: Database,
  threadId: string,
): Promise<string | null> {
  const [row] = await db
    .select({ id: messages.id })
    .from(messages)
    .where(
      sql`${messages.threadId} = ${threadId} AND ${messages.author} = 'staff'`,
    )
    .orderBy(desc(messages.createdAt))
    .limit(1);
  return row?.id ?? null;
}

/** Emails the person the private link for a staff message and records the result. */
export async function sendStaffReplyEmail(
  db: Database,
  messageId: string,
  keys: { resendApiKey?: string; contactLinkKey?: string },
): Promise<EmailResult> {
  const [row] = await db
    .select({
      author: messages.author,
      email: threads.email,
      firstName: threads.firstName,
      tokenEncrypted: threads.tokenEncrypted,
    })
    .from(messages)
    .innerJoin(threads, eq(threads.id, messages.threadId))
    .where(eq(messages.id, messageId));
  if (!row || row.author !== "staff") {
    throw new NotFoundError("Reply");
  }

  let result: EmailResult;
  if (!keys.contactLinkKey) {
    result = {
      sent: false,
      reason:
        "CONTACT_LINK_KEY is not set for the dashboard. Add it in Vercel → Settings → Environment Variables (same value as the landing) and redeploy.",
    };
  } else {
    try {
      const token = decryptContactToken(
        row.tokenEncrypted,
        keys.contactLinkKey,
      );
      result = await sendEmail(
        keys.resendApiKey,
        staffReplyEmail({
          to: row.email,
          firstName: row.firstName,
          url: CONVERSATION_URL + token,
        }),
      );
    } catch (error) {
      result = {
        sent: false,
        reason: error instanceof Error ? error.message : String(error),
      };
    }
  }

  await db
    .update(messages)
    .set({ emailSent: result.sent })
    .where(eq(messages.id, messageId));
  return result;
}
