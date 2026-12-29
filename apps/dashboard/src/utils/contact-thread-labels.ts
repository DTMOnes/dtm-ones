import type { ContactThreadStatus } from "@/types/contact-thread";

export type ContactThreadState = "new" | "read" | "replied" | "closed";

/** Closed wins over the reply status. */
export function contactThreadState(thread: {
  status: ContactThreadStatus;
  closedAt: Date | null;
}): ContactThreadState {
  return thread.closedAt ? "closed" : thread.status;
}

const STATE_LABELS: Record<ContactThreadState, string> = {
  new: "New",
  read: "Read",
  replied: "Replied",
  closed: "Closed",
};

export function contactThreadStatusLabel(thread: {
  status: ContactThreadStatus;
  closedAt: Date | null;
}): string {
  return STATE_LABELS[contactThreadState(thread)];
}

/** The list filter: Open is every conversation that isn't closed. */
export const CONTACT_THREAD_FILTERS = [
  { value: "open", label: "Open" },
  { value: "new", label: "New" },
  { value: "read", label: "Read" },
  { value: "replied", label: "Replied" },
  { value: "closed", label: "Closed" },
] as const;

export type ContactThreadFilter =
  (typeof CONTACT_THREAD_FILTERS)[number]["value"];

export function matchesContactThreadFilter(
  state: ContactThreadState,
  filter: ContactThreadFilter | undefined,
): boolean {
  if (!filter) return true;
  return filter === "open" ? state !== "closed" : state === filter;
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
