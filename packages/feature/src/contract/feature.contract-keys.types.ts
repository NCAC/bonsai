import type { TFeatureContract, TQueryableContract } from "./feature.contract.types";

/**
 * Flattens every `listens` of the contract into a union of `"ns:event"` keys.
 *
 * @example
 *   TFlatListens<{ cart: { listens: ["itemAdded"] }; user: { listens: ["profileUpdated"] } }>
 *   → "cart:itemAdded" | "user:profileUpdated"
 */
export type TFlatListens<TContract extends TFeatureContract> = {
  [Namespace in keyof TContract & string]: TContract[Namespace]["listens"][number] extends infer EventName
    ? EventName extends string
      ? `${Namespace}:${EventName}`
      : never
    : never;
}[keyof TContract & string];

/** Flattens every `triggers` into a union of `"ns:cmd"` keys. */
export type TFlatTriggers<TContract extends TFeatureContract> = {
  [Namespace in keyof TContract & string]: TContract[Namespace]["triggers"][number] extends infer CommandName
    ? CommandName extends string
      ? `${Namespace}:${CommandName}`
      : never
    : never;
}[keyof TContract & string];

/** Flattens every `queries` into a union of `"ns:req"` keys. */
export type TFlatQueries<TContract extends TQueryableContract> = {
  [Namespace in keyof TContract & string]: TContract[Namespace]["queries"][number] extends infer QueryName
    ? QueryName extends string
      ? `${Namespace}:${QueryName}`
      : never
    : never;
}[keyof TContract & string];
