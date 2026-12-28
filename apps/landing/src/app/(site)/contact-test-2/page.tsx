import type { Metadata } from "next";

import ContactTestView from "@/components/ContactTest/contact-test-view";

/* Hidden test of the new contact flow: reached only by its direct link. */
export const metadata: Metadata = {
  title: "Contact | DTMones",
  description:
    "Reach out to DTMones about basketball careers and opportunities.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <ContactTestView />;
}
