import type { ContactRequestReason } from "@/types/contact-request";

export type ContactThreadStatus = "new" | "read" | "replied";

export type ContactThreadMessage = {
  id: string;
  author: "person" | "staff";
  body: string;
  /** Staff messages: whether the email went out; null while sending. */
  emailSent: boolean | null;
  createdAt: Date;
};

export type ContactThreadRow = {
  id: string;
  reason: ContactRequestReason;
  firstName: string;
  lastName: string;
  email: string;
  status: ContactThreadStatus;
  autoReplySent: boolean | null;
  closedAt: Date | null;
  createdAt: Date;
  lastMessage: Pick<
    ContactThreadMessage,
    "author" | "body" | "createdAt"
  > | null;
};

export type ContactThread = Omit<ContactThreadRow, "lastMessage"> & {
  phone: string;
  language: "en" | "es";
  /** When Staff last opened it before this visit; the person's later messages are new. */
  staffReadAt: Date | null;
  messages: ContactThreadMessage[];
};
