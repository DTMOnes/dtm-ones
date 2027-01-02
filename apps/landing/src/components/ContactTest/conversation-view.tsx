"use client";

import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useRouter } from "next/navigation";
import { useAction } from "next-safe-action/hooks";
import { linkParts } from "@dtm/database/allowed-links";
import type { ContactConversation as Conversation } from "@dtm/database/contact-threads";

import { replyContactThreadAction } from "@/actions/contact-threads";
import { ArrowRightIcon, ChevronDownIcon } from "@/components/icons";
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

/** Links from the allowed sites, written with https:// or www., open in a new tab. */
function MessageText({ text }: { text: string }) {
  return linkParts(text).map((part, index) =>
    part.href ? (
      <a
        key={index}
        href={part.href}
        target="_blank"
        rel="noopener noreferrer nofollow"
        className={extra.messageLink}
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
 * Opens at the newest message and shows the last 20; the button above adds 20 more
 * without moving what is on screen. New messages scroll into view only when the reader
 * is already at the end. The dashboard's conversation page has the same hook.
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

const REFRESH_MS = 30_000;
const IDLE_MS = 10 * 60_000;

/** Fetches the page data again every 30 s while the tab is in view and was used in the
 * last 10 minutes, and right away when the tab or window comes back into view or is used
 * again after a pause. Not a page reload. */
function useAutoRefresh() {
  const router = useRouter();
  useEffect(() => {
    let lastUsed = Date.now();
    let lastRefresh = Date.now();
    const visible = () => document.visibilityState === "visible";
    const refresh = () => {
      lastRefresh = Date.now();
      router.refresh();
    };
    // Back after a pause (the 10-minute stop included): fetch now, not on the next tick.
    const used = () => {
      lastUsed = Date.now();
      if (visible() && lastUsed - lastRefresh >= REFRESH_MS) refresh();
    };
    const onReturn = () => {
      if (!visible()) return;
      lastUsed = Date.now();
      refresh();
    };
    const timer = setInterval(() => {
      if (visible() && Date.now() - lastUsed < IDLE_MS) refresh();
    }, REFRESH_MS);
    const events = ["pointerdown", "pointermove", "keydown", "scroll"];
    for (const e of events) window.addEventListener(e, used, { passive: true });
    window.addEventListener("focus", onReturn);
    document.addEventListener("visibilitychange", onReturn);
    return () => {
      clearInterval(timer);
      for (const e of events) window.removeEventListener(e, used);
      window.removeEventListener("focus", onReturn);
      document.removeEventListener("visibilitychange", onReturn);
    };
  }, [router]);
}

const seenCache = new Map<string, string | null>();

/**
 * The newest message this browser had shown last time (read once per page load, so
 * the marks stay while the page is open); undefined while rendering on the server.
 */
function useSeenUpTo(key: string) {
  return useSyncExternalStore(
    noSubscribe,
    () => {
      if (!seenCache.has(key)) {
        let value: string | null = null;
        try {
          value = localStorage.getItem(key);
        } catch {
          // Storage blocked: treated like a first visit in this browser.
        }
        seenCache.set(key, value);
      }
      return seenCache.get(key) ?? null;
    },
    () => undefined,
  );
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

  // After the form, nothing until DTMones replies; then the database's rule: 20 in a row.
  const lastStaff = messages.findLastIndex((m) => m.author === "staff");
  const inARow = messages.length - 1 - lastStaff;
  const atLimit = inARow >= 20;
  const answered = lastStaff >= 0;
  // DTMones replies after the last visit in this browser are new, until the next visit
  // or until the person sends a message. Keyed by the first message's time, not the token.
  const seenKey = `dtmones-conversation-seen:${messages[0]?.createdAt}`;
  const seenUpTo = useSeenUpTo(seenKey);
  const [readFrom, setReadFrom] = useState<number | null>(null);
  // First visit in this browser (e.g. the phone, from the email): replies after the
  // person's own last message are the new ones.
  const lastOwn = messages.findLast((m) => m.author === "person");
  const since = new Date(seenUpTo ?? lastOwn?.createdAt ?? 0).getTime();
  const firstAfter = messages.findIndex(
    (m) => new Date(m.createdAt).getTime() > since,
  );
  const from =
    readFrom ??
    (seenUpTo === undefined || firstAfter < 0 ? messages.length : firstAfter);
  const isNew = (m: { author: string }, index: number) =>
    index >= from && m.author === "staff";
  const firstNew = messages.findIndex(isNew);
  const newCount = messages.filter(isNew).length;
  useEffect(() => {
    try {
      localStorage.setItem(seenKey, messages.at(-1)?.createdAt ?? "");
    } catch {
      // Storage blocked: nothing to remember.
    }
  }, [seenKey, messages]);
  const { start, endRef, listRef, farUp, jumpToEnd, loadEarlier, followEnd } =
    useChatScroll(
      messages.length,
      seenUpTo === undefined ? undefined : firstNew < 0 ? null : firstNew,
    );

  // New replies show up without reloading: the page data is fetched again, typing stays.
  // If DTMones closes it meanwhile, the page sends the person to /conversation/closed.
  useAutoRefresh();

  const send = useAction(replyContactThreadAction, {
    onSuccess: () => {
      setBody("");
      setReadFrom(messages.length);
      followEnd();
      router.refresh();
    },
    onError: ({ error: e }) => {
      setError(e.serverError?.message ?? t.length(max));
      router.refresh();
    },
  });

  // Round button above the reply box when the reader is far up the chat.
  const jumpButton = farUp ? (
    <button
      type="button"
      className={extra.jump}
      aria-label={t.toEnd}
      title={t.toEnd}
      onClick={jumpToEnd}
    >
      <ChevronDownIcon />
      {newCount > 0 ? (
        <span className={extra.jumpCount}>{newCount}</span>
      ) : null}
    </button>
  ) : null;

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

        <ol ref={listRef} className={extra.messages}>
          {start > 0 ? (
            <li className={extra.earlier}>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={loadEarlier}
              >
                {t.earlier} ({start})
              </button>
            </li>
          ) : null}
          {messages.slice(start).map((message, index) => {
            const staff = message.author === "staff";
            return (
              <Fragment key={start + index}>
                {start + index === firstNew ? (
                  <li data-new-line className={extra.newLine}>
                    {t.newMessages(newCount)}
                  </li>
                ) : null}
                <li className={staff ? extra.fromStaff : extra.fromPerson}>
                  <p className={extra.meta}>
                    {staff ? "DTMones" : t.you} ·{" "}
                    <LocalTime value={message.createdAt} lang={lang} />
                  </p>
                  <p className={extra.body}>
                    <MessageText text={message.body} />
                  </p>
                </li>
              </Fragment>
            );
          })}
        </ol>

        {!answered ? (
          <p className={`${extra.notice} ${extra.stuck}`}>
            {jumpButton}
            {t.waiting}
          </p>
        ) : atLimit ? (
          <p className={`${extra.notice} ${extra.stuck}`}>
            {jumpButton}
            {t.limit}
          </p>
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
            {jumpButton}
            <label htmlFor="reply" className={extra.replyLabel}>
              {t.writeBack}
            </label>
            <textarea
              id="reply"
              value={body}
              maxLength={REPLY_MAX}
              rows={3}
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
        <div ref={endRef} aria-hidden />
      </div>
    </main>
  );
}
