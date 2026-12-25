/**
 * @bonsai/view — View contract types (ADR-14, ADR-18)
 *
 * The contract a View class is written against: Features it uses, UI keys it
 * declares, creation parameters its Composer must give, its local state, and the structural
 * type orchestrating components rely on. Types only.
 *
 * Invariants:
 *   I36 — A View never composes other Views directly (only declares Composers)
 *   I87 — object key ≡ namespace of the referenced Feature
 */

import type { TComposerClass } from "@bonsai/composer";
import type { TAdapterContract, TFeatureContract } from "@bonsai/feature";
import type { TLocalState } from "./local/view.local.types";
import type { TUIContract } from "./ui/view.ui-contract.types";
import type { View } from "./view.class";

/** Creation parameters of a View: values only (A3.d), given by its Composer. */
export type TViewParams = Readonly<Record<string, unknown>>;

/**
 * Composite View contract — `features` (channel) + `ui` (DOM) + creation
 * `params` (ADR-18) + `local` state (ADR-17) + `adapters` of the host
 * (ADR-36). A single generic on the class:
 * `View<TViewContract<TFeatures, TUI, TParams, TLocal, TAdapters>>`.
 * `TParams` defaults to no parameters: the Composer then gives none.
 * `TLocal` defaults to no local state: the handlers then have no `local`.
 * `TAdapters` defaults to no adapter: `get adapters()` may then be omitted.
 */
export type TViewContract<
  TFeatures extends TFeatureContract = TFeatureContract,
  TUI extends TUIContract = TUIContract,
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  TParams extends TViewParams = {},
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  TLocal extends TLocalState = {},
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  TAdapters extends TAdapterContract = {}
> = {
  readonly features: TFeatures;
  readonly ui: TUI;
  readonly params: TParams;
  readonly local: TLocal;
  readonly adapters: TAdapters;
};

/** Creation parameters declared by the contract of a View class (ADR-18). */
export type TViewParamsOf<TView extends TViewClass> = 0 extends 1 & TView ? TViewParams
  : InstanceType<TView> extends View<infer Contract> ? Contract["params"]
  : never;

/**
 * Structural type of a concrete View class, independent of its contract.
 * Used by orchestrating components (Composer) that only depend on the
 * creation surface, not on the specific contract.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type TViewClass = abstract new (...args: any[]) => View<any>;

/** A slot of the View's part and the Composer that receives its content. */
export type TViewSlotDeclaration = {
  /** CSS selector matching exactly one element inside the View's part. */
  readonly slot: string;
  readonly composer: TComposerClass;
};
