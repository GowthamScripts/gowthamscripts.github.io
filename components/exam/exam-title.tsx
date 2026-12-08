"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useLocalStorage } from "@/lib/hooks/use-local-storage";
import { storageKeys, tabCode } from "@/lib/exam/core";

/**
 * Temporary exam feature: puts the latest answer in front of the tab title, disguised as an unread
 * count ("(121) About — …" is question 12 = A; see tabCode).
 * On /exam/live, and on every other page once /exam/live has been opened in this browser.
 * Never on the student's page. Ordinary visitors never load Ably.
 */
export function ExamTitle() {
  const pathname = usePathname().replace(/\/$/, "");
  const [watch] = useLocalStorage(storageKeys.watch);
  const active = pathname === "/exam/live" || (watch === "on" && pathname !== "/exam");

  useEffect(() => {
    if (!active) return;
    // The code to put in front of the title, and the full title last set here.
    let code: string | null = null;
    let shown: string | null = null;
    // The page's own title, kept up to date as Next.js changes it, to put back when not overriding.
    let base = document.title;

    const apply = () => {
      const current = document.title;
      if (current !== shown) base = current;
      const wanted = code ? `${code} ${base}` : base;
      shown = code ? wanted : null;
      if (current !== wanted) document.title = wanted;
    };
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { subtree: true, childList: true, characterData: true });

    let cancelled = false;
    let unsubscribe = () => {};
    void import("@/lib/exam/realtime").then(({ subscribeState }) => {
      if (cancelled) return;
      unsubscribe = subscribeState((state) => {
        code = tabCode(state);
        apply();
      });
    });

    return () => {
      cancelled = true;
      unsubscribe();
      observer.disconnect();
      if (shown && document.title === shown) document.title = base;
    };
  }, [active]);

  return null;
}
