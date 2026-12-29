import { notFound } from "next/navigation";
import { z } from "zod";

import { AutoRefresh } from "@/components/contact-test/auto-refresh";
import { ContactThreadView } from "@/components/contact-test/contact-thread-view";
import { PageShell } from "@/components/page/page-frame";
import { db } from "@/lib/db";
import {
  getContactThread,
  markContactThreadRead,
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
  if (thread.status === "new") {
    await markContactThreadRead(db, id);
    thread.status = "read";
  }

  return (
    <PageShell>
      <AutoRefresh />
      <ContactThreadView thread={thread} />
    </PageShell>
  );
}
