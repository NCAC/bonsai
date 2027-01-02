/**
 * Test access to the Entity of a Feature.
 *
 * `Feature.entity` is `protected` (I6): no application code can reach it.
 * The unit tests that observe the state after a Command go through this
 * helper — an explicit structural cast, reserved for `tests/`.
 */

import type { TAnyEntity } from "@bonsai/entity";
import type { Feature } from "@bonsai/feature";
import type { TChannelDefinition } from "@bonsai/kernel";

export function entityOf<TEntity extends TAnyEntity>(
  feature: Feature<TEntity, TChannelDefinition, string>
): TEntity {
  return (feature as unknown as { entity: TEntity }).entity;
}
