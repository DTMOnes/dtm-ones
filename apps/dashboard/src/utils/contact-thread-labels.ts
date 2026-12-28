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

/** In the viewer's own time zone, with its short name (e.g. GMT-3): format it in the browser. */
export function formatContactThreadTime(date: Date | string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(new Date(date));
}
