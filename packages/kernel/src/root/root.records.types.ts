/**
 * Internal records of a Root: what the kernel keeps about each component,
 * resource, Channel and subscription, and about the validation unit in
 * progress. None of them leaves the kernel: the application only ever holds
 * the frozen handles.
 *
 * @internal
 */

import type {
  TCausalContext,
  TComponentDeclaration,
  TComponentHandle,
  TDeferredHandler,
  TDesignation,
  TEntityDefinition,
  TResourceHandle
} from "../types/kernel.component.types";
import type { TTraceEntry } from "../types/kernel.trace.types";

export type TComponentStatus = "initializing" | "ready" | "destroyed";

export type TComponentRecord = {
  readonly handle: TComponentHandle;
  readonly declaration: TComponentDeclaration;
  readonly parent: TComponentRecord | null;
  readonly children: TComponentRecord[];
  status: TComponentStatus;
  channel: TChannelRecord | null;
  readonly subscriptions: TSubscriptionRecord[];
  entity: { readonly definition: TEntityDefinition<unknown>; state: unknown } | null;
  /** Distributable resources and parts owned by the component (6.3–6.5). */
  readonly resources: TResourceRecord[];
  params: unknown;
  designation: TDesignation | null;
};

/** A distributable resource; a part is one whose `container` is set (6.3, 6.5). */
export type TResourceRecord = {
  readonly handle: TResourceHandle;
  readonly owner: TComponentRecord;
  readonly container: { readonly resource: TResourceRecord; readonly portion: string } | null;
  /** Portions subtracted from this resource, by the part that occupies them (6.6). */
  readonly portions: Map<string, TResourceRecord>;
  alive: boolean;
  /** Host element once materialized (admission, or engagement of the attribution). */
  element: Element | null;
};

export type TChannelRecord = {
  readonly namespace: string;
  readonly owner: TComponentRecord;
  alive: boolean;
};

export type TSubscriptionRecord = {
  readonly owner: TComponentRecord;
  readonly namespace: string;
  readonly event: string;
  readonly handler: TDeferredHandler;
  alive: boolean;
};

export type TDelivery =
  | {
    readonly kind: "command";
    readonly channel: TChannelRecord;
    readonly name: string;
    readonly payload: unknown;
    readonly context: TCausalContext;
  }
  | {
    readonly kind: "event";
    readonly subscription: TSubscriptionRecord;
    readonly name: string;
    readonly payload: unknown;
    readonly context: TCausalContext;
  }
  | {
    readonly kind: "local";
    readonly target: TComponentRecord;
    readonly name: string;
    readonly payload: unknown;
    readonly context: TCausalContext;
  };

/**
 * What an effect aims at (C.3, 11.8): a part it materializes or writes into,
 * or a resource of the host (or a request to an external system) named by
 * its owner.
 */
export type TEffectTarget =
  | { readonly part: TResourceRecord }
  | { readonly owner: TComponentRecord; readonly key: string };

export type TPreparedEffect = {
  readonly owner: TComponentRecord;
  readonly label: string;
  readonly run: () => void;
  readonly context: TCausalContext;
  readonly target: TEffectTarget;
};

export type TUnit = {
  open: boolean;
  readonly staged: TDelivery[];
  readonly undo: Array<() => void>;
  readonly effects: TPreparedEffect[];
  /** Components whose Entity was created or mutated in this unit (A4.a). */
  readonly touched: Set<TComponentRecord>;
  /** Restitutions performed by provisional destructions, traced at commit. */
  readonly restitutions: TTraceEntry[];
  /** D18: whether the trigger of this unit grants the right to command. */
  readonly right: boolean;
  poisoned: { error: unknown } | null;
};

/**
 * What a treatment carries into every kernel operation it performs: the
 * causal context it runs under and the unit it belongs to.
 */
export type TUnitScope = {
  readonly cause: TCausalContext;
  readonly unit: TUnit;
};
