import type { TInvariant } from "@bonsai/kernel";
import type { Entity } from "./entity.class";
import type { TIntentForm } from "./entity.intent.types";
import type { TJsonSerializable } from "./entity.state.types";
import { schemaInvariant } from "./schema/entity.schema-invariant";

/**
 * @internal Framework use only (`@bonsai/feature`).
 *
 * What the kernel needs to own the state of an Entity: its name, its initial
 * state and its invariants. The schema, when there is one, becomes the first
 * invariant (ADR-11): the shape is checked before the rules that rely on it.
 */
export function describeEntity<TStructure extends TJsonSerializable>(
  entity: Entity<TStructure, TIntentForm>
): {
  readonly name: string;
  readonly initial: TStructure;
  readonly invariants: ReadonlyArray<TInvariant<TStructure>>;
} {
  return {
    name: entity.constructor.name,
    initial: entity.initialState,
    invariants: entity.schema === null
      ? entity.invariants
      : [schemaInvariant(entity.schema), ...entity.invariants]
  };
}
