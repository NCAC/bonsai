/**
 * @bonsai/view — Behavior contract types (ADR-21, behavior.md §2.0)
 *
 * A Behavior is a reusable, blind part of the code of a View: not a
 * component. Its contract has the same fields as a View's; the View declares
 * it by its class, or by `Behavior.with(values)`. Types only.
 *
 * Invariants:
 *   I43 — keys of the View and of each of its Behaviors are disjoint
 *   I44 — the code of a Behavior designates neither its View nor the View's keys
 *   I45 — no existence, identity nor part of its own
 */

import type { TAdapterContract, TFeatureContract } from "@bonsai/feature";
import type { TLocalState } from "../local/view.local.types";
import type { TViewCallbacks } from "../render/view.template-bindings.types";
import type { TUIContract } from "../ui/view.ui-contract.types";
import type { TViewContract, TViewParams } from "../view.contract.types";
import type { Behavior } from "./behavior.class";

/**
 * Contract of a Behavior: `features`, `ui`, `params` (values given by
 * `with()`), `local` (its part of the View's local state). Same shape as a
 * View contract: the handler contexts, `bindLocal` and the callbacks are shared.
 */
export type TBehaviorContract<
  TFeatures extends TFeatureContract = TFeatureContract,
  TUI extends TUIContract = TUIContract,
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  TParams extends TViewParams = {},
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  TLocal extends TLocalState = {},
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  TAdapters extends TAdapterContract = {}
> = TViewContract<TFeatures, TUI, TParams, TLocal, TAdapters>;

/**
 * Single `implements` clause of a Behavior (I88): the handlers of its host
 * events and listened Events (optional for an Event cited in an `on` of its
 * `templates`), and the optional N1 callbacks of its local state.
 */
export type TBehaviorCallbacks<TContract extends TBehaviorContract, TTemplates = null> =
  TViewCallbacks<TContract, TTemplates>;

/** Structural type of a concrete Behavior class, independent of its contract. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type TBehaviorClass = abstract new () => Behavior<any>;

/** Creation parameters declared by the contract of a Behavior class. */
export type TBehaviorParamsOf<TClass extends TBehaviorClass> = InstanceType<TClass> extends
  Behavior<infer Contract> ? Contract["params"]
  : never;

/** A Behavior declared with its parameters: `Behavior.with(values)`. */
export type TBehaviorWith<TClass extends TBehaviorClass = TBehaviorClass> = {
  readonly behavior: TClass;
  readonly params: Readonly<TBehaviorParamsOf<TClass>>;
};

/** One entry of `get behaviors()`: a Behavior class, or a class with its parameters. */
export type TBehaviorEntry = TBehaviorClass | TBehaviorWith;
