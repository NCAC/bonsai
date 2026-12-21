import type { Entity } from "./entity.class";
import type { TEntityInvariant, TJsonSerializable } from "./entity.state.types";

/**
 * @internal Framework use only (`@bonsai/feature`).
 *
 * What the kernel needs to own the state of an Entity: its name, its initial
 * state and its invariants.
 */
export function describeEntity<TStructure extends TJsonSerializable>(
  entity: Entity<TStructure>
): {
  readonly name: string;
  readonly initial: TStructure;
  readonly invariants: ReadonlyArray<TEntityInvariant<TStructure>>;
} {
  return {
    name: entity.constructor.name,
    initial: entity.initialState,
    invariants: entity.invariants
  };
}
