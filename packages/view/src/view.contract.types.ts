/**
 * @bonsai/view — View contract types (ADR-14, ADR-18)
 *
 * The contract a View class is written against: Features it uses, UI keys it
 * declares, creation parameters its Composer must give, and the structural
 * type orchestrating components rely on. Types only.
 *
 * Invariants:
 *   I36 — A View never composes other Views directly (only declares Composers)
 *   I87 — object key ≡ namespace of the referenced Feature
 */

import type { TFeatureContract } from "@bonsai/feature";
import type { TComposerClass } from "@bonsai/composer";
import type { View } from "./bonsai-view";
import type { TUIContract } from "./ui/view.ui-elements.types";

/** Creation parameters of a View: values only (A3.d), given by its Composer. */
export type TViewParams = Readonly<Record<string, unknown>>;

/**
 * Composite View contract — `features` (channel) + `ui` (DOM) + creation
 * `params` (ADR-18). A single generic on the class: `View<TViewContract<F, U, P>>`.
 * `P` defaults to no parameters: the Composer then gives none.
 */
export type TViewContract<
  F extends TFeatureContract = TFeatureContract,
  U extends TUIContract = TUIContract,
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  P extends TViewParams = {}
> = {
  readonly features: F;
  readonly ui: U;
  readonly params: P;
};

/** Creation parameters declared by the contract of a View class (ADR-18). */
export type TViewParamsOf<V extends TViewClass> = 0 extends 1 & V
  ? TViewParams
  : InstanceType<V> extends View<infer C>
    ? C["params"]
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
