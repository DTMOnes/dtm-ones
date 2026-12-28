"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useAction } from "next-safe-action/hooks";
import type { ContactConversation as Conversation } from "@dtm/database/contact-threads";

import { replyContactThreadAction } from "@/actions/contact-threads";
import { ArrowRightIcon } from "@/components/icons";
import { REPLY_MAX } from "@/lib/validation/contact-threads";

import extra from "./styles.module.scss";

const noSubscribe = () => () => {};

/** The viewer's own time zone, so it renders in the browser only. */
function LocalTime({ value }: { value: string }) {
  const text = useSyncExternalStore(
    noSubscribe,
    () =>
      new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        timeZoneName: "short",
      }).format(new Date(value)),
    () => "",
  );
  return <time dateTime={value}>{text}</time>;
}

export default function ConversationView({
  token,
  conversation,
}: {
  token: string;
  conversation: Conversation;
}) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { messages, closed } = conversation;

  // Same rule as the database: 20 messages in a row, then wait for DTMones.
  const lastStaff = messages.findLastIndex((m) => m.author === "staff");
  const inARow = messages.length - 1 - lastStaff;
  const atLimit = inARow >= 20;
  const answered = lastStaff >= 0;

  const send = useAction(replyContactThreadAction, {
    onSuccess: () => {
      setBody("");
      router.refresh();
    },
    onError: ({ error: e }) => {
      setError(
        e.serverError?.message ??
          `Write between 1 and ${REPLY_MAX.toLocaleString("en")} characters.`,
      );
      router.refresh();
    },
  });

  return (
    <main className={extra.conversation}>
      <div className={extra.conversationInner}>
        <p className="kicker">Private conversation</p>
        <h1 className={extra.conversationTitle}>
          Your conversation with DTMones
        </h1>
        <p className={extra.conversationLede}>
          Hi {conversation.firstName}. This page is only yours: please
          don&apos;t share its link.
        </p>

        <ol className={extra.messages}>
          {messages.map((message, index) => {
            const staff = message.author === "staff";
            return (
              <li
                key={index}
                className={staff ? extra.fromStaff : extra.fromPerson}
              >
                <p className={extra.meta}>
                  {staff ? "DTMones" : "You"} ·{" "}
                  <LocalTime value={message.createdAt} />
                </p>
                <p className={extra.body}>{message.body}</p>
              </li>
            );
          })}
        </ol>

        {!answered && !closed ? (
          <p className={extra.notice}>
            We received your message and will reply soon. We&apos;ll email you
            when we do.
          </p>
        ) : null}

        {closed ? (
          <p className={extra.notice}>
            DTMones closed this conversation. You can still read it, but you
            can&apos;t reply. To write to us again, use dtmones.com/contact.
          </p>
        ) : atLimit ? (
          <p className={extra.notice}>
            You&apos;ve sent 20 messages. Please wait for a reply from DTMones
            before writing again.
          </p>
        ) : (
          <form
            className={extra.replyForm}
            onSubmit={(event) => {
              event.preventDefault();
              if (send.isExecuting) return;
              setError(null);
              send.execute({ token, body });
            }}
          >
            <label htmlFor="reply" className={extra.replyLabel}>
              Write back
            </label>
            <textarea
              id="reply"
              value={body}
              maxLength={REPLY_MAX}
              rows={5}
              disabled={send.isExecuting}
              placeholder="Your message"
              onChange={(event) => setBody(event.target.value)}
              className={extra.replyBox}
            />
            <div className={extra.replyFooter}>
              <span className={extra.count}>
                {body.length.toLocaleString("en")} /{" "}
                {REPLY_MAX.toLocaleString("en")}
              </span>
              <button
                type="submit"
                className="btn btn-red"
                disabled={send.isExecuting || body.trim().length === 0}
              >
                {send.isExecuting ? "Sending…" : "Send message"}
                <ArrowRightIcon size={18} />
              </button>
            </div>
            {error ? (
              <p className={extra.error} role="alert">
                {error}
              </p>
            ) : null}
          </form>
        )}
      </div>
    </main>
  );
}
