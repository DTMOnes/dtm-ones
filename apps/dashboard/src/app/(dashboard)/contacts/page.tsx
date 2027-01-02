import {
  ContactTestFilter,
  ContactTestIntro,
  ContactTestList,
} from "@/components/contact-test/contact-test-list";
import { AutoRefresh } from "@/components/contact-test/auto-refresh";
import { PageShell } from "@/components/page/page-frame";
import { eq } from "drizzle-orm";
import { schema } from "@dtm/database";

import { db } from "@/lib/db";
import {
  CONTACT_THREAD_FILTERS,
  contactThreadState,
  matchesContactThreadFilter,
  type ContactThreadFilter,
} from "@/utils/contact-thread-labels";
import { listContactThreads } from "@/utils/contact-threads";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const filter = CONTACT_THREAD_FILTERS.find((f) => f.value === status)?.value;
  const [threads, earlier] = await Promise.all([
    listContactThreads(db),
    // Earlier messages shows a number only while some are unread.
    db.$count(schema.contactRequests, eq(schema.contactRequests.status, "new")),
  ]);
  const states = threads.map(contactThreadState);

  const counts = { all: threads.length } as Record<
    ContactThreadFilter | "all",
    number
  >;
  for (const f of CONTACT_THREAD_FILTERS) {
    counts[f.value] = states.filter((s) =>
      matchesContactThreadFilter(s, f.value),
    ).length;
  }

  return (
    <PageShell>
      <AutoRefresh />
      <ContactTestIntro earlier={earlier} />
      <ContactTestFilter counts={counts} active={filter} />
      <ContactTestList
        threads={threads.filter((_, i) =>
          matchesContactThreadFilter(states[i], filter),
        )}
        filtered={Boolean(filter)}
      />
    </PageShell>
  );
}
