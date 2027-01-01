/**
 * @bonsai/view — handler contexts and callbacks required by the contract (D18, I48)
 *
 * What every View handler receives (a fact or an Event, and a context), and the
 * handlers the contract obliges the class to write. Types only.
 *
 * Every handler receives a context as its second argument (D18):
 *   - `on{UiKey}{DomEvent}(fact, context: TFactContext)` — `context.query` and `context.trigger`
 *   - `on{Namespace}{Event}Event(payload, context: TEventContext)` — `context.query` only
 *   - `onLocal{Key}Updated(update, context: TLocalContext)` — `context.query` only
 * With a local state (ADR-17), the first two also offer `local` and `updateLocal`,
 * the last one `local` only.
 *
 * Invariants:
 *   I48 — Handlers are auto-discovered by naming convention
 *   I82 — Missing handler → compile error through `implements TViewCallbacks`;
 *         optional for an Event cited in the `on` of a template binding (ADR-26)
 *   I88 — Contract/Callbacks symmetry
 */

import type {
  TChannelHandlerName,
  TCommandPayloadFor,
  TContractChannels,
  TEventPayloadFor,
  TFlatQueries,
  TFlatTriggers,
  TQueryParamsFor,
  TQueryResultFor
} from "@bonsai/feature";
import type { TCausalContext } from "@bonsai/kernel";
import type { UnionToIntersection } from "@bonsai/types";
import type {
  TLocalAccess,
  TLocalKey,
  TLocalKeyHandlerName,
  TLocalRead,
  TLocalUpdate,
  TLocalValue
} from "../local/view.local.types";
import type {
  ExtractCapture,
  ExtractData,
  TAnyUIEntry,
  TUIContract
} from "../ui/view.ui-contract.types";
import type { TViewContract } from "../view.contract.types";

/**
 * A fact of the host admitted in the View's part, as data (A3.d): with the
 * values of its form control the key captures (ADR-44), `value` and `checked`.
 */
export type TFact<TData extends string = never, TCapture extends string = never> =
  & TFactData<TData>
  & ("value" extends TCapture ? {
      /** `value` of the form control of the key, captured at admission (C.5, ADR-44). */
      readonly value: string;
    }
    : unknown)
  & ("checked" extends TCapture ? {
      /** `checked` of the input of the key, captured at admission (C.5, ADR-44). */
      readonly checked: boolean;
    }
    : unknown);

/** What every fact carries: its type, its key, its captured `data`. */
type TFactData<TData extends string> = {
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
  query<TKey extends TFlatQueries<TContractChannels<TContract>> & string>(
    key: TKey,
    params: TQueryParamsFor<TContractChannels<TContract>, TKey>
  ): TQueryResultFor<TContractChannels<TContract>, TKey>;
};

/**
 * Context of the reaction to a fact of the host. It offers `trigger`: the
 * right to command is checked at run time (D18, C.4).
 */
export type TFactContext<TContract extends TViewContract = TViewContract> =
  & TQueryContext<TContract>
  & TLocalAccess<TContract>
  & {
    /** Addresses a Command of a declared Feature; delivered after the unit validates (G5). */
    trigger<TKey extends TFlatTriggers<TContractChannels<TContract>> & string>(
      key: TKey,
      payload: TCommandPayloadFor<TContractChannels<TContract>, TKey>
    ): void;
  };

/**
 * Context of the reaction to an Event. No `trigger`: an Event, its local relay
 * or an effect correlated to it grants no right to command (D18).
 */
export type TEventContext<TContract extends TViewContract = TViewContract> =
  & TQueryContext<TContract>
  & TLocalAccess<TContract>;

/**
 * Context of a callback `onLocal{Key}Updated` (ADR-17): a presentation
 * reaction. It reads and queries; no `updateLocal` (no loop), no `trigger`.
 */
export type TLocalContext<TContract extends TViewContract = TViewContract> =
  & TQueryContext<TContract>
  & TLocalRead<TContract>;

/**
 * Context of `onCreated` (ADR-47): what an Event offers. No `trigger`: a
 * creation is not a fact of the user (D18).
 */
export type TCreatedContext<TContract extends TViewContract = TViewContract> = TEventContext<
  TContract
>;

/**
 * ADR-47 — optional handler of the creation of a View or a Behavior, run once in
 * the unit of its creator: its first projection, from the state of the domain.
 */
export type TCreatedCallbacks<TContract extends TViewContract> = {
  onCreated?: (context: TCreatedContext<TContract>) => void;
};

/**
 * N1 callbacks of the local state (ADR-17): optional, one per top-level key,
 * called at the end of a handler when the value of that key changed.
 */
export type TLocalCallbacks<TContract extends TViewContract> = {
  [Key in TLocalKey<TContract> as TLocalKeyHandlerName<Key>]?: (
    update: TLocalUpdate<TLocalValue<TContract>[Key]>,
    context: TLocalContext<TContract>
  ) => void;
};

// ─── Handlers required by the contract ─────────────────────────────────────

/**
 * Maps a DOM event name to its native type in HTMLElementEventMap.
 * Kept for the contract types; a handler receives a `TFact`, not this event.
 */
export type TDOMEventFor<TEventName extends string> = TEventName extends keyof HTMLElementEventMap
  ? HTMLElementEventMap[TEventName]
  : Event;

/**
 * DOM handlers REQUIRED for a UI entry: one per declared event.
 * I48 UI convention: `on{UIKey}{DomEvent}` (no suffix — ADR-15).
 */
export type TUIEntryHandlers<
  TKey extends string,
  TEntry extends TAnyUIEntry,
  TContract extends TViewContract = TViewContract
> = TEntry extends { readonly events: ReadonlyArray<infer TEvent> } ? {
    [EventName in TEvent as `on${Capitalize<TKey>}${Capitalize<EventName & string>}`]: (
      fact: TFact<ExtractData<TEntry>, ExtractCapture<TEntry>>,
      context: TFactContext<TContract>
    ) => void;
  }
  : never;

/**
 * Intersection of every DOM handler required by a `TUIContract`.
 * An `events: []` entry requires no handler (I88).
 */
export type TUICallbacks<
  TUI extends TUIContract,
  TContract extends TViewContract = TViewContract
> = UnionToIntersection<
  {
    [Key in keyof TUI]: TUIEntryHandlers<Key & string, TUI[Key], TContract>;
  }[keyof TUI]
>;

/** Handler of the Event `TNamespace:TEventName` of a View. */
type TEventHandler<
  TContract extends TViewContract,
  TNamespace extends string,
  TEventName extends string
> = (
  payload: TEventPayloadFor<TContractChannels<TContract>, `${TNamespace}:${TEventName}`>,
  context: TEventContext<TContract>
) => void;

/**
 * Event handlers of the `listens` of a `TFeatureContract` (I48 channel):
 * REQUIRED, except for an Event of `TOn`, which re-runs a template binding and
 * whose handler is optional (I82 amended, ADR-26).
 */
export type TEventCallbacks<TContract extends TViewContract, TOn extends string = never> =
  UnionToIntersection<
    {
      [Namespace in keyof TContractChannels<TContract> & string]:
        & {
          [
            EventName in TContractChannels<
              TContract
            >[Namespace]["listens"][number] as `${Namespace}:${
              & EventName
              & string}` extends TOn ? never
              : TChannelHandlerName<Namespace, EventName & string>
          ]: TEventHandler<TContract, Namespace, EventName & string>;
        }
        & {
          [
            EventName in TContractChannels<
              TContract
            >[Namespace]["listens"][number] as `${Namespace}:${
              & EventName
              & string}` extends TOn ? TChannelHandlerName<Namespace, EventName & string>
              : never
          ]?: TEventHandler<TContract, Namespace, EventName & string>;
        };
    }[keyof TContractChannels<TContract> & string]
  >;
