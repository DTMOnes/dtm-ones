"use client";

import { useSyncExternalStore } from "react";

import { formatContactRequestDate } from "@/utils/contact-request-labels";

const noSubscribe = () => () => {};

/** Day in the viewer's own time zone: formatted in the browser, so server (UTC) and browser never disagree. */
export function LocalDate({ value }: { value: Date | string }) {
  const iso = new Date(value).toISOString();
  const text = useSyncExternalStore(
    noSubscribe,
    () => formatContactRequestDate(iso),
    () => "",
  );
  return <time dateTime={iso}>{text}</time>;
}
