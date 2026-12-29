import type { TAdapterPart, TCausalContext, TTokenChannel } from "@bonsai/kernel";
import type {
  TAdapterChannelDefinition,
  TOperationName,
  TOwnEventName
} from "./adapter.channel.types";
import type { TDependencyToken, TValidAdapterDependencies } from "./adapter.dependencies.types";

/**
 * Qualification of an admitted notification of the host (C.4, ADR-36).
 *
 *   - `independent` : no operation of the model able to produce it was engaged;
 *   - `correlated`  : exactly one was, and the notification is its result;
 *   - `unknown`     : several were, or the notification is never correlatable.
 */
export type TNotificationClassification = "independent" | "correlated" | "unknown";

/**
 * What a reaction of an adapter may do, inside the validation unit of the
 * message it handles. Everything else (admission, causal context, transport,
 * observers of the host) is reserved to the base class (B.4).
 */
export type TAdapterReaction<
  TPart extends TAdapterPart,
  TChannel extends TAdapterChannelDefinition,
  TObservation,
  TDependencies
> =
  & {
    /** The observation integrated so far (C.5). */
    readonly observation: TObservation;
    /** Causal context of the message being handled (G8). Read-only. */
    readonly cause: TCausalContext;
    /** Integrates a new observation; undone if the unit fails (G7). Before any emission (A3.h). */
    observe(next: TObservation): void;
    /** Emits an Event of the adapter's own Channel; the common trunk is emitted by the base. */
    emit<TEvent extends TOwnEventName<TChannel>>(
      event: TEvent,
      payload: TChannel["events"][TEvent]
    ): void;
    /** Prepares an operation of the adapter, engaged after validation (C.3). */
    perform<TOperation extends TOperationName<TChannel>>(
      operation: TOperation,
      payload: TChannel["commands"][TOperation]
    ): void;
    /** Queries a Channel declared in the dependencies (P2). */
    query<
      TToken extends TDependencyToken<TDependencies, "queries">,
      TQuery extends keyof TTokenChannel<TToken>["queries"] & string
    >(
      token: TToken,
      name: TQuery,
      params: TTokenChannel<TToken>["queries"][TQuery]["params"]
    ): TTokenChannel<TToken>["queries"][TQuery]["result"];
    /** Whether the trigger of this unit grants the right to command (D18). */
    mayCommand(): boolean;
  }
  & (TPart extends "interface" ? {
      /**
       * Commands a Channel declared in `triggers` (user interface only, D18):
       * fails the unit when the trigger grants no right — check `mayCommand()`.
       */
      trigger<
        TToken extends TDependencyToken<TDependencies, "triggers">,
        TCommand extends keyof TTokenChannel<TToken>["commands"] & string
      >(
        token: TToken,
        command: TCommand,
        payload: TTokenChannel<TToken>["commands"][TCommand]
      ): void;
    }
    : unknown);

/**
 * Resources an operation holds on the host beyond its engagement (a listener
 * of exit guard): the base releases them on `release` or at the end of the root.
 */
export type TAdapterHolds = {
  hold(key: string, dispose: () => void): void;
  release(key: string): void;
};

/**
 * A treatment of a description, keyed in a mapped type, where method syntax
 * is not available: the type of a method, extracted, keeps its bivariance, so
 * that a concrete adapter satisfies its base under `strictFunctionTypes` (ADR-14).
 *
 * @internal
 */
export type TBivariantTreatment<TArguments extends readonly unknown[], TResult> = {
  treat(...arguments_: TArguments): TResult;
}["treat"];

/** A notification of the host, as an adapter describes it. */
export type TNotificationDescription<TReaction, TCaptured> = {
  /**
   * Where the host emits it: the window, the document, or the list of a media
   * query (ADR-38). A host without `matchMedia` emits nothing for a media
   * query: the adapter then reads it as unknown.
   */
  readonly target: "window" | "document" | { readonly media: string };
  /** Type of the event of the host. */
  readonly type: string;
  /**
   * `closed-world`: qualified by the operations that declare they produce it (C.4).
   * `unknown`: never correlatable; always admitted with an unknown antecedent.
   */
  readonly origin: "closed-world" | "unknown";
  /**
   * Whether the occurrence is a fact of this source (ADR-37): a key press that
   * is no declared shortcut, a change of storage outside the perimeter. An
   * occurrence refused here is neither captured nor admitted. A pure function
   * of the event, which it does not modify. All are admitted by default.
   */
  admits?(event: Event): boolean;
  /**
   * Coalescing (D19, ADR-38): with `"frame"`, only the last occurrence of each
   * frame of display is admitted; the others are abandoned, and counted
   * (`coalesced`), never merged nor given a cause. Admitted one by one otherwise.
   */
  readonly coalesce?: "frame";
  /** Captures the occurrence as detached values (A3.d): no reference of the host. */
  capture(event: Event): TCaptured;
  /** Treatment of the admitted occurrence. */
  react(
    captured: TCaptured,
    reaction: TReaction,
    classification: TNotificationClassification,
    /** Occurrences abandoned in its frame before this one (0 without coalescing). */
    coalesced: number
  ): void;
};

/** An operation on the host, as an adapter describes it. */
// The treatments of a description are written as methods: bivariant in their
// parameters, so that a concrete adapter satisfies its base under
// `strictFunctionTypes` (ADR-14).
export type TOperationDescription<TReaction, TPayload, TResult, TNotification extends string> = {
  /**
   * Validates or normalizes the request inside the unit that performs it,
   * before anything is engaged: throwing fails that unit (G7), and nothing is
   * written to the host. A pure function of the payload.
   */
  prepare?(payload: TPayload): TPayload;
  /**
   * The effect on the host, engaged after validation (C.3). Returns the result
   * captured as detached values; throws on failure (the base emits `failed`).
   */
  effect(payload: TPayload, holds: TAdapterHolds): TResult;
  /** Treatment of the result, in the unit of its correlated admission (G8). */
  react?(result: TResult, reaction: TReaction): void;
  /**
   * The notification of the host this operation may produce (closed world,
   * C.4): the notification is its result, and the base waits for it at most
   * `within` milliseconds before reporting the operation as failed, with the
   * reason `unnotified`.
   */
  readonly produces?: {
    readonly notification: TNotification;
    readonly within: number;
    readonly unnotified: string;
  };
};

/**
 * The description of an adapter (ADR-36): what it reads, what it observes,
 * what it does on the host and what it answers. The base class executes it;
 * the adapter contains no execution logic of its own.
 */
export type TAdapterDescription<
  TPart extends TAdapterPart,
  TChannel extends TAdapterChannelDefinition,
  TObservation,
  TDependencies extends TValidAdapterDependencies<TPart>,
  TReading,
  TNotifications extends string = string
> = {
  /** Reads the host, as detached values: at creation and for `refresh`. */
  read(): TReading;
  /** The observation integrated at creation, published only if startup validates. */
  initial(reading: TReading): TObservation;
  /** Treatment of the start of the adapter, admitted after startup as an independent fact (A5.c). */
  started?(reaction: TAdapterReaction<TPart, TChannel, TObservation, TDependencies>): void;
  /** Common trunk: what `refresh` integrates, then what `refreshed` announces. */
  readonly refresh: {
    react(
      reading: TReading,
      reaction: TAdapterReaction<TPart, TChannel, TObservation, TDependencies>
    ): void;
    refreshed(reading: TReading, observation: TObservation): TChannel["events"]["refreshed"];
  };
  /** The Events of the adapter's own Channel (D16), each exactly once. */
  readonly events: { readonly [TEvent in TOwnEventName<TChannel>]: true };
  readonly notifications?: {
    readonly [TName in TNotifications]: TNotificationDescription<
      TAdapterReaction<TPart, TChannel, TObservation, TDependencies>,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      any
    >;
  };
  /** One operation per Command of the Channel, besides `refresh` — no more, no less. */
  readonly operations: {
    readonly [TOperation in TOperationName<TChannel>]: TOperationDescription<
      TAdapterReaction<TPart, TChannel, TObservation, TDependencies>,
      TChannel["commands"][TOperation],
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      any,
      TNotifications
    >;
  };
  /** One answer per Query of the Channel, computed from the integrated observation only (C.5). */
  readonly queries: {
    readonly [TQuery in keyof TChannel["queries"]]: TBivariantTreatment<
      [observation: TObservation, params: TChannel["queries"][TQuery]["params"]],
      TChannel["queries"][TQuery]["result"]
    >;
  };
  /** Treatments of the Events listened to, one per declared `(Channel, Event)` it handles. */
  readonly listen?: {
    readonly [TNamespace in TDependencyToken<TDependencies, "listens">["namespace"]]?: {
      readonly [
        TEvent in keyof TTokenChannel<
          Extract<TDependencyToken<TDependencies, "listens">, { readonly namespace: TNamespace }>
        >["events"]
      ]?: TBivariantTreatment<
        [
          payload: TTokenChannel<
            Extract<TDependencyToken<TDependencies, "listens">, { readonly namespace: TNamespace }>
          >["events"][TEvent],
          reaction: TAdapterReaction<TPart, TChannel, TObservation, TDependencies>
        ],
        void
      >;
    };
  };
};
