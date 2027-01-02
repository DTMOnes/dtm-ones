import { redirect } from "next/navigation";

/* Team notices sent before the Inbox move still link here. */
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/contacts/${encodeURIComponent(id)}`);
}
