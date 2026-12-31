/** Public events only. Account usage windows and reset credits stay in providerUsageLimits. */
export type ResetKind = "regular" | "banked";

/** Times are absolute Unix milliseconds, including dates displayed in the user's time zone. */
export interface ResetStatus {
  readonly latest: { readonly type: ResetKind; readonly announcedAt: number } | null;
  readonly scheduled: { readonly type: ResetKind; readonly scheduledFor: number | null } | null;
  readonly watch: {
    readonly chance: number | null;
    readonly window: string;
    readonly expiresAt: number;
  } | null;
}

export interface ResetSnapshot {
  readonly status: ResetStatus;
  readonly stale: boolean;
  /** Last instant at which this cached response must leave the screen. */
  readonly expiresAt: number;
}

export type ResetOutlook =
  | { readonly kind: "announced"; readonly type: ResetKind; readonly at: number | null }
  | { readonly kind: "awaiting"; readonly type: ResetKind; readonly at: number }
  | { readonly kind: "forecast"; readonly chance: number | null; readonly window: string }
  | { readonly kind: "idle" };
