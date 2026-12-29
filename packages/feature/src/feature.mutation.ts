import type { TEntityEvent, TEntityRecipe, TMutationParams } from "@bonsai/entity";
import type { TUnitContext } from "@bonsai/kernel";

/**
 * `context.mutate` of a Feature (ADR-10): the recipe is applied by the kernel
 * to the Entity it owns; a change is described as a `TEntityEvent` and
 * notified by a deferred local message (G5, D8). A recipe that changes nothing
 * notifies nothing.
 *
 * @internal
 */
export function entityMutation(
  context: TUnitContext,
  notification: string
): (
  intent: string,
  paramsOrRecipe: TMutationParams | TEntityRecipe<any>,
  maybeRecipe?: TEntityRecipe<any>
) => TEntityEvent<any> | null {
  return (
    intent,
    paramsOrRecipe,
    maybeRecipe
  ) => {
    const params = typeof paramsOrRecipe === "function" ? null : paramsOrRecipe;
    const recipe = typeof paramsOrRecipe === "function" ? paramsOrRecipe : maybeRecipe!;
    const change = context.mutate<any>(recipe);
    if (change === null) return null; // no-op: no notification
    const event: TEntityEvent<any> = {
      intent,
      payload: params?.payload,
      context: context.cause,
      // Keys derived from the first path segment of each patch (I97)
      changedKeys: [...new Set(change.patches.map((patch) => String(patch.path[0])))],
      patches: [...change.patches],
      inversePatches: [...change.inversePatches],
      previousState: change.previous,
      nextState: change.next,
      timestamp: Date.now()
    };
    context.local(notification, event);
    return event;
  };
}

/**
 * The local message by which the DevTools restore the state of an Entity
 * (ADR-40). Reserved: no component declares it.
 *
 * @internal
 */
export const RESTORE_ENTITY = "bonsai.restoreEntity";

/**
 * Restores the state of an Entity as a mutation (I96): rewritten key by key,
 * only the keys that differ, so that `changedKeys` stays exact (I97) and the
 * handlers by key run as after any change. The intent is `devtools:restore`;
 * the schema and the invariants check the result at the end of the unit (A4.a).
 *
 * @internal
 */
export function restoreEntity(
  context: TUnitContext,
  notification: string,
  state: unknown
): void {
  const next = state as Readonly<Record<string, unknown>>;
  const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
  entityMutation(context, notification)("devtools:restore", (draft: Record<string, unknown>) => {
    for (const key of Object.keys(draft)) {
      if (!Object.prototype.hasOwnProperty.call(next, key)) delete draft[key];
    }
    for (const [key, value] of Object.entries(next)) {
      if (!same(draft[key], value)) draft[key] = JSON.parse(JSON.stringify(value)) as unknown;
    }
  });
}
