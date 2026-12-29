import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { hashContactToken } from "@dtm/database/contact-link";
import { getContactConversation } from "@dtm/database/contact-threads";

import ConversationView from "@/components/ContactTest/conversation-view";
import { db } from "@/lib/db";
import { contactTokenSchema } from "@/lib/validation/contact-threads";

/* A private page: never indexed, and the link never leaks to other sites. */
export const metadata: Metadata = {
  title: "Your conversation | DTMones",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/** Read only: link previews (WhatsApp, mail scanners) open it too. */
export default async function Page({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!contactTokenSchema.safeParse(token).success) {
    notFound();
  }

  const conversation = await getContactConversation(
    db,
    hashContactToken(token),
  );
  if (!conversation) {
    notFound();
  }
  // A closed conversation can't be read any more; the link says so instead.
  if (conversation.closed) {
    redirect(`/conversation/closed?lang=${conversation.language}`);
  }

  return <ConversationView token={token} conversation={conversation} />;
}
