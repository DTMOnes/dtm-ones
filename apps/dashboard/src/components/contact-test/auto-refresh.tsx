"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const REFRESH_MS = 30_000;
const IDLE_MS = 10 * 60_000;

/**
 * Fetches the page data again every 30 s while the tab is in view and was used in the
 * last 10 minutes, and whenever the tab comes back into view. Not a page reload, so a
 * reply being typed stays.
 */
export function AutoRefresh() {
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
  return null;
}
