import type { TAnyEntity } from "./entity.intent.types";

/**
 * Structural constraint: an Entity state must be JsonSerializable (I46).
 */
export type TJsonSerializable =
  | string
  | number
  | boolean
  | null
  | TJsonSerializable[]
  | { [key: string]: TJsonSerializable };

/**
 * Extracts the state structure (TStructure) of a concrete Entity class.
 *
 * @example
 *   type TCartState = TEntityState<CartEntity>;  // = { items: [...]; total: number }
 */
export type TEntityState<TEntity extends TAnyEntity> =
  // Inferred from `state` alone: inferring from the whole class would also
  // collect the narrower literal returned by `defineInitialState()`, and type
  // the draft as a union of both.
  TEntity extends { readonly state: infer State extends TJsonSerializable } ? State : never;

/**
 * A business invariant: `check` returns `true` when the state satisfies it.
 * Verified at the end of every validation unit that touched the state (A4.a).
 */
export type TEntityInvariant<TStructure extends TJsonSerializable> = {
  readonly name: string;
  /**
   * Method syntax on purpose: bivariant in `state`, so that a concrete Entity
   * satisfies `Entity<TJsonSerializable, …>` under `strictFunctionTypes` too.
   */
  check(state: TStructure): boolean;
};
