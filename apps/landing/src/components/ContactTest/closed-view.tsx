"use client";

import { useState } from "react";
import Link from "next/link";

import { ArrowRightIcon } from "@/components/icons";

import { CLOSED_COPY, type Lang } from "./copy";
import extra from "./styles.module.scss";

/** Where a closed conversation's private link leads: nothing of it is shown. */
export default function ClosedView({ initialLang }: { initialLang: Lang }) {
  const [lang, setLang] = useState<Lang>(initialLang);
  const t = CLOSED_COPY[lang];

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
              onClick={() => setLang(code)}
            >
              {code.toUpperCase()}
            </button>
          ))}
        </div>
        <p className="kicker">{t.kicker}</p>
        <h1 className={extra.conversationTitle}>{t.title}</h1>
        <p className={extra.notice}>{t.body}</p>
        <div className={extra.replyForm}>
          <Link href="/contact" className="btn btn-red">
            {t.cta}
            <ArrowRightIcon size={18} />
          </Link>
        </div>
      </div>
    </main>
  );
}
