"use client";

import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { linkParts } from "@dtm/database/allowed-links";
import {
  ArrowLeftIcon,
  CaretDownIcon,
  LockSimpleIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { useAction } from "next-safe-action/hooks";
import { toast } from "sonner";

import { closeContactThreadAction } from "@/actions/contact-test/closeContactThread";
import { deleteContactThreadAction } from "@/actions/contact-test/deleteContactThread";
import { resendContactThreadEmailAction } from "@/actions/contact-test/resendContactThreadEmail";
import { sendContactThreadReplyAction } from "@/actions/contact-test/sendContactThreadReply";
import { ContactRequestField } from "@/components/contacts/contact-request-field";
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

/** Links from the allowed sites, written with https:// or www., open in a new tab. */
function MessageText({ text }: { text: string }) {
  return linkParts(text).map((part, index) =>
    part.href ? (
      <a
        key={index}
        href={part.href}
        target="_blank"
        rel="noopener noreferrer nofollow"
        className="text-primary font-medium break-all underline underline-offset-2"
      >
        {part.text}
      </a>
    ) : (
      part.text
    ),
  );
}

let stopEase: (() => void) | null = null;

/**
 * Scrolls the page with an ease-out curve (fast, then settling) to target(), read on
 * every frame so a message arriving meanwhile still ends at the real bottom. Instant
 * with reduced motion; the reader's wheel, keys or touch stop it; a second call
 * replaces the first.
 */
function easeScrollTo(target: () => number) {
  stopEase?.();
  const from = window.scrollY;
  const distance = Math.abs(target() - from);
  if (
    distance < 2 ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    window.scrollTo(0, target());
    return;
  }
  const duration = Math.min(900, 450 + distance / 8);
  const listeners = new AbortController();
  let frame = 0;
  const stop = () => {
    cancelAnimationFrame(frame);
    listeners.abort();
    if (stopEase === stop) stopEase = null;
  };
  stopEase = stop;
  let started = 0;
  const step = (now: number) => {
    if (!started) {
      started = now;
      // Added on the first frame, so the click that started it doesn't stop it.
      for (const name of ["wheel", "touchstart", "keydown", "pointerdown"]) {
        window.addEventListener(name, stop, {
          passive: true,
          signal: listeners.signal,
        });
      }
    }
    const t = Math.min(1, (now - started) / duration);
    window.scrollTo(0, from + (target() - from) * (1 - (1 - t) ** 3));
    if (t < 1) frame = requestAnimationFrame(step);
    else stop();
  };
  frame = requestAnimationFrame(step);
}

const PAGE_SIZE = 20;
/** Messages left below the screen before the "go to the end" button shows. */
const JUMP_AFTER = 15;

/**
 * Opens at the newest message and shows the last 20; "Load more" adds 20
 * more above without moving what is on screen. New messages scroll into view only when
 * the reader is already at the end, so reading older ones isn't interrupted.
 */
function useChatScroll(count: number, firstNew: number | null | undefined) {
  const [start, setStart] = useState(() => Math.max(0, count - PAGE_SIZE));
  const endRef = useRef<HTMLDivElement>(null);
  const atEnd = useRef(true);
  const shown = useRef(count);
  const heightBefore = useRef<number | null>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const [farUp, setFarUp] = useState(false);
  // Braces: newer browsers return a Promise from scrollIntoView, which an effect must not.
  const toEnd = () => {
    endRef.current?.scrollIntoView({ block: "end" });
  };

  useEffect(() => {
    const onScroll = () => {
      const end = endRef.current?.getBoundingClientRect().bottom ?? 0;
      atEnd.current = end <= window.innerHeight + 160;
      const below = [...(listRef.current?.children ?? [])].filter(
        (li) => li.getBoundingClientRect().top > window.innerHeight,
      ).length;
      setFarUp(below >= JUMP_AFTER);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Opens at the "new messages" line, or else at the newest message. firstNew is
  // undefined until known (the landing reads it from the browser after hydrating).
  const opened = useRef(false);
  useLayoutEffect(() => {
    if (opened.current || firstNew === undefined) return;
    opened.current = true;
    const line = listRef.current?.querySelector("[data-new-line]");
    if (line) line.scrollIntoView({ block: "start" });
    else toEnd();
  }, [firstNew]);

  useLayoutEffect(() => {
    if (count > shown.current && atEnd.current) toEnd();
    shown.current = count;
  }, [count]);

  useLayoutEffect(() => {
    if (heightBefore.current === null) return;
    const root = document.documentElement;
    window.scrollBy(0, root.scrollHeight - heightBefore.current);
    heightBefore.current = null;
  }, [start]);

  return {
    start,
    endRef,
    listRef,
    farUp,
    jumpToEnd: () => {
      atEnd.current = true;
      // Where the end of the chat meets the bottom of the screen, within the page.
      easeScrollTo(() => {
        const end = endRef.current?.getBoundingClientRect().bottom ?? 0;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        return Math.min(max, window.scrollY + end - window.innerHeight);
      });
    },
    loadEarlier: () => {
      heightBefore.current = document.documentElement.scrollHeight;
      setStart((s) => Math.max(0, s - PAGE_SIZE));
    },
    /** After sending: follow the conversation to the new message. */
    followEnd: () => {
      atEnd.current = true;
    },
  };
}

export function ContactThreadView({ thread }: { thread: ContactThread }) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [closeOpen, setCloseOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const name = `${thread.firstName} ${thread.lastName}`;
  const closed = thread.closedAt !== null;
  // The person's messages from readFrom on are new: those after Staff last opened the
  // conversation (kept while it stays open). Sending a reply marks them read.
  const [readFrom, setReadFrom] = useState(() => {
    const readAt = thread.staffReadAt
      ? new Date(thread.staffReadAt).getTime()
      : -Infinity;
    const index = thread.messages.findIndex(
      (m) => new Date(m.createdAt).getTime() > readAt,
    );
    return index < 0 ? thread.messages.length : index;
  });
  const isNew = (m: { author: string }, index: number) =>
    index >= readFrom && m.author === "person";
  const firstNew = thread.messages.findIndex(isNew);
  const newCount = thread.messages.filter(isNew).length;
  const { start, endRef, listRef, farUp, jumpToEnd, loadEarlier, followEnd } =
    useChatScroll(thread.messages.length, firstNew < 0 ? null : firstNew);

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
    // The reply showing up in the chat is the confirmation. Its email goes 15 s later;
    // if it fails, the reply shows "Email not sent" on the next refresh.
    onSuccess: () => {
      setBody("");
      setReadFrom(thread.messages.length);
      followEnd();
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

  const remove = useAction(deleteContactThreadAction, {
    onSuccess: () => {
      toast.success("Conversation deleted.");
      router.replace("/contact-test");
    },
    onError: showError,
  });

  // Round button above the reply box when the reader is far up the chat.
  const jumpButton = farUp ? (
    <Button
      type="button"
      size="icon"
      aria-label="Go to the latest message"
      onClick={jumpToEnd}
      className="absolute right-6 bottom-full mb-3 size-11 rounded-full shadow-lg md:right-10"
    >
      <CaretDownIcon weight="bold" />
      {newCount > 0 ? (
        <span className="bg-destructive absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full text-[11px] font-bold text-white">
          {newCount}
        </span>
      ) : null}
    </Button>
  ) : null;

  return (
    <div className="flex w-full max-w-3xl flex-col gap-8 wrap-anywhere">
      {/* Stays at the top while scrolling the chat. */}
      <header className="bg-background sticky top-0 z-20 -mx-6 -mt-6 flex flex-col gap-2 border-b px-6 pt-4 pb-3 md:-mx-10 md:-mt-10 md:px-10 md:pt-6">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="text-muted-foreground -ml-2 w-fit"
        >
          <Link href="/contact-test">
            <ArrowLeftIcon />
            Contact Test
          </Link>
        </Button>
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-baseline gap-2">
            <h1 className="truncate text-2xl font-semibold tracking-tight">
              {name}
            </h1>
            <span className="text-muted-foreground shrink-0 text-sm font-medium">
              {contactThreadStatusLabel(thread)}
            </span>
          </div>
          {closed ? (
            <AlertDialog
              open={deleteOpen}
              onOpenChange={(next) =>
                !remove.isExecuting && setDeleteOpen(next)
              }
            >
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="shrink-0"
                >
                  <TrashIcon data-icon="inline-start" />
                  <span className="sm:hidden">Delete</span>
                  <span className="hidden sm:inline">Delete conversation</span>
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete conversation</AlertDialogTitle>
                  <AlertDialogDescription>
                    The conversation with {name}, their contact details and
                    every message are deleted for good. It can&apos;t be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel
                    type="button"
                    disabled={remove.isExecuting}
                  >
                    Keep it
                  </AlertDialogCancel>
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={remove.isExecuting}
                    onClick={() => remove.execute({ threadId: thread.id })}
                  >
                    Delete for good
                  </Button>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : (
            <AlertDialog
              open={closeOpen}
              onOpenChange={(next) => !close.isExecuting && setCloseOpen(next)}
            >
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="shrink-0"
                >
                  <LockSimpleIcon data-icon="inline-start" />
                  <span className="sm:hidden">Close</span>
                  <span className="hidden sm:inline">Close conversation</span>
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
          )}
        </div>
      </header>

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
      <ol ref={listRef} className="flex flex-col gap-3">
        {start > 0 ? (
          <li className="self-center">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={loadEarlier}
            >
              Load more ({start})
            </Button>
          </li>
        ) : null}
        {thread.messages.slice(start).map((message, index) => {
          const staff = message.author === "staff";
          return (
            <Fragment key={message.id}>
              {start + index === firstNew ? (
                <li
                  data-new-line
                  className="text-destructive flex scroll-mt-36 items-center gap-3 py-1 text-xs font-bold tracking-[0.14em] uppercase"
                >
                  <span className="bg-destructive/60 h-px flex-1" />
                  {newCount === 1
                    ? "1 new message"
                    : `${newCount} new messages`}
                  <span className="bg-destructive/60 h-px flex-1" />
                </li>
              ) : null}
              <li
                className={cn(
                  "flex max-w-[85%] flex-col gap-1 rounded-lg px-4 py-3",
                  staff ? "bg-primary/10 self-end" : "bg-muted/60 self-start",
                )}
              >
                <p className="text-muted-foreground text-xs font-medium">
                  {staff ? "DTMones" : thread.firstName} ·{" "}
                  <LocalTime value={message.createdAt} />
                </p>
                <p className="text-sm whitespace-pre-wrap">
                  <MessageText text={message.body} />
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
            </Fragment>
          );
        })}
      </ol>

      {closed ? (
        // Opaque bar like the reply box, so the chat doesn't show through it.
        <div className="bg-background sticky bottom-0 z-10 -mx-6 border-t px-6 pt-3 pb-4 md:-mx-10 md:px-10">
          {jumpButton}
          <p className="text-muted-foreground bg-muted/45 rounded-lg px-4 py-3 text-sm">
            Closed on <LocalTime value={thread.closedAt!} />. {thread.firstName}{" "}
            can no longer read or answer it; their link says it&apos;s closed.
          </p>
        </div>
      ) : (
        <form
          // Stays at the bottom while scrolling up through the chat.
          className="bg-background sticky bottom-0 z-10 -mx-6 flex flex-col gap-2 border-t px-6 pt-3 pb-4 md:-mx-10 md:px-10"
          onSubmit={(event) => {
            event.preventDefault();
            if (send.isExecuting) return;
            send.execute({ threadId: thread.id, body });
          }}
        >
          {jumpButton}
          <label htmlFor="reply" className="text-sm font-medium">
            Reply
          </label>
          <Textarea
            id="reply"
            value={body}
            maxLength={STAFF_REPLY_MAX}
            onChange={(event) => setBody(event.target.value)}
            placeholder={`Write to ${thread.firstName}…`}
            className="max-h-48 min-h-20"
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
      <div ref={endRef} aria-hidden className="-mt-8" />
    </div>
  );
}
