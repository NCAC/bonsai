import type { TChannelDefinition } from "@bonsai/kernel";

/**
 * Failure of an operation of an adapter (common trunk, ADR-36): the effect
 * threw, was not attempted, or the host never notified what it should have
 * produced.
 */
export type TAdapterFailure = {
  readonly operation: string;
  readonly reason: string;
};

/**
 * Channel of an adapter of the host: its own lanes, plus the common trunk that
 * the base class provides to every adapter (ADR-36) — the Command `refresh`
 * (reading of the host engaged after validation) and the Events `refreshed`
 * and `failed`.
 *
 * @example
 * ```ts
 * export type THistoryChannel = TAdapterChannel<{
 *   commands: { push: { location: string } };
 *   events: { navigated: { location: string } };
 *   queries: { location: { params: null; result: THistoryObservation } };
 * }, { location: string }>;
 * ```
 */
export type TAdapterChannel<TOwn extends TChannelDefinition, TRefreshed> = {
  readonly commands: TOwn["commands"] & { readonly refresh: null };
  readonly events: TOwn["events"] & {
    readonly refreshed: TRefreshed;
    readonly failed: TAdapterFailure;
  };
  readonly queries: TOwn["queries"];
};

/** Constraint of the Channel of an adapter: any `TAdapterChannel`. */
export type TAdapterChannelDefinition = {
  readonly commands: { readonly refresh: null };
  readonly events: { readonly refreshed: unknown; readonly failed: TAdapterFailure };
  readonly queries: Record<string, { params: unknown; result: unknown }>;
};

/** Names of the lanes that the base class handles itself (common trunk). */
export type TTrunkCommand = "refresh";
/** Events that the base class emits itself: the result of a refresh. */
export type TTrunkEvent = "refreshed" | "failed";

/** Commands of the Channel that the adapter describes as operations on the host. */
export type TOperationName<TChannel extends TAdapterChannelDefinition> = Exclude<
  keyof TChannel["commands"] & string,
  TTrunkCommand
>;

/** Events of the Channel that the adapter emits itself. */
export type TOwnEventName<TChannel extends TAdapterChannelDefinition> = Exclude<
  keyof TChannel["events"] & string,
  TTrunkEvent
>;
