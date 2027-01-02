"use client";

import { useState } from "react";
import Image from "next/image";

import styles from "@/app/(site)/contact/styles.module.scss";
import { StarIcon } from "@/components/icons";

import ContactTestForm from "./contact-test-form";
import { COPY, type Lang } from "./copy";
import extra from "./styles.module.scss";

/** /contact-test-2: the /contact layout plus the EN/ES button and how the reply works. */
export default function ContactTestView() {
  const [lang, setLang] = useState<Lang>("en");
  const t = COPY[lang];

  return (
    <main className={styles.container} lang={lang}>
      <div className={styles.media}>
        <Image
          className={`${styles.photo} ${extra.photo}`}
          src="/assets/images/contact-dunk-full.jpg"
          alt="A player dunking during a game"
          fill
          sizes="(width < 1000px) 100vw, 1200px"
          priority
        />
        <div className={styles.tint} aria-hidden />
        <div className={styles.shade} aria-hidden />
        <div className={styles.caption}>
          <StarIcon size={34} />
          <p>
            The line of <br />
            your dreams
          </p>
        </div>
      </div>

      <div className={styles.content}>
        <div className={styles.inner}>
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
          <h1 className={styles.title}>{t.title}</h1>
          <p className={styles.lede}>{t.lede}</p>
          <div className={extra.how}>
            <p className={extra.howTitle}>{t.howTitle}</p>
            <p>{t.how}</p>
          </div>
          <ContactTestForm lang={lang} />
        </div>
      </div>
    </main>
  );
}
