import { resetOutlook } from "@t3tools/client-runtime/reset-outlook";
import type { ResetSnapshot } from "@t3tools/client-runtime/reset-watch";
import { readResetStatus } from "@t3tools/client-runtime/reset-watch-client";
import { useEffect, useState } from "react";

const MINUTE_MS = 60_000;
const REFRESH_INTERVAL_MS = 5 * MINUTE_MS;

export function useResetWatch() {
  const [read, setRead] = useState<{
    snapshot: ResetSnapshot | null;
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
        setRead({ snapshot, retryCount });
      } catch {
        if (disposed) return;
        setRead({ snapshot: null, retryCount });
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

  const snapshot = read?.snapshot && read.snapshot.expiresAt > now ? read.snapshot : null;
  const outlook = snapshot === null ? null : resetOutlook(snapshot.status, now);
  const countdown = outlook?.kind === "announced" ? outlook.at : null;
  const eventAt = outlook?.kind === "forecast" ? snapshot?.status.watch?.expiresAt : countdown;
  const deadline =
    snapshot === null ? null : Math.min(eventAt ?? snapshot.expiresAt, snapshot.expiresAt);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- updates countdowns on wall clock and visibility changes
  useEffect(() => {
    if (deadline === null) return;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const schedule = (now: number) => {
      const remaining = deadline - now;
      const delay =
        countdown === null ? remaining : Math.min(MINUTE_MS - (now % MINUTE_MS), remaining);
      timer = setTimeout(tick, Math.max(0, delay));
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
  }, [countdown, deadline]);

  return {
    snapshot,
    outlook,
    now,
    loading: read?.retryCount !== retryCount,
    error: read?.retryCount === retryCount && snapshot === null,
    retry: () => setRetryCount((count) => count + 1),
  };
}
