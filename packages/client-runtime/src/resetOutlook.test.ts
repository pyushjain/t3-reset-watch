import { describe, expect, it } from "vite-plus/test";

import { resetOutlook } from "./resetOutlook.ts";
import type { ResetKind, ResetStatus } from "./resetWatch.ts";

const now = 1_000;

function status(overrides: Partial<ResetStatus> = {}): ResetStatus {
  return {
    latest: null,
    scheduled: null,
    watch: null,
    ...overrides,
  };
}

function scheduled(type: ResetKind, scheduledFor: number | null): ResetStatus["scheduled"] {
  return { type, scheduledFor };
}

function watch(
  overrides: Partial<NonNullable<ResetStatus["watch"]>> = {},
): NonNullable<ResetStatus["watch"]> {
  return {
    chance: 50,
    window: "11:00-12:00 PT",
    expiresAt: now + 1,
    ...overrides,
  };
}

describe("resetOutlook", () => {
  it("reports an announced reset when a scheduled time is in the future", () => {
    expect(resetOutlook(status({ scheduled: scheduled("regular", now + 60_000) }), now)).toEqual({
      kind: "announced",
      type: "regular",
      at: now + 60_000,
    });
  });

  it("reports an announced reset when a scheduled reset has no time", () => {
    expect(resetOutlook(status({ scheduled: scheduled("banked", null) }), now)).toEqual({
      kind: "announced",
      type: "banked",
      at: null,
    });
  });

  it("reports an awaiting reset when the scheduled time has elapsed", () => {
    expect(resetOutlook(status({ scheduled: scheduled("regular", now - 1) }), now)).toEqual({
      kind: "awaiting",
      type: "regular",
      at: now - 1,
    });
  });

  it("reports an awaiting reset when the scheduled time is exactly now", () => {
    expect(resetOutlook(status({ scheduled: scheduled("banked", now) }), now)).toEqual({
      kind: "awaiting",
      type: "banked",
      at: now,
    });
  });

  it("never infers completion from an elapsed scheduled reset", () => {
    const withHistory = status({
      latest: { type: "banked", announcedAt: now - 3_600_000 },
      scheduled: scheduled("banked", now - 1),
      watch: watch({ expiresAt: now - 1 }),
    });

    expect(resetOutlook(withHistory, now)).toEqual({
      kind: "awaiting",
      type: "banked",
      at: now - 1,
    });
  });

  it("gives scheduled resets precedence over an active watch", () => {
    expect(
      resetOutlook(
        status({
          scheduled: scheduled("regular", now + 1),
          watch: watch({ chance: 90, expiresAt: now + 60_000 }),
        }),
        now,
      ),
    ).toEqual({
      kind: "announced",
      type: "regular",
      at: now + 1,
    });
  });

  it("reports a forecast for an active nonexpired watch", () => {
    expect(
      resetOutlook(status({ watch: watch({ chance: 40, window: "2-3 PM PT" }) }), now),
    ).toEqual({
      kind: "forecast",
      chance: 40,
      window: "2-3 PM PT",
    });
  });

  it("keeps a forecast when the watch chance is null", () => {
    expect(resetOutlook(status({ watch: watch({ chance: null }) }), now)).toEqual({
      kind: "forecast",
      chance: null,
      window: "11:00-12:00 PT",
    });
  });

  it("keeps a forecast when the watch chance is zero", () => {
    expect(resetOutlook(status({ watch: watch({ chance: 0 }) }), now)).toEqual({
      kind: "forecast",
      chance: 0,
      window: "11:00-12:00 PT",
    });
  });

  it("reports idle when a watch has expired", () => {
    expect(resetOutlook(status({ watch: watch({ expiresAt: now - 1 }) }), now)).toEqual({
      kind: "idle",
    });
  });

  it("reports idle when a watch expires exactly now", () => {
    expect(resetOutlook(status({ watch: watch({ expiresAt: now }) }), now)).toEqual({
      kind: "idle",
    });
  });

  it("reports idle when there is no watch or schedule", () => {
    expect(resetOutlook(status(), now)).toEqual({ kind: "idle" });
  });
});
