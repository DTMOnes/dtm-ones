"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { LockSimpleIcon } from "@phosphor-icons/react";
import { useAction } from "next-safe-action/hooks";
import { toast } from "sonner";

import { closeContactThreadAction } from "@/actions/contact-test/closeContactThread";
import { resendContactThreadEmailAction } from "@/actions/contact-test/resendContactThreadEmail";
import { sendContactThreadReplyAction } from "@/actions/contact-test/sendContactThreadReply";
import { ContactRequestField } from "@/components/contacts/contact-request-field";
import { PageHeader } from "@/components/page/page-frame";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { STAFF_REPLY_MAX } from "@/lib/validation/contact-threads";
import type { ContactThread } from "@/types/contact-thread";
import { contactRequestReasonLabel } from "@/utils/contact-request-labels";
import {
  contactThreadStatusLabel,
  formatContactThreadTime,
} from "@/utils/contact-thread-labels";

const noSubscribe = () => () => {};

/** Rendered in the browser so each Staff member sees their own time zone. */
function LocalTime({ value }: { value: Date | string }) {
  const iso = new Date(value).toISOString();
  const text = useSyncExternalStore(
    noSubscribe,
    () => formatContactThreadTime(iso),
    () => "",
  );
  return <time dateTime={iso}>{text}</time>;
}

export function ContactThreadView({ thread }: { thread: ContactThread }) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [closeOpen, setCloseOpen] = useState(false);
  const name = `${thread.firstName} ${thread.lastName}`;
  const closed = thread.closedAt !== null;

  const showError = ({
    error,
  }: {
    error: { serverError?: { message: string }; validationErrors?: unknown };
  }) => {
    toast.error(
      error.serverError?.message ??
        "The reply is not valid: write between 1 and 5,000 characters.",
    );
  };

  const send = useAction(sendContactThreadReplyAction, {
    onSuccess: ({ data }) => {
      setBody("");
      if (!data) return;
      if (data.email.sent) {
        toast.success(
          `Reply sent. ${thread.firstName} got an email with the link.`,
        );
      } else {
        toast.error(
          `Reply saved, but the email was not sent: ${data.email.reason} Use Send email again.`,
          { duration: 15_000 },
        );
      }
      router.refresh();
    },
    onError: showError,
  });

  const resend = useAction(resendContactThreadEmailAction, {
    onSuccess: () => {
      toast.success("Email sent with the private link.");
      router.refresh();
    },
    onError: (args) => {
      showError(args);
      router.refresh();
    },
  });

  const close = useAction(closeContactThreadAction, {
    onSuccess: () => {
      toast.success("Conversation closed.");
      setCloseOpen(false);
      router.refresh();
    },
    onError: showError,
  });

  return (
    <div className="flex w-full max-w-3xl flex-col gap-8">
      <PageHeader
        title={name}
        status={contactThreadStatusLabel(thread)}
        backHref="/contact-test"
        backLabel="Contact Test"
        actions={
          closed ? null : (
            <AlertDialog
              open={closeOpen}
              onOpenChange={(next) => !close.isExecuting && setCloseOpen(next)}
            >
              <AlertDialogTrigger asChild>
                <Button type="button" variant="destructive" size="sm">
                  <LockSimpleIcon data-icon="inline-start" />
                  Close conversation
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Close conversation</AlertDialogTitle>
                  <AlertDialogDescription>
                    {name} won&apos;t be able to read or answer it any more:
                    their link will say the conversation is closed. You
                    can&apos;t reopen it.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel type="button" disabled={close.isExecuting}>
                    Keep it open
                  </AlertDialogCancel>
                  <Button
                    type="button"
                    disabled={close.isExecuting}
                    onClick={() => close.execute({ threadId: thread.id })}
                  >
                    Close conversation
                  </Button>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )
        }
      />

      {/* Contact details in a tinted panel, apart from the chat below. */}
      <div className="bg-muted border-primary grid grid-cols-1 gap-4 border-l-[3px] px-6 py-5 sm:grid-cols-2">
        <ContactRequestField label="Reason">
          <p className="text-sm">{contactRequestReasonLabel(thread.reason)}</p>
        </ContactRequestField>
        <ContactRequestField label="Writes in">
          <p className="text-sm">
            {thread.language === "es" ? "Español" : "English"}
          </p>
        </ContactRequestField>
        <ContactRequestField label="Email">
          <p className="truncate text-sm">{thread.email}</p>
        </ContactRequestField>
        <ContactRequestField label="Phone">
          <p className="truncate text-sm">{thread.phone}</p>
        </ContactRequestField>
        <ContactRequestField label="Auto-reply">
          <p
            className={cn(
              "text-sm",
              thread.autoReplySent === false && "text-destructive",
            )}
          >
            {thread.autoReplySent === false
              ? "Auto-reply not sent: the email service failed. The person still saw their private link on the page."
              : thread.autoReplySent
                ? "Sent"
                : "Not reported yet"}
          </p>
        </ContactRequestField>
      </div>

      <h2 className="text-muted-foreground -mb-4 text-xs font-bold tracking-[0.14em] uppercase">
        Conversation
      </h2>
      <ol className="flex flex-col gap-3">
        {thread.messages.map((message) => {
          const staff = message.author === "staff";
          return (
            <li
              key={message.id}
              className={cn(
                "flex max-w-[85%] flex-col gap-1 rounded-lg px-4 py-3",
                staff ? "bg-primary/10 self-end" : "bg-muted/60 self-start",
              )}
            >
              <p className="text-muted-foreground text-xs font-medium">
                {staff ? "DTM" : thread.firstName} ·{" "}
                <LocalTime value={message.createdAt} />
              </p>
              <p className="text-sm break-words whitespace-pre-wrap">
                {message.body}
              </p>
              {staff && message.emailSent === false ? (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-destructive text-xs font-medium">
                    Email not sent
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    disabled={resend.isExecuting}
                    onClick={() => resend.execute({ messageId: message.id })}
                  >
                    Send email again
                  </Button>
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>

      {closed ? (
        <p className="text-muted-foreground bg-muted/45 rounded-lg px-4 py-3 text-sm">
          Closed on <LocalTime value={thread.closedAt!} />. {thread.firstName}{" "}
          can no longer read or answer it; their link says it&apos;s closed.
        </p>
      ) : (
        <form
          className="flex flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (send.isExecuting) return;
            send.execute({ threadId: thread.id, body });
          }}
        >
          <label htmlFor="reply" className="text-sm font-medium">
            Reply
          </label>
          <Textarea
            id="reply"
            value={body}
            maxLength={STAFF_REPLY_MAX}
            onChange={(event) => setBody(event.target.value)}
            placeholder={`Write to ${thread.firstName}…`}
            className="min-h-32"
            disabled={send.isExecuting}
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground text-xs">
              {body.length.toLocaleString("en")} /{" "}
              {STAFF_REPLY_MAX.toLocaleString("en")}
            </span>
            <Button
              type="submit"
              disabled={send.isExecuting || body.trim().length === 0}
            >
              {send.isExecuting ? "Sending…" : "Send reply"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
