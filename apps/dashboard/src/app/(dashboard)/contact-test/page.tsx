import { redirect } from "next/navigation";

/* Contact Test became the Inbox; old links land there. */
export default function Page() {
  redirect("/contacts");
}
