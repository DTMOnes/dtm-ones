import Link from "next/link";
import { ChatsCircleIcon } from "@phosphor-icons/react/ssr";

import {
  ListEmpty,
  ListRowChevron,
  ListRowMeta,
  PageHeader,
} from "@/components/page/page-frame";
import { Badge } from "@/components/ui/badge";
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
import { contactThreadStatusLabel } from "@/utils/contact-thread-labels";

export function ContactTestIntro() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Contact Test" status="In testing" />
      <div className="bg-muted/45 text-muted-foreground flex flex-col gap-2 rounded-lg px-4 py-3 text-sm">
        <p>
          Messages sent from the hidden page{" "}
          <span className="text-foreground font-medium">
            dtmones.com/contact-test-2
          </span>
          . It isn&apos;t linked anywhere on the public site, so only people
          with the direct link can open it.
        </p>
        <p>
          Write your reply by hand and press Send reply. The person gets an
          email with a private link, reads your reply on dtmones.com and can
          answer there. You&apos;ll get an email when they do. Use Close
          conversation when it&apos;s finished; the person can still read it but
          can&apos;t reply.
        </p>
      </div>
    </div>
  );
}

export function ContactTestList({ threads }: { threads: ContactThreadRow[] }) {
  if (threads.length === 0) {
    return (
      <ListEmpty
        icon={ChatsCircleIcon}
        title="No conversations yet"
        description="Messages sent from dtmones.com/contact-test-2 will show up here."
      />
    );
  }

  return (
    <ItemGroup>
      {threads.map((thread) => {
        const isNew = thread.status === "new" && !thread.closedAt;
        const name = `${thread.firstName} ${thread.lastName}`;
        const last = thread.lastMessage;
        return (
          <Item
            key={thread.id}
            variant="muted"
            asChild
            className={cn(!isNew && "opacity-60 hover:opacity-80")}
          >
            <Link href={`/contact-test/${thread.id}`}>
              <ItemMedia variant="icon" className="relative">
                <ChatsCircleIcon />
                {isNew ? (
                  <span
                    aria-hidden
                    className="bg-destructive ring-card absolute -top-1 -right-1 size-2.5 rounded-full ring-2"
                  />
                ) : null}
              </ItemMedia>
              <ItemContent>
                <ItemTitle
                  className={
                    isNew ? undefined : "text-muted-foreground font-normal"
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
              <ItemActions>
                {thread.autoReplySent === false ? (
                  <Badge variant="destructive">Auto-reply not sent</Badge>
                ) : null}
                <ListRowMeta>
                  {contactRequestReasonLabel(thread.reason)} ·{" "}
                  {contactThreadStatusLabel(thread)}
                </ListRowMeta>
                <ListRowChevron />
              </ItemActions>
            </Link>
          </Item>
        );
      })}
    </ItemGroup>
  );
}
