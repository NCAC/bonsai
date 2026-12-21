/** Fixtures shared by the tests of tests/unit/domain/router/. */
import { HistoryAdapter, type TRoute } from "@bonsai/router";
import { drive, type TDrive } from "../../../helpers/drive";

export const tick = (milliseconds = 0): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));
export const here = (): string =>
  window.location.pathname + window.location.search + window.location.hash;

export let current: TDrive | null = null;
export const start = (
  options: { adapters?: (typeof HistoryAdapter)[]; timeout?: number; router?: boolean } = {}
): TDrive => {
  current = drive(
    {},
    {
      document,
      router: options.router ?? true,
      adapters: options.adapters ?? [HistoryAdapter],
      ...(options.timeout === undefined
        ? {}
        : { adapterOptions: { history: { traversalTimeoutMs: options.timeout } } }),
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
