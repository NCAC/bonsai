/** Fixtures shared by the tests of tests/unit/domain/router/. */
import type { TApplicationAdapter } from "@bonsai/application";
import { HistoryAdapter } from "@bonsai/host";
import type { TRoute } from "@bonsai/router";
import { drive, type TDrive } from "../../../helpers/drive";

export const tick = (milliseconds = 0): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));
export const here = (): string =>
  window.location.pathname + window.location.search + window.location.hash;

export let current: TDrive | null = null;
export const start = (
  options: { adapters?: TApplicationAdapter[]; timeout?: number; router?: boolean } = {}
): TDrive => {
  current = drive(
    {},
    {
      document,
      router: options.router ?? true,
      adapters: options.adapters ??
        [
          options.timeout === undefined
            ? HistoryAdapter
            : HistoryAdapter.with({ traversalTimeoutMs: options.timeout })
        ],
      listen: [
        { namespace: "router", event: "routeChanged" },
        { namespace: "history", event: "navigated" },
        { namespace: "history", event: "requestResult" },
        { namespace: "history", event: "refreshed" },
        { namespace: "history", event: "failed" }
      ]
    }
  );
  return current;
};
export const events = (driver: TDrive, event: string) =>
  driver.received.filter((message) => message.event === event).map((message) =>
    message.payload as Record<string, unknown>
  );
export const route = (driver: TDrive): TRoute =>
  driver.ask<TRoute>(
    "router",
    "currentRoute",
    null
  );
