import { resetOutlook } from "@t3tools/client-runtime/reset-outlook";
import type { ResetSnapshot } from "@t3tools/client-runtime/reset-watch";
import { readResetStatus } from "@t3tools/client-runtime/reset-watch-client";
import { useEffect, useState } from "react";

const MINUTE_MS = 60_000;
const REFRESH_INTERVAL_MS = 5 * MINUTE_MS;

export function useResetWatch() {
  const [read, setRead] = useState<{
    snapshot: ResetSnapshot | null;
    error: boolean;
    retryCount: number;
  } | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [now, setNow] = useState(Date.now);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- reads the public feed while the document is visible
  useEffect(() => {
    let disposed = false;
    let pending = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function refresh() {
      if (disposed || pending || document.visibilityState !== "visible") return;
      pending = true;

      try {
        const snapshot = await readResetStatus();
        if (disposed) return;
        setNow(Date.now());
        setRead({ snapshot, error: false, retryCount });
      } catch {
        if (disposed) return;
        setRead({ snapshot: null, error: true, retryCount });
      }

      pending = false;
      if (document.visibilityState === "visible") {
        timer = setTimeout(() => void refresh(), REFRESH_INTERVAL_MS);
      }
    }

    const onVisibilityChange = () => {
      clearTimeout(timer);
      void refresh();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    void refresh();
    return () => {
      disposed = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [retryCount]);

  const snapshot = read?.snapshot ?? null;
  const outlook = snapshot === null ? null : resetOutlook(snapshot.status, now);
  const deadline =
    outlook?.kind === "announced"
      ? outlook.at
      : outlook?.kind === "forecast"
        ? (snapshot?.status.watch?.expiresAt ?? null)
        : null;

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- updates countdowns on wall clock and visibility changes
  useEffect(() => {
    if (deadline === null) return;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const schedule = (now: number) => {
      const untilNextMinute = MINUTE_MS - (now % MINUTE_MS);
      timer = setTimeout(tick, Math.max(0, Math.min(untilNextMinute, deadline - now)));
    };

    const tick = () => {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      setNow(now);
      if (now < deadline) schedule(now);
    };

    const onVisibilityChange = () => {
      clearTimeout(timer);
      tick();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    if (document.visibilityState === "visible") schedule(Date.now());
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [deadline]);

  return {
    snapshot,
    outlook,
    now,
    loading: read?.retryCount !== retryCount,
    error: read?.retryCount === retryCount && read.error,
    retry: () => setRetryCount((count) => count + 1),
  };
}
