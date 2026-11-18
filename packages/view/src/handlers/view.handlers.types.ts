/**
 * @bonsai/view — handler contexts and callbacks required by the contract (D18, I48)
 *
 * What every View handler receives (a fact or an Event, and a context), and the
 * handlers the contract obliges the class to write. Types only.
 *
 * Every handler receives a context as its second argument (D18):
 *   - `on{UiKey}{DomEvent}(fact, context: TFactContext)` — `context.query` and `context.trigger`
 *   - `on{Namespace}{Event}Event(payload, context: TEventContext)` — `context.query` only
 *
 * Invariants:
 *   I48 — Handlers are auto-discovered by naming convention
 *   I82 — Missing handler → compile error through `implements TViewCallbacks`;
 *         optional for an Event cited in the `on` of a template binding (ADR-26)
 *   I88 — Contract/Callbacks symmetry
 */

import type { TCausalContext } from "@bonsai/kernel";
import type { UnionToIntersection } from "@bonsai/types";
import type {
  TFlatTriggers,
  TFlatQueries,
  TCommandPayloadFor,
  TQueryParamsFor,
  TQueryResultFor,
  TEventPayloadFor,
  TChannelHandlerName
} from "@bonsai/feature";
import type { TViewContract } from "../view.contract.types";
import type { ExtractData, TUIContract, TUIEntry } from "../ui/view.ui-contract.types";

/** A fact of the host admitted in the View's part, as data (A3.d). */
export type TFact<TData extends string = never> = {
  /** Host event type, e.g. `"click"`. */
  readonly type: string;
  /** UI key the target belongs to, `null` when none. */
  readonly ui: string | null;
  /**
   * Values declared by the key (`data`), captured at admission (C.5, ADR-23):
   * the `data-*` attribute of the closest carrying ancestor in the part, `null`
   * without one. Empty for a key that captures nothing.
   */
  readonly data: Readonly<Record<TData, string | null>>;
};

/** What every View handler can do: read its causal context, ask Queries. */
export type TQueryContext<TContract extends TViewContract> = {
  /** Causal context of the message being handled, established by the kernel (G8, ADR-04). Read-only. */
  readonly cause: TCausalContext;
  /** Synchronous, read-only Query on a declared Channel (G5). */
  query<K extends TFlatQueries<TContract["features"]> & string>(
    key: K,
    params: TQueryParamsFor<TContract["features"], K>
  ): TQueryResultFor<TContract["features"], K>;
};

/**
 * Context of the reaction to a fact of the host. It offers `trigger`: the
 * right to command is checked at run time (D18, C.4).
 */
export type TFactContext<TContract extends TViewContract = TViewContract> = TQueryContext<TContract> & {
  /** Addresses a Command of a declared Feature; delivered after the unit validates (G5). */
  trigger<K extends TFlatTriggers<TContract["features"]> & string>(
    key: K,
    payload: TCommandPayloadFor<TContract["features"], K>
  ): void;
};

/**
 * Context of the reaction to an Event. No `trigger`: an Event, its local relay
 * or an effect correlated to it grants no right to command (D18).
 */
export type TEventContext<TContract extends TViewContract = TViewContract> = TQueryContext<TContract>;

// ─── Handlers required by the contract ─────────────────────────────────────

/**
 * Maps a DOM event name to its native type in HTMLElementEventMap.
 * Kept for the contract types; a handler receives a `TFact`, not this event.
 */
export type TDOMEventFor<S extends string> = S extends keyof HTMLElementEventMap
  ? HTMLElementEventMap[S]
  : Event;

/**
 * DOM handlers REQUIRED for a UI entry: one per declared event.
 * I48 UI convention: `on{UIKey}{DomEvent}` (no suffix — ADR-15).
 */
export type TUIEntryHandlers<
  TKey extends string,
  TEntry extends TUIEntry,
  TContract extends TViewContract = TViewContract
> =
  TEntry extends TUIEntry<infer _TElement, infer TEvents, infer _TData>
    ? {
        [E in TEvents[number] as `on${Capitalize<TKey>}${Capitalize<E & string>}`]: (
          fact: TFact<ExtractData<TEntry>>,
          context: TFactContext<TContract>
        ) => void;
      }
    : never;

/**
 * Intersection of every DOM handler required by a `TUIContract`.
 * An `events: []` entry requires no handler (I88).
 */
export type TUICallbacks<
  U extends TUIContract,
  TContract extends TViewContract = TViewContract
> = UnionToIntersection<
  {
    [K in keyof U]: TUIEntryHandlers<K & string, U[K], TContract>;
  }[keyof U]
>;

/** Handler of the Event `NS:E` of a View. */
type TEventHandler<TContract extends TViewContract, NS extends string, E extends string> = (
  payload: TEventPayloadFor<TContract["features"], `${NS}:${E}`>,
  context: TEventContext<TContract>
) => void;

/**
 * Event handlers of the `listens` of a `TFeatureContract` (I48 channel):
 * REQUIRED, except for an Event of `TOn`, which re-runs a template binding and
 * whose handler is optional (I82 amended, ADR-26).
 */
export type TEventCallbacks<TContract extends TViewContract, TOn extends string = never> = UnionToIntersection<
  {
    [NS in keyof TContract["features"] & string]: {
      [E in TContract["features"][NS]["listens"][number] as `${NS}:${E & string}` extends TOn
        ? never
        : TChannelHandlerName<NS, E & string>]: TEventHandler<TContract, NS, E & string>;
    } & {
      [E in TContract["features"][NS]["listens"][number] as `${NS}:${E & string}` extends TOn
        ? TChannelHandlerName<NS, E & string>
        : never]?: TEventHandler<TContract, NS, E & string>;
    };
  }[keyof TContract["features"] & string]
>;
