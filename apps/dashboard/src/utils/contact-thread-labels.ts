import type { ContactThreadStatus } from "@/types/contact-thread";

export function contactThreadStatusLabel(thread: {
  status: ContactThreadStatus;
  closedAt: Date | null;
}): string {
  if (thread.closedAt) {
    return "Closed";
  }
  if (thread.status === "new") {
    return "New";
  }
  return thread.status === "read" ? "Read" : "Replied";
}

export function formatContactThreadTime(date: Date | string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Argentina/Buenos_Aires",
  }).format(new Date(date));
}
