import type { Entity } from "./entity.class";
import type { TJsonSerializable } from "./entity.state.types";

/** Source of the current state of each bound Entity. */
const stateSources = new WeakMap<object, () => unknown>();

/**
 * @internal Framework use only (`@bonsai/feature`).
 *
 * Binds an Entity to the kernel's current state for the duration of a handler.
 * Returns the function that restores the previous binding (bindings nest when
 * a Query reaches the same Feature again).
 */
export function bindEntityState(
  entity: Entity<TJsonSerializable>,
  source: () => unknown
): () => void {
  const previous = stateSources.get(entity);
  stateSources.set(entity, source);
  return () => {
    if (previous === undefined) stateSources.delete(entity);
    else stateSources.set(entity, previous);
  };
}

/** Source of the current state of an Entity, when a handler of its Feature is running. */
export function boundStateSource(entity: object): (() => unknown) | undefined {
  return stateSources.get(entity);
}
