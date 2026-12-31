/* oxlint-disable effecttsgo/global-date, effecttsgo/global-fetch, effecttsgo/global-timers -- This client runs from query callbacks outside an Effect runtime. */
import * as Schema from "effect/Schema";

import type { ResetSnapshot, ResetStatus } from "./resetWatch.ts";

const STATUS_URL = "https://codex-resets.com/api/v1/status";
const FRESH_MS = 5 * 60_000;
const MAX_STALE_MS = 60 * 60_000;
const TIMEOUT_MS = 8_000;
const DEFAULT_BACKOFF_MS = 60_000;

const ResetDate = Schema.String.check(
  Schema.isPattern(
    /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-]\d{2}:[0-5]\d)$/i,
  ),
  Schema.makeFilter((value) => {
    const day = value.slice(0, 10);
    const midnight = Date.parse(`${day}T00:00:00Z`);
    return (
      Number.isFinite(Date.parse(value)) &&
      Number.isFinite(midnight) &&
      new Date(midnight).toISOString().startsWith(day)
    );
  }),
);
const ResetKind = Schema.Literals(["regular", "banked"]);
const decodeStatus = Schema.decodeUnknownSync(
  Schema.Struct({
    data: Schema.Struct({
      latest_reset: Schema.NullOr(
        Schema.Struct({ reset_type: ResetKind, announced_at: ResetDate }),
      ),
      scheduled_reset: Schema.NullOr(
        Schema.Struct({
          status: Schema.Literal("scheduled"),
          reset_type: ResetKind,
          scheduled_for: Schema.NullOr(ResetDate),
        }),
      ),
      active_watch: Schema.NullOr(
        Schema.Struct({
          reset_chance_percent: Schema.NullOr(
            Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 100 })),
          ),
          forecast_window: Schema.String,
          expires_at: ResetDate,
        }),
      ),
    }),
  }),
);

function parseStatus(payload: unknown): ResetStatus {
  const { latest_reset, scheduled_reset, active_watch } = decodeStatus(payload).data;
  return {
    latest: latest_reset && {
      type: latest_reset.reset_type,
      announcedAt: Date.parse(latest_reset.announced_at),
    },
    scheduled: scheduled_reset && {
      type: scheduled_reset.reset_type,
      scheduledFor:
        scheduled_reset.scheduled_for === null ? null : Date.parse(scheduled_reset.scheduled_for),
    },
    watch: active_watch && {
      chance: active_watch.reset_chance_percent,
      window: active_watch.forecast_window,
      expiresAt: Date.parse(active_watch.expires_at),
    },
  };
}

function retryDeadline(retryAfter: string | null, now: number): number {
  if (retryAfter !== null) {
    if (/^\d+$/.test(retryAfter)) {
      const at = now + Number(retryAfter) * 1_000;
      if (Number.isSafeInteger(at)) return at;
    } else if (retryAfter.endsWith(" GMT")) {
      const at = Date.parse(retryAfter);
      if (Number.isFinite(at)) return at;
    }
  }
  return now + DEFAULT_BACKOFF_MS;
}

export function createResetClient(): () => Promise<ResetSnapshot> {
  let cached: ResetSnapshot | undefined;
  let freshUntil = 0;
  let inFlight: Promise<ResetSnapshot> | undefined;
  let retryAt = 0;

  function fallback(now: number): ResetSnapshot {
    if (cached && now < cached.expiresAt) {
      return { ...cached, stale: true };
    }
    throw new Error("Reset status is unavailable.");
  }

  async function refresh(): Promise<ResetSnapshot> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetch(STATUS_URL, {
        credentials: "omit",
        referrerPolicy: "no-referrer",
        redirect: "error",
        cache: "no-store",
        signal: controller.signal,
      });
      if (response.status === 429) {
        retryAt = retryDeadline(response.headers.get("Retry-After"), Date.now());
      }
      if (response.ok) {
        const status = parseStatus(await response.json());
        const now = Date.now();
        freshUntil = now + FRESH_MS;
        cached = { status, stale: false, expiresAt: now + MAX_STALE_MS };
        return cached;
      }
      // Error bodies are never read. Stop the download before releasing the in-flight slot.
      controller.abort();
    } catch {
      // Network and decode errors can contain data from outside the app.
    } finally {
      clearTimeout(timeout);
    }
    return fallback(Date.now());
  }

  return async () => {
    const now = Date.now();
    if (cached && now < freshUntil) return cached;
    if (now < retryAt) return fallback(now);
    inFlight ??= refresh().finally(() => {
      inFlight = undefined;
    });
    return inFlight;
  };
}

export const readResetStatus = createResetClient();
