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
