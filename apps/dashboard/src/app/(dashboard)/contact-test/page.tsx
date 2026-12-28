import {
  ContactTestIntro,
  ContactTestList,
} from "@/components/contact-test/contact-test-list";
import { PageShell } from "@/components/page/page-frame";
import { db } from "@/lib/db";
import { listContactThreads } from "@/utils/contact-threads";

export default async function Page() {
  const threads = await listContactThreads(db);

  return (
    <PageShell>
      <ContactTestIntro />
      <ContactTestList threads={threads} />
    </PageShell>
  );
}
