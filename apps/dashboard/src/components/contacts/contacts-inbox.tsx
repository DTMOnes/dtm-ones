"use client";

import { useOptimistic, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { EnvelopeSimpleIcon } from "@phosphor-icons/react";
import { useAction } from "next-safe-action/hooks";
import { toast } from "sonner";

import { markContactRequestReadAction } from "@/actions/contacts/markContactRequestRead";
import { InboxSections } from "@/components/contact-test/contact-test-list";
import { ContactRequestCard } from "@/components/contacts/contact-request-card";
import { ContactRequestDialog } from "@/components/contacts/contact-request-dialog";
import { ContactRequestFilter } from "@/components/contacts/contact-request-filter";
import { ListEmpty, PageHeader } from "@/components/page/page-frame";
import { ItemGroup } from "@/components/ui/item";
import type {
  ContactRequest,
  ContactsInboxFilter,
} from "@/types/contact-request";
import {
  inboxFilterCounts,
  isContactsInboxFilter,
  visibleInboxRequests,
} from "@/utils/contacts-inbox";

type ContactsInboxProps = {
  requests: ContactRequest[];
};

const EMPTY_COPY: Record<
  ContactsInboxFilter,
  { title: string; description: string }
> = {
  active: {
    title: "No active contact requests",
    description:
      "New and read messages appear here. Check Archived to see older requests.",
  },
  new: {
    title: "No new contact requests",
    description: "Incoming messages from the public form will show up here.",
  },
  read: {
    title: "No read contact requests",
    description: "Requests you open move here until they are archived.",
  },
  archived: {
    title: "No archived contact requests",
    description: "Archived messages are kept here until you delete them.",
  },
};

export function ContactsInbox({ requests }: ContactsInboxProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();
  const { executeAsync: markRead } = useAction(markContactRequestReadAction, {
    onError: ({ error }) => {
      if (error.serverError) {
        toast.error(error.serverError.message);
      }
    },
  });

  const rawFilter = searchParams.get("filter");
  const filter: ContactsInboxFilter =
    rawFilter !== null && isContactsInboxFilter(rawFilter)
      ? rawFilter
      : "active";

  const [optimisticRequests, setOptimisticStatus] = useOptimistic(
    requests,
    (
      current: ContactRequest[],
      update: { id: string; status: "read" },
    ): ContactRequest[] =>
      current.map((row) =>
        row.id === update.id ? { ...row, status: update.status } : row,
      ),
  );

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [displayRequest, setDisplayRequest] = useState<ContactRequest | null>(
    null,
  );

  const counts = inboxFilterCounts(optimisticRequests);
  const visibleRequests = visibleInboxRequests(optimisticRequests, filter);

  const selectedRequest =
    selectedId === null
      ? null
      : (optimisticRequests.find((request) => request.id === selectedId) ??
        null);

  if (selectedRequest !== null) {
    if (
      displayRequest === null ||
      displayRequest.id !== selectedRequest.id ||
      displayRequest.status !== selectedRequest.status
    ) {
      setDisplayRequest(selectedRequest);
    }
  }

  const empty = EMPTY_COPY[filter];

  function setFilter(next: ContactsInboxFilter): void {
    const params = new URLSearchParams(searchParams.toString());

    if (next === "active") {
      params.delete("filter");
    } else {
      params.set("filter", next);
    }

    const query = params.toString();
    router.replace(query.length > 0 ? `${pathname}?${query}` : pathname);
  }

  function openRequest(request: ContactRequest): void {
    setSelectedId(request.id);

    if (request.status !== "new") {
      return;
    }

    startTransition(async () => {
      setOptimisticStatus({ id: request.id, status: "read" });

      const result = await markRead({ id: request.id });
      if (result?.data?.ok) {
        router.refresh();
      }
    });
  }

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col gap-8">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-4">
          <PageHeader title="Inbox" />
          <InboxSections active="earlier" earlier={requests.length} />
          <p className="bg-muted/45 text-muted-foreground rounded-lg px-4 py-3 text-sm">
            Messages sent with the previous contact form, before conversations.
            They&apos;re kept here to read; answer them by email or phone.
          </p>
        </div>
        <ContactRequestFilter
          value={filter}
          counts={counts}
          onChange={setFilter}
        />
      </div>

      {visibleRequests.length === 0 ? (
        <ListEmpty
          icon={EnvelopeSimpleIcon}
          title={empty.title}
          description={empty.description}
        />
      ) : (
        <ItemGroup>
          {visibleRequests.map((request) => (
            <ContactRequestCard
              key={request.id}
              request={request}
              onOpen={openRequest}
            />
          ))}
        </ItemGroup>
      )}

      <ContactRequestDialog
        request={displayRequest}
        open={selectedId !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedId(null);
          }
        }}
      />
    </div>
  );
}
