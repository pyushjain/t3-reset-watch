import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { createResetClient, readResetStatus } from "./resetWatchClient.ts";

const EMPTY_DATA = { latest_reset: null, scheduled_reset: null, active_watch: null };
const EMPTY_STATUS = { latest: null, scheduled: null, watch: null };
const ANNOUNCED = { reset_type: "regular", announced_at: "2026-12-30T20:00:00.123Z" };
const SCHEDULED = {
  status: "scheduled",
  reset_type: "banked",
  scheduled_for: "2027-01-01T10:30:00+05:30",
};
const WATCH = {
  reset_chance_percent: 65,
  forecast_window: "This week",
  expires_at: "2027-01-02T00:00:00Z",
};
const UNAVAILABLE = "Reset status is unavailable.";

function stubFetch() {
  const fetch = vi.fn<typeof globalThis.fetch>();
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

describe("Codex Resets status client", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("requests public status without credentials and projects only the consumed fields", async () => {
    const fetch = stubFetch().mockResolvedValueOnce(
      Response.json({
        data: {
          latest_reset: { ...ANNOUNCED, text: "Announcement text", id: "unneeded-id" },
          scheduled_reset: SCHEDULED,
          active_watch: { ...WATCH, level: "strong" },
          stats: { total: 7 },
        },
        meta: { api_version: "v1" },
      }),
    );

    await expect(readResetStatus()).resolves.toMatchObject({
      status: {
        latest: { type: "regular", announcedAt: Date.UTC(2026, 11, 30, 20, 0, 0, 123) },
        scheduled: { type: "banked", scheduledFor: Date.UTC(2027, 0, 1, 5) },
        watch: { chance: 65, window: "This week", expiresAt: Date.UTC(2027, 0, 2) },
      },
      stale: false,
    });
    expect(fetch).toHaveBeenCalledExactlyOnceWith("https://codex-resets.com/api/v1/status", {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: "error",
      cache: "no-store",
      signal: expect.any(AbortSignal),
    });
  });

  it("keeps an undated announcement and a forecast without a probability", async () => {
    stubFetch().mockResolvedValueOnce(
      Response.json({
        data: {
          ...EMPTY_DATA,
          scheduled_reset: { ...SCHEDULED, scheduled_for: null },
          active_watch: { ...WATCH, reset_chance_percent: null },
        },
      }),
    );

    await expect(createResetClient()()).resolves.toMatchObject({
      status: {
        latest: null,
        scheduled: { type: "banked", scheduledFor: null },
        watch: { chance: null, window: "This week", expiresAt: Date.UTC(2027, 0, 2) },
      },
      stale: false,
    });
  });

  it.each([
    [
      "an unknown reset type",
      { ...EMPTY_DATA, latest_reset: { ...ANNOUNCED, reset_type: "other" } },
    ],
    [
      "an impossible date",
      { ...EMPTY_DATA, latest_reset: { ...ANNOUNCED, announced_at: "2026-02-30T20:00:00Z" } },
    ],
    [
      "a schedule without a timezone",
      { ...EMPTY_DATA, scheduled_reset: { ...SCHEDULED, scheduled_for: "2027-01-01T10:30:00" } },
    ],
    [
      "an unconfirmed schedule status",
      { ...EMPTY_DATA, scheduled_reset: { ...SCHEDULED, status: "predicted" } },
    ],
    [
      "an out-of-range probability",
      { ...EMPTY_DATA, active_watch: { ...WATCH, reset_chance_percent: 101 } },
    ],
    ["a missing status field", { latest_reset: null, active_watch: null }],
  ])("rejects %s with a safe error", async (_description, data) => {
    stubFetch().mockResolvedValueOnce(Response.json({ data }));

    await expect(createResetClient()()).rejects.toEqual(new Error(UNAVAILABLE));
  });

  it("deduplicates concurrent reads and refreshes after five minutes", async () => {
    vi.useFakeTimers();
    const fetch = stubFetch()
      .mockResolvedValueOnce(Response.json({ data: EMPTY_DATA }))
      .mockResolvedValueOnce(Response.json({ data: { ...EMPTY_DATA, latest_reset: ANNOUNCED } }));
    const read = createResetClient();
    const empty = { status: EMPTY_STATUS, stale: false };

    await expect(Promise.all([read(), read()])).resolves.toMatchObject([empty, empty]);
    vi.advanceTimersByTime(5 * 60_000 - 1);
    await expect(read()).resolves.toMatchObject(empty);
    expect(fetch).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1);
    await expect(read()).resolves.toMatchObject({
      status: { latest: { type: "regular" } },
      stale: false,
    });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("aborts a timed-out request and lets a later read recover", async () => {
    vi.useFakeTimers();
    const fetch = stubFetch()
      .mockImplementationOnce(
        (_url, init) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener(
              "abort",
              () => reject(new Error("Private network details")),
              {
                once: true,
              },
            );
          }),
      )
      .mockResolvedValueOnce(Response.json({ data: EMPTY_DATA }));
    const read = createResetClient();

    const rejection = expect(read()).rejects.toEqual(new Error(UNAVAILABLE));
    await vi.advanceTimersByTimeAsync(8_000);
    await rejection;
    expect(fetch.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
    await expect(read()).resolves.toMatchObject({ status: EMPTY_STATUS, stale: false });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("serves stale data after a network or HTTP failure for at most one hour", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(0);
    const expiresAt = 3_600_000;
    const fetch = stubFetch()
      .mockResolvedValueOnce(Response.json({ data: EMPTY_DATA }))
      .mockRejectedValueOnce(new Error("Private network details"))
      .mockImplementation(async () => new Response("Private error body", { status: 503 }));
    const read = createResetClient();

    await expect(read()).resolves.toEqual({ status: EMPTY_STATUS, stale: false, expiresAt });
    vi.advanceTimersByTime(5 * 60_000);
    await expect(read()).resolves.toEqual({ status: EMPTY_STATUS, stale: true, expiresAt });
    vi.advanceTimersByTime(55 * 60_000 - 1);
    await expect(read()).resolves.toEqual({ status: EMPTY_STATUS, stale: true, expiresAt });
    expect(fetch.mock.calls[2]?.[1]?.signal?.aborted).toBe(true);
    vi.advanceTimersByTime(1);
    await expect(read()).rejects.toEqual(new Error(UNAVAILABLE));
    expect(fetch).toHaveBeenCalledTimes(4);
  });

  it.each([
    ["120", 120_000],
    ["Thu, 01 Jan 2026 00:07:00 GMT", 120_000],
    [null, 60_000],
  ] as const)("defers reads on HTTP 429 with Retry-After %s", async (retryAfter, delay) => {
    vi.useFakeTimers();
    vi.setSystemTime(Date.UTC(2026, 0, 1));
    const fetch = stubFetch()
      .mockResolvedValueOnce(Response.json({ data: EMPTY_DATA }))
      .mockResolvedValueOnce(
        new Response(null, {
          status: 429,
          headers: retryAfter === null ? {} : { "Retry-After": retryAfter },
        }),
      )
      .mockResolvedValueOnce(Response.json({ data: EMPTY_DATA }));
    const read = createResetClient();

    await read();
    vi.advanceTimersByTime(5 * 60_000);
    await expect(read()).resolves.toMatchObject({ status: EMPTY_STATUS, stale: true });
    vi.advanceTimersByTime(delay - 1);
    await expect(read()).resolves.toMatchObject({ status: EMPTY_STATUS, stale: true });
    expect(fetch).toHaveBeenCalledTimes(2);

    vi.advanceTimersByTime(1);
    expect(fetch).toHaveBeenCalledTimes(2);
    await expect(read()).resolves.toMatchObject({ status: EMPTY_STATUS, stale: false });
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it("allows an immediate retry when the service specifies a zero delay", async () => {
    stubFetch()
      .mockResolvedValueOnce(new Response(null, { status: 429, headers: { "Retry-After": "0" } }))
      .mockResolvedValueOnce(Response.json({ data: EMPTY_DATA }));
    const read = createResetClient();
    await expect(read()).rejects.toThrow(UNAVAILABLE);
    await expect(read()).resolves.toMatchObject({ status: EMPTY_STATUS, stale: false });
  });
});
