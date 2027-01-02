import type { Metadata } from "next";

import ContactTestView from "@/components/ContactTest/contact-test-view";

export const metadata: Metadata = {
  title: "Contact | DTMones",
  description:
    "Reach out to DTMones about basketball careers and opportunities.",
};

export default function ContactPage() {
  return <ContactTestView />;
}
