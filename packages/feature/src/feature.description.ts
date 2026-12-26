import type { TManifestEntry } from "@bonsai/kernel";
import type { Feature } from "./feature.class";

/** Key of the method through which a Feature describes itself to the kernel. */
export const DESCRIBE = Symbol("bonsai.feature.describe");

/**
 * @internal Framework use only (`Application`).
 *
 * Builds the description the kernel needs to create the Feature as a child of
 * the root: its Channel, subscriptions, local message, Entity and initial
 * Query dependencies (D16, C.1). Creates the Entity (I22).
 */
export function describeFeature(
  feature: Feature<any, any, any, any>,
  serverState?: { readonly state: unknown }
): TManifestEntry {
  return (
    feature as unknown as { [DESCRIBE](serverState?: { readonly state: unknown }): TManifestEntry }
  )[DESCRIBE](serverState);
}
