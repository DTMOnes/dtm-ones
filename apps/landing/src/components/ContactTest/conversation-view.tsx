"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useAction } from "next-safe-action/hooks";
import type { ContactConversation as Conversation } from "@dtm/database/contact-threads";

import { replyContactThreadAction } from "@/actions/contact-threads";
import { ArrowRightIcon } from "@/components/icons";
import { REPLY_MAX } from "@/lib/validation/contact-threads";

import { CONVERSATION_COPY, type Lang } from "./copy";
import extra from "./styles.module.scss";

const noSubscribe = () => () => {};

/** The viewer's own time zone, so it renders in the browser only. */
function LocalTime({ value, lang }: { value: string; lang: Lang }) {
  const text = useSyncExternalStore(
    noSubscribe,
    () =>
      new Intl.DateTimeFormat(lang === "es" ? "es-AR" : "en-GB", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
        timeZoneName: "shortOffset",
      }).format(new Date(value)),
    () => "",
  );
  return <time dateTime={value}>{text}</time>;
}

const REFRESH_MS = 30_000;
const IDLE_MS = 10 * 60_000;

/** Fetches the page data again every 30 s while the tab is in view and was used in the
 * last 10 minutes, and whenever the tab comes back into view. Not a page reload. */
function useAutoRefresh() {
  const router = useRouter();
  useEffect(() => {
    let lastUsed = Date.now();
    const used = () => {
      lastUsed = Date.now();
    };
    const visible = () => document.visibilityState === "visible";
    const onVisibility = () => {
      if (!visible()) return;
      used();
      router.refresh();
    };
    const timer = setInterval(() => {
      if (visible() && Date.now() - lastUsed < IDLE_MS) router.refresh();
    }, REFRESH_MS);
    const events = ["pointerdown", "pointermove", "keydown", "scroll"];
    for (const e of events) window.addEventListener(e, used, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearInterval(timer);
      for (const e of events) window.removeEventListener(e, used);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [router]);
}

export default function ConversationView({
  token,
  conversation,
}: {
  token: string;
  conversation: Conversation;
}) {
  const router = useRouter();
  // Opens in the language picked in the form; the button changes the page, never the messages.
  const [lang, setLang] = useState<Lang>(conversation.language);
  const t = CONVERSATION_COPY[lang];
  const max = REPLY_MAX.toLocaleString(lang === "es" ? "es-AR" : "en");
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { messages } = conversation;

  // Same rule as the database: 20 messages in a row, then wait for DTMones.
  const lastStaff = messages.findLastIndex((m) => m.author === "staff");
  const inARow = messages.length - 1 - lastStaff;
  const atLimit = inARow >= 20;
  const answered = lastStaff >= 0;

  // New replies show up without reloading: the page data is fetched again, typing stays.
  // If DTMones closes it meanwhile, the page sends the person to /conversation/closed.
  useAutoRefresh();

  const send = useAction(replyContactThreadAction, {
    onSuccess: () => {
      setBody("");
      router.refresh();
    },
    onError: ({ error: e }) => {
      setError(e.serverError?.message ?? t.length(max));
      router.refresh();
    },
  });

  return (
    <main className={extra.conversation} lang={lang}>
      <div className={extra.conversationInner}>
        <div
          className={extra.langs}
          role="group"
          aria-label="Language / Idioma"
        >
          {(["en", "es"] as const).map((code) => (
            <button
              key={code}
              type="button"
              aria-pressed={lang === code}
              onClick={() => {
                setLang(code);
                setError(null);
              }}
            >
              {code.toUpperCase()}
            </button>
          ))}
        </div>
        <p className="kicker">{t.kicker}</p>
        <h1 className={extra.conversationTitle}>{t.title}</h1>
        <p className={extra.conversationLede}>
          {t.lede(conversation.firstName)}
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
                  {staff ? "DTMones" : t.you} ·{" "}
                  <LocalTime value={message.createdAt} lang={lang} />
                </p>
                <p className={extra.body}>{message.body}</p>
              </li>
            );
          })}
        </ol>

        {!answered ? <p className={extra.notice}>{t.waiting}</p> : null}

        {atLimit ? (
          <p className={extra.notice}>{t.limit}</p>
        ) : (
          <form
            className={extra.replyForm}
            onSubmit={(event) => {
              event.preventDefault();
              if (send.isExecuting) return;
              setError(null);
              send.execute({ token, body, lang });
            }}
          >
            <label htmlFor="reply" className={extra.replyLabel}>
              {t.writeBack}
            </label>
            <textarea
              id="reply"
              value={body}
              maxLength={REPLY_MAX}
              rows={5}
              disabled={send.isExecuting}
              placeholder={t.placeholder}
              onChange={(event) => setBody(event.target.value)}
              className={extra.replyBox}
            />
            <div className={extra.replyFooter}>
              <span className={extra.count}>
                {body.length.toLocaleString(lang === "es" ? "es-AR" : "en")} /{" "}
                {max}
              </span>
              <button
                type="submit"
                className="btn btn-red"
                disabled={send.isExecuting || body.trim().length === 0}
              >
                {send.isExecuting ? t.sending : t.send}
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
