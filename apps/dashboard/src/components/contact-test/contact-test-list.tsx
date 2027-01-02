import Link from "next/link";
import {
  ChatsCircleIcon,
  CheckIcon,
  EyeIcon,
  LockSimpleIcon,
} from "@phosphor-icons/react/ssr";

import {
  ListEmpty,
  ListRowChevron,
  ListRowMeta,
  PageHeader,
} from "@/components/page/page-frame";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { cn } from "@/lib/utils";
import type { ContactThreadRow } from "@/types/contact-thread";
import {
  contactRequestMessagePreview,
  contactRequestReasonLabel,
  formatContactRequestDate,
} from "@/utils/contact-request-labels";
import {
  CONTACT_THREAD_FILTERS,
  contactThreadState,
  contactThreadStatusLabel,
  type ContactThreadFilter,
  type ContactThreadState,
} from "@/utils/contact-thread-labels";

/** Conversations / Earlier messages: the two parts of the Inbox. */
export function InboxSections({
  active,
  earlier,
}: {
  active: "conversations" | "earlier";
  earlier: number;
}) {
  const sections = [
    { value: "conversations", label: "Conversations", href: "/contacts" },
    {
      value: "earlier",
      label: earlier > 0 ? `Earlier messages (${earlier})` : "Earlier messages",
      href: "/contacts/earlier",
    },
  ] as const;
  return (
    <nav aria-label="Inbox sections" className="flex gap-6 border-b">
      {sections.map((section) => {
        const current = section.value === active;
        return (
          <Link
            key={section.value}
            href={section.href}
            aria-current={current ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 pb-2.5 text-sm font-medium transition-colors",
              current
                ? "border-primary text-foreground"
                : "text-muted-foreground hover:text-foreground border-transparent",
            )}
          >
            {section.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function ContactTestIntro({ earlier }: { earlier: number }) {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Inbox" />
      <InboxSections active="conversations" earlier={earlier} />
      <div className="bg-muted/45 text-muted-foreground flex flex-col gap-2 rounded-lg px-4 py-3 text-sm">
        <p>
          Messages sent from{" "}
          <span className="text-foreground font-medium">
            dtmones.com/contact
          </span>
          .
        </p>
        <p>
          Write your reply by hand and press Send reply. The person gets an
          email with a private link, reads your reply on dtmones.com and can
          answer there. You&apos;ll get an email when they do. Use Close
          conversation when it&apos;s finished; after that the person can&apos;t
          read or answer it: their link says the conversation is closed. Once
          closed, Delete conversation erases it for good.
        </p>
      </div>
    </div>
  );
}

const STATE_BADGE: Record<
  ContactThreadState,
  { className: string; icon?: React.ReactNode }
> = {
  new: { className: "bg-destructive/10 text-destructive" },
  read: { className: "bg-primary/10 text-primary", icon: <EyeIcon /> },
  replied: { className: "bg-success/10 text-success", icon: <CheckIcon /> },
  closed: {
    className: "bg-muted text-muted-foreground",
    icon: <LockSimpleIcon />,
  },
};

function StatusBadge({ thread }: { thread: ContactThreadRow }) {
  const badge = STATE_BADGE[contactThreadState(thread)];
  return (
    <Badge className={badge.className}>
      {badge.icon}
      {contactThreadStatusLabel(thread)}
    </Badge>
  );
}

/** All · Open · New · Read · Replied · Closed, kept in ?status= so the view can be linked. */
export function ContactTestFilter({
  counts,
  active,
}: {
  counts: Record<ContactThreadFilter | "all", number>;
  active: ContactThreadFilter | undefined;
}) {
  const filters = [
    { value: undefined, label: "All", count: counts.all },
    ...CONTACT_THREAD_FILTERS.map((f) => ({ ...f, count: counts[f.value] })),
  ];
  return (
    <nav aria-label="Filter conversations" className="flex flex-wrap gap-2">
      {filters.map((filter) => {
        const current = filter.value === active;
        return (
          <Link
            key={filter.label}
            href={
              filter.value ? `/contacts?status=${filter.value}` : "/contacts"
            }
            aria-current={current ? "true" : undefined}
            className={buttonVariants({
              variant: current ? "default" : "outline",
            })}
          >
            {filter.label} ({filter.count})
          </Link>
        );
      })}
    </nav>
  );
}

export function ContactTestList({
  threads,
  filtered = false,
}: {
  threads: ContactThreadRow[];
  filtered?: boolean;
}) {
  if (threads.length === 0 && filtered) {
    return (
      <ListEmpty
        icon={ChatsCircleIcon}
        title="No conversations here"
        description="No conversation has this status right now. Choose All to see every one."
      />
    );
  }
  if (threads.length === 0) {
    return (
      <ListEmpty
        icon={ChatsCircleIcon}
        title="No conversations yet"
        description="Messages sent from dtmones.com/contact will show up here."
      />
    );
  }

  return (
    <ItemGroup>
      {threads.map((thread) => {
        const closed = Boolean(thread.closedAt);
        const name = `${thread.firstName} ${thread.lastName}`;
        const last = thread.lastMessage;
        return (
          <Item
            key={thread.id}
            variant="muted"
            asChild
            className={cn(closed && "opacity-60 hover:opacity-80")}
          >
            <Link href={`/contacts/${thread.id}`}>
              <ItemMedia variant="icon">
                {closed ? <LockSimpleIcon /> : <ChatsCircleIcon />}
              </ItemMedia>
              <ItemContent>
                <ItemTitle
                  className={
                    closed ? "text-muted-foreground font-normal" : undefined
                  }
                >
                  {name}
                </ItemTitle>
                <ItemDescription>
                  {thread.email} ·{" "}
                  {formatContactRequestDate(
                    last?.createdAt ?? thread.createdAt,
                  )}
                  {last
                    ? ` - ${last.author === "staff" ? "You: " : ""}${contactRequestMessagePreview(last.body)}`
                    : null}
                </ItemDescription>
              </ItemContent>
              {/* Phones: badges stack and the reason hides (the conversation shows it). */}
              <ItemActions className="max-sm:flex-col max-sm:items-end max-sm:gap-1">
                {thread.autoReplySent === false ? (
                  <Badge variant="destructive">Auto-reply not sent</Badge>
                ) : null}
                <span className="max-sm:hidden">
                  <ListRowMeta>
                    {contactRequestReasonLabel(thread.reason)}
                  </ListRowMeta>
                </span>
                <StatusBadge thread={thread} />
                <span className="max-sm:hidden">
                  <ListRowChevron />
                </span>
              </ItemActions>
            </Link>
          </Item>
        );
      })}
    </ItemGroup>
  );
}
