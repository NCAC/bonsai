/**
 * @bonsai/entity — Entity base class
 *
 * The Entity describes the domain state of a Feature (theory 11.3, A4.a):
 *   - its initial state (`defineInitialState`)
 *   - its business invariants (`invariants`), verified by the kernel at the
 *     successful end of every validation unit that touched the state
 *   - its read methods (`query`-style getters), which read the current state
 *
 * The state itself is **owned by the kernel** (migration lot M6.1): it lives in
 * the root, is mutated only through the handler context (`context.mutate`), and is
 * journaled so that a failed unit leaves it intact (G7). The Entity holds no
 * mutable state and no `mutate` method: a mutation outside a unit is not
 * expressible (A5.a).
 *
 * `state` is readable only while a handler of the owning Feature is running
 * (the Feature binds the Entity to the kernel's current state for the duration
 * of the handler). Anywhere else it throws: the current state is observed
 * through a Query (G5), never by holding the Entity.
 *
 * Notifications `on<Key>EntityUpdated` / `onAnyEntityUpdated` are not sent by
 * the Entity any more: after a mutation the Feature delivers them to itself as
 * a deferred local message (G5, D8). An Entity never knows its Feature (I6).
 */

export { Entity } from "./entity.class";
export { describeEntity } from "./entity.description";
export type { TAnyEntity, TEntityIntent, TIntentForm } from "./entity.intent.types";
export type { TEntityEvent, TEntityRecipe, TMutationParams } from "./entity.mutation.types";
export { bindEntityState } from "./entity.state-binding";
export type { TEntityInvariant, TEntityState, TJsonSerializable } from "./entity.state.types";
export type { TEntitySchema, TSchemaIssue, TSchemaResult } from "./schema/entity.schema.types";
