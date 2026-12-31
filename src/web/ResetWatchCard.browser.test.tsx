import { RegistryContext } from "@effect/atom-react";
import { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import { ProviderDriverKind, ProviderInstanceId } from "@t3tools/contracts/providerInstance";
import type { ServerProvider } from "@t3tools/contracts/server";
import { expect, it, vi } from "vite-plus/test";

import "~/index.css";
import { render } from "../../../test/render";
import { appAtomRegistry } from "../../rpc/atomRegistry";
import { UsageLimitsPooled } from "./UsageLimitsPooled";

const now = Date.parse("2026-01-01T00:00:00.000Z");

function renderLimits(driver: "claudeAgent" | "codex") {
  const providers = [driver, `${driver}_2`].map((id): ServerProvider => ({
    driver: ProviderDriverKind.make(driver),
    instanceId: ProviderInstanceId.make(id),
    displayName: driver === "codex" ? "Codex" : "Claude",
    enabled: true,
    installed: true,
    version: null,
    status: "ready",
    auth: { status: "authenticated", email: `${id}@example.com` },
    checkedAt: new Date(now).toISOString(),
    models: [],
    slashCommands: [],
    skills: [],
    usageLimits: {
      checkedAt: new Date(now).toISOString(),
      windows: [
        {
          id: "seven_day",
          kind: "weekly",
          label: "Weekly",
          usedPercent: 30,
          resetsAt: "2026-01-03T00:00:00.000Z",
          windowDurationMins: 7 * 24 * 60,
        },
      ],
    },
  }));

  return render(
    <RegistryContext.Provider value={appAtomRegistry}>
      <UsageLimitsPooled
        now={now}
        presentations={
          new Map([
            [
              EnvironmentId.make("primary"),
              { entry: { target: { label: "Local" } }, serverConfig: { providers } },
            ],
          ])
        }
      />
    </RegistryContext.Provider>,
  );
}

it("keeps Reset Watch out of other providers' limits", async () => {
  await using screen = await renderLimits("claudeAgent");
  expect(screen.getByRole("button", { name: /70% left/ }).elements()).toHaveLength(2);
  expect(screen.getByRole("region", { name: "Reset Watch" }).query()).toBeNull();
});

it("keeps both Codex accounts usable while a single public reset card recovers", async () => {
  const fetch = globalThis.fetch;
  let reads = 0;
  using _network = vi.spyOn(globalThis, "fetch").mockImplementation(async (url, init) => {
    if (url !== "https://codex-resets.com/api/v1/status") return fetch(url, init);
    if (++reads === 1) return new Response(null, { status: 503 });
    return Response.json({
      data: {
        latest_reset: null,
        scheduled_reset: { status: "scheduled", reset_type: "banked", scheduled_for: null },
        active_watch: null,
      },
    });
  });
  await using screen = await renderLimits("codex");
  const card = screen.getByRole("region", { name: "Reset Watch" });
  await expect.poll(() => card.query()?.textContent).toContain("Reset updates unavailable");
  expect(screen.getByRole("button", { name: /70% left/ }).elements()).toHaveLength(2);
  await card.getByRole("button", { name: "Retry" }).click();
  await expect.poll(() => card.query()?.textContent).toContain("Banked reset announced");
  expect(reads).toBe(2);
  await expect
    .element(card.getByRole("link", { name: "Codex Resets" }))
    .toHaveAttribute("href", "https://codex-resets.com");
  expect(card.elements()).toHaveLength(1);
  expect(screen.getByRole("button", { name: /70% left/ }).elements()).toHaveLength(2);
});
