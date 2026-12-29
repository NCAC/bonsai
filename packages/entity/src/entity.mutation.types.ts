import type { TCausalContext } from "@bonsai/kernel";
import type { Draft, Patch } from "immer";
import type { TJsonSerializable } from "./entity.state.types";

/**
 * Optional parameters passed to `context.mutate()`. The causal context is not a
 * parameter: the kernel attaches it to the `TEntityEvent` (ADR-04).
 */
export type TMutationParams = {
  payload?: unknown;
};

/**
 * Event describing a successful (non no-op) mutation.
 * Received by the Feature's `on<Key>EntityUpdated` / `onAnyEntityUpdated`
 * handlers, as a deferred local message.
 */
export type TEntityEvent<
  TStructure extends TJsonSerializable = TJsonSerializable
> = {
  readonly intent: string;
  readonly payload?: unknown;
  /** Causal context of the unit that mutated, established by the kernel (G8, ADR-04). */
  readonly context: TCausalContext;
  readonly changedKeys: string[];
  readonly patches: Patch[];
  readonly inversePatches: Patch[];
  readonly previousState: TStructure;
  readonly nextState: TStructure;
  readonly timestamp: number;
};

/**
 * Recipe applied to a draft of the state.
 */
export type TEntityRecipe<TStructure extends TJsonSerializable> = (
  draft: Draft<TStructure>
) => void;
