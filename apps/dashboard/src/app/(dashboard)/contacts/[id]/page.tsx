import { notFound } from "next/navigation";
import { z } from "zod";

import { AutoRefresh } from "@/components/contact-test/auto-refresh";
import { ContactThreadView } from "@/components/contact-test/contact-thread-view";
import { PageShell } from "@/components/page/page-frame";
import { db } from "@/lib/db";
import {
  getContactThread,
  markContactThreadSeen,
} from "@/utils/contact-threads";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) {
    notFound();
  }

  const thread = await getContactThread(db, id);
  if (!thread) {
    notFound();
  }
  // thread keeps the previous visit's time, so this visit still marks what's new.
  await markContactThreadSeen(
    db,
    id,
    thread.messages.at(-1)?.createdAt ?? thread.createdAt,
  );
  if (thread.status === "new") {
    thread.status = "read";
  }

  return (
    <PageShell>
      <AutoRefresh />
      <ContactThreadView thread={thread} />
    </PageShell>
  );
}
