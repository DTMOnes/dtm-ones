import type { Metadata } from "next";

import ClosedView from "@/components/ContactTest/closed-view";

export const metadata: Metadata = {
  title: "Conversation closed | DTMones",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const { lang } = await searchParams;
  return <ClosedView initialLang={lang === "es" ? "es" : "en"} />;
}
