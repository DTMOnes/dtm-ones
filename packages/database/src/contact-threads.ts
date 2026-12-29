import { sql } from "drizzle-orm";

import type { Database } from "./db";

/*
 * The landing's only way into Contact Test: the SECURITY DEFINER functions of
 * migrations/0020_contact_threads.sql (its role has no table grant there).
 * Every call finds the conversation by the SHA-256 of its private link.
 */

export type ContactConversation = {
  firstName: string;
  language: "en" | "es";
  closed: boolean;
  messages: { author: "person" | "staff"; body: string; createdAt: string }[];
};

export type ContactReplyResult =
  | { status: "ok"; threadId: string; firstName: string; lastName: string }
  | { status: "not_found" | "closed" | "invalid" | "limit" };

export async function createContactThread(
  db: Database,
  input: {
    reason: "seeking_representation" | "looking_for_a_player";
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    language: "en" | "es";
    message: string;
    tokenHash: string;
    tokenEncrypted: string;
  },
): Promise<void> {
  await db.execute(
    sql`select contact_thread_create(${input.reason}::contact_request_reason, ${input.firstName}, ${input.lastName}, ${input.email}, ${input.phone}, ${input.language}::contact_thread_language, ${input.message}, ${input.tokenHash}, ${input.tokenEncrypted})`,
  );
}

export async function setContactThreadAutoReply(
  db: Database,
  tokenHash: string,
  sent: boolean,
): Promise<void> {
  await db.execute(
    sql`select contact_thread_set_auto_reply(${tokenHash}, ${sent})`,
  );
}

export async function getContactConversation(
  db: Database,
  tokenHash: string,
): Promise<ContactConversation | null> {
  const { rows } = await db.execute<{
    conversation: ContactConversation | null;
  }>(sql`select contact_thread_get(${tokenHash}) as conversation`);
  return rows[0]?.conversation ?? null;
}

export async function replyToContactThread(
  db: Database,
  tokenHash: string,
  body: string,
): Promise<ContactReplyResult> {
  const { rows } = await db.execute<{ result: ContactReplyResult }>(
    sql`select contact_thread_reply(${tokenHash}, ${body}) as result`,
  );
  return rows[0]?.result ?? { status: "not_found" };
}
