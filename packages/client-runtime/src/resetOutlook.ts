import type { ResetOutlook, ResetStatus } from "./resetWatch.ts";

export function resetOutlook(status: ResetStatus, now: number): ResetOutlook {
  const { scheduled, watch } = status;

  if (scheduled !== null) {
    const { type, scheduledFor: at } = scheduled;
    if (at === null || at > now) return { kind: "announced", type, at };
    return { kind: "awaiting", type, at };
  }

  if (watch !== null && watch.expiresAt > now) {
    return { kind: "forecast", chance: watch.chance, window: watch.window };
  }

  return { kind: "idle" };
}
