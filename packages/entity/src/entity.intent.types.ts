import type { Entity } from "./entity.class";
import type { TJsonSerializable } from "./entity.state.types";

/**
 * Form of an intent: `namespace:verbNoun` (ADR-12, I104). The Entity checks the
 * form only; the Feature, which knows its namespace, checks the prefix.
 */
export type TIntentForm = `${string}:${string}`;

/**
 * Any Entity, whatever its state and intents. The intent list is `any` so that
 * it also satisfies the namespace constraint of `Feature` (ADR-12).
 */
export type TAnyEntity = Entity<TJsonSerializable, any>;

/**
 * Extracts the closed list of intents of a concrete Entity class (ADR-12).
 *
 * @example
 *   type TCartIntent = TEntityIntent<CartEntity>;  // = "cart:addItem" | "cart:removeItem"
 */
export type TEntityIntent<TEntity extends TAnyEntity> = TEntity extends
  Entity<TJsonSerializable, infer Intent> ? Intent : never;
