"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const REFRESH_MS = 30_000;
const IDLE_MS = 10 * 60_000;

/**
 * Fetches the page data again every 30 s while the tab is in view and was used in the
 * last 10 minutes, and right away when the tab or window comes back into view or is used
 * again after a pause. Not a page reload, so a
 * reply being typed stays.
 */
export function AutoRefresh() {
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
  return null;
}
