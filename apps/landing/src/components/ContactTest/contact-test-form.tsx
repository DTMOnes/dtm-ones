"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAction } from "next-safe-action/hooks";

import { createContactThreadAction } from "@/actions/contact-threads";
import styles from "@/app/(site)/contact/styles.module.scss";
import { ArrowRightIcon } from "@/components/icons";
import {
  contactThreadSchema,
  type CreateContactThread,
} from "@/lib/validation/contact-threads";
import {
  CALLING_COUNTRIES,
  DEFAULT_COUNTRY,
  callingCountry,
  countryFromLocale,
  fullPhone,
} from "@/utils/country-calling-code";

import { COPY, type Lang } from "./copy";
import extra from "./styles.module.scss";

const noSubscribe = () => () => {};

type Sent = {
  url: string;
  emailed: boolean;
  firstName: string;
  email: string;
  language: Lang;
};

/** A copy of the /contact form plus the language field; /contact stays as it is. */
export default function ContactTestForm({ lang }: { lang: Lang }) {
  const t = COPY[lang];
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [sent, setSent] = useState<Sent | null>(null);
  const [pickedCountry, setPickedCountry] = useState<string | null>(null);
  const localeCountry = useSyncExternalStore(
    noSubscribe,
    () => countryFromLocale(navigator.language),
    () => DEFAULT_COUNTRY,
  );
  const country = callingCountry(pickedCountry ?? localeCountry);
  const mounted = useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );
  // Error texts follow the page language, read when the form validates.
  const langRef = useRef(lang);
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    trigger,
    getValues,
    formState: { errors, isSubmitted },
  } = useForm<CreateContactThread>({
    resolver: (values, context, options) =>
      zodResolver(contactThreadSchema(langRef.current))(
        values,
        context,
        options,
      ),
    defaultValues: {
      language: lang,
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      message: "",
    },
  });

  // The EN/ES button preselects the language field; the person can still change it.
  useEffect(() => {
    langRef.current = lang;
    setValue("language", lang);
    if (isSubmitted) void trigger();
  }, [lang, setValue, trigger, isSubmitted]);

  const { executeAsync, isExecuting } = useAction(createContactThreadAction, {
    onSuccess: ({ data }) => {
      if (!data) return;
      const values = getValues();
      setSent({
        url: data.url,
        emailed: data.emailed,
        firstName: values.firstName.trim(),
        email: values.email,
        language: values.language,
      });
      reset({
        language: lang,
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        message: "",
      });
    },
    onError: ({ error }) => {
      if (error.serverError) {
        setSubmitError(error.serverError.message);
      }
    },
  });

  if (sent) {
    return <SentCard sent={sent} onAgain={() => setSent(null)} />;
  }

  return (
    <form
      className={styles.form}
      onSubmit={handleSubmit((values) => {
        setSubmitError(null);
        return executeAsync({
          ...values,
          phone: fullPhone(country.code, values.phone),
        });
      })}
      noValidate
    >
      <fieldset className={styles.fieldset}>
        <legend className={styles.label}>{t.inquiry}</legend>
        <div className={styles.segments}>
          <label className={styles.segment}>
            <input
              type="radio"
              value="seeking_representation"
              disabled={isExecuting}
              {...register("reason")}
            />
            <span>{t.seeking}</span>
          </label>
          <label className={styles.segment}>
            <input
              type="radio"
              value="looking_for_a_player"
              disabled={isExecuting}
              {...register("reason")}
            />
            <span>{t.looking}</span>
          </label>
        </div>
        {errors.reason?.message ? (
          <p className={styles.error} role="alert">
            {errors.reason.message}
          </p>
        ) : null}
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend className={styles.label}>{t.language}</legend>
        <div className={styles.segments}>
          <label className={styles.segment}>
            <input
              type="radio"
              value="en"
              disabled={isExecuting}
              {...register("language")}
            />
            <span lang="en">English</span>
          </label>
          <label className={styles.segment}>
            <input
              type="radio"
              value="es"
              disabled={isExecuting}
              {...register("language")}
            />
            <span lang="es">Español</span>
          </label>
        </div>
        {errors.language?.message ? (
          <p className={styles.error} role="alert">
            {errors.language.message}
          </p>
        ) : null}
      </fieldset>

      <div className={`${styles.row} ${styles.pair}`}>
        <label className={styles.field}>
          <span className={styles.label}>{t.firstName}</span>
          <input
            type="text"
            placeholder="Alex"
            autoComplete="given-name"
            aria-invalid={!!errors.firstName}
            disabled={isExecuting}
            {...register("firstName")}
            className={styles.input}
          />
          {errors.firstName?.message ? (
            <p className={styles.error} role="alert">
              {errors.firstName.message}
            </p>
          ) : null}
        </label>

        <label className={styles.field}>
          <span className={styles.label}>{t.lastName}</span>
          <input
            type="text"
            placeholder="Johnson"
            autoComplete="family-name"
            aria-invalid={!!errors.lastName}
            disabled={isExecuting}
            {...register("lastName")}
            className={styles.input}
          />
          {errors.lastName?.message ? (
            <p className={styles.error} role="alert">
              {errors.lastName.message}
            </p>
          ) : null}
        </label>
      </div>

      <div className={styles.row}>
        <label className={styles.field}>
          <span className={styles.label}>{t.email}</span>
          <input
            type="email"
            placeholder="you@email.com"
            autoComplete="email"
            aria-invalid={!!errors.email}
            disabled={isExecuting}
            {...register("email")}
            className={styles.input}
          />
          {errors.email?.message ? (
            <p className={styles.error} role="alert">
              {errors.email.message}
            </p>
          ) : null}
        </label>

        <div className={styles.field}>
          <span className={styles.label} id="contact-phone-label">
            {t.phone}
          </span>
          <div
            className={`${styles.input} ${styles.phone}`}
            data-invalid={!!errors.phone}
            data-disabled={isExecuting}
          >
            <span className={styles.country}>
              <Image
                src={`/assets/flags/${country.code}.svg`}
                alt=""
                width={24}
                height={16}
                unoptimized
              />
              <span>+{country.dial}</span>
              <svg width="10" height="10" viewBox="0 0 24 24" aria-hidden>
                <path
                  d="M6 9l6 6 6-6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                />
              </svg>
              <select
                aria-label={t.countryCode}
                value={country.code}
                disabled={isExecuting}
                onChange={(event) => setPickedCountry(event.target.value)}
              >
                {mounted ? (
                  CALLING_COUNTRIES.map((option) => (
                    <option key={option.code} value={option.code}>
                      {option.name} (+{option.dial})
                    </option>
                  ))
                ) : (
                  <option value={country.code}>+{country.dial}</option>
                )}
              </select>
            </span>
            <input
              type="tel"
              placeholder="555 000 0000"
              autoComplete="tel-national"
              aria-labelledby="contact-phone-label"
              aria-invalid={!!errors.phone}
              disabled={isExecuting}
              {...register("phone")}
            />
          </div>
          {errors.phone?.message ? (
            <p className={styles.error} role="alert">
              {errors.phone.message}
            </p>
          ) : null}
        </div>
      </div>

      <label className={styles.field}>
        <span className={styles.label}>{t.message}</span>
        <textarea
          placeholder={t.messagePlaceholder}
          rows={6}
          aria-invalid={!!errors.message}
          disabled={isExecuting}
          {...register("message")}
          className={`${styles.input} ${styles.textarea}`}
        />
        {errors.message?.message ? (
          <p className={styles.error} role="alert">
            {errors.message.message}
          </p>
        ) : null}
      </label>

      <button
        type="submit"
        disabled={isExecuting}
        className={`btn btn-red ${styles.submit}`}
      >
        {isExecuting ? t.sending : t.send}
        <ArrowRightIcon size={18} />
      </button>

      {submitError ? (
        <p className={styles.error} role="alert">
          {submitError}
        </p>
      ) : null}
    </form>
  );
}

/** The private link, shown right away so it works even if no email arrives. */
function SentCard({ sent, onAgain }: { sent: Sent; onAgain: () => void }) {
  const t = COPY[sent.language];
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">(
    "idle",
  );

  return (
    <div role="status" className={styles.sent} lang={sent.language}>
      <p className={styles.sentTitle}>{t.sent}</p>
      <p className={styles.sentCopy}>{t.thanks(sent.firstName)}</p>
      <p className={`${styles.label} ${extra.linkLabel}`}>
        {t.yourConversation}
      </p>
      <p className={extra.link}>{sent.url}</p>
      <div className={extra.linkActions}>
        <a
          className="btn btn-red"
          href={sent.url}
          target="_blank"
          rel="noreferrer"
        >
          {t.open}
        </a>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            navigator.clipboard
              .writeText(sent.url)
              .then(() => setCopyState("copied"))
              .catch(() => setCopyState("failed"));
          }}
        >
          {copyState === "copied" ? t.copied : t.copy}
        </button>
      </div>
      {copyState === "failed" ? (
        <p className={styles.error} role="alert">
          {t.copyFailed}
        </p>
      ) : null}
      <p className={styles.sentCopy}>{t.linkHow}</p>
      <p className={extra.emailed}>
        {sent.emailed ? t.emailed(sent.email) : t.notEmailed}
      </p>
      <button type="button" className={styles.again} onClick={onAgain}>
        {t.again}
      </button>
    </div>
  );
}
