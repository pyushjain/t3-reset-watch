import type { ResetOutlook } from "@t3tools/client-runtime/reset-watch";
import { formatDuration } from "@t3tools/shared/usageLimitsCopy";
import { T, useGT, useMessages, Var } from "gt-react";
import { ExternalLinkIcon, RadioIcon } from "lucide-react";

import { usePrimarySettings } from "../../hooks/useSettings";
import { formatDateTimeTimestamp } from "../../timestampFormat";
import { Button } from "../ui/button";
import { useResetWatch } from "./useResetWatch";

const PRODUCT_NAME = "Reset Watch";
const SOURCE_NAME = "Codex Resets";

function Outlook({ outlook, now }: { readonly outlook: ResetOutlook; readonly now: number }) {
  const m = useMessages();
  const timestampFormat = usePrimarySettings((settings) => settings.timestampFormat);
  switch (outlook.kind) {
    case "announced":
    case "awaiting":
      return (
        <>
          {outlook.type === "banked" ? <T>Banked reset announced</T> : <T>Reset announced</T>}
          {outlook.kind === "awaiting" ? (
            <span className="text-muted-foreground">
              <T>Awaiting confirmation</T>
            </span>
          ) : outlook.at === null ? (
            <span className="text-muted-foreground">
              <T>Time pending</T>
            </span>
          ) : (
            <>
              <span className="font-semibold tabular-nums">
                <T>
                  In <Var>{formatDuration(outlook.at - now, m)}</Var>
                </T>
              </span>
              <time className="text-muted-foreground" dateTime={new Date(outlook.at).toISOString()}>
                {formatDateTimeTimestamp(new Date(outlook.at).toISOString(), timestampFormat)}
              </time>
            </>
          )}
        </>
      );
    case "forecast":
      return (
        <>
          <T>Unofficial forecast</T>
          {outlook.chance !== null ? (
            <span className="font-semibold tabular-nums">
              <T>
                <Var>{outlook.chance}</Var>% chance
              </T>
            </span>
          ) : null}
          <span className="text-muted-foreground [overflow-wrap:anywhere]">{outlook.window}</span>
        </>
      );
    case "idle":
      return <T>No reset announced</T>;
  }
}

export function ResetWatchCard() {
  const { snapshot, outlook, now, loading, error, retry } = useResetWatch();
  const timestampFormat = usePrimarySettings((settings) => settings.timestampFormat);
  const gt = useGT();
  const latest = outlook?.kind === "idle" ? snapshot?.status.latest : null;
  return (
    <section
      aria-label={PRODUCT_NAME}
      className="grid items-center gap-x-6 gap-y-3 rounded-lg border border-border/60 p-4 md:grid-cols-[11rem_minmax(0,1fr)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-1 md:flex-col md:items-start">
        <h3 className="flex items-center gap-1.5 text-sm font-medium">
          <RadioIcon className="size-4" aria-hidden="true" />
          {PRODUCT_NAME}
        </h3>
        <a
          href="https://codex-resets.com"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground hover:underline"
        >
          {SOURCE_NAME} <ExternalLinkIcon className="size-3" aria-hidden="true" />
        </a>
      </div>
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
          {outlook ? (
            <Outlook outlook={outlook} now={now} />
          ) : loading ? (
            <T>Checking for resets…</T>
          ) : (
            <T>Reset updates unavailable</T>
          )}
          {latest ? (
            <span className="text-muted-foreground">
              {latest.type === "banked"
                ? gt`Last banked reset ${{ date: formatDateTimeTimestamp(new Date(latest.announcedAt).toISOString(), timestampFormat) }}`
                : gt`Last reset ${{ date: formatDateTimeTimestamp(new Date(latest.announcedAt).toISOString(), timestampFormat) }}`}
            </span>
          ) : null}
        </div>
        <p className="text-xs text-muted-foreground">
          <T>Public updates are separate from your account’s reset times.</T>
        </p>
        {error || snapshot?.stale ? (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {snapshot ? <T>Showing cached data</T> : null}
            <Button variant="outline" size="xs" disabled={loading} onClick={retry}>
              <T>Retry</T>
            </Button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
