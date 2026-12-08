"use client";

import { useCallback, useEffect, useState } from "react";
import type { ExamState } from "@/lib/exam/core";
import type { Status } from "@/lib/exam/realtime";

/** The latest exam state and connection status. Loads Ably on first use. */
export function useExamLive() {
  const [state, setState] = useState<ExamState | null>(null);
  const [status, setStatus] = useState<Status>("connecting");

  useEffect(() => {
    let cancelled = false;
    const cleanups: (() => void)[] = [];
    void import("@/lib/exam/realtime").then(({ subscribeState, subscribeStatus }) => {
      if (cancelled) return;
      cleanups.push(subscribeState(setState), subscribeStatus(setStatus));
    });
    return () => {
      cancelled = true;
      cleanups.forEach((cleanup) => cleanup());
    };
  }, []);

  const publish = useCallback((next: ExamState) => {
    void import("@/lib/exam/realtime")
      .then(({ publishState }) => publishState(next))
      .catch(() => {
        // Shown through the status: Ably retries queued messages when it reconnects.
      });
  }, []);

  return { state, status, publish };
}

export const statusLabel: Record<Status, string> = {
  off: "Live updates off (no Ably key)",
  connecting: "Connecting…",
  connected: "Live",
  offline: "Offline — answers send when back online",
};
