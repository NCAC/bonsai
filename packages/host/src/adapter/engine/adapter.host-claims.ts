import { BonsaiError } from "@bonsai/error";

/**
 * Coordination between the roots of one host (B.2, B.3, ADR-37).
 *
 * Several Applications may share a window. Each reserves, before any effect,
 * the categories it activates once per host (document, history) and the
 * perimeters of its instances (key prefixes of the storages); a reservation
 * that collides with one of another root is refused. The registry belongs to
 * the window: it neither sees nor controls scripts that are not Bonsai roots.
 *
 * @internal
 */

/** What a root reserves for one of its adapters. */
export type THostClaim = {
  readonly category: string;
  readonly namespace: string;
  /** The category has one instance per host, whatever the number of roots (B.2). */
  readonly perHost: boolean;
  /** The perimeter of an instance of a category of several instances, if any (B.3). */
  readonly perimeter: string | null;
};

type TOwnedClaim = THostClaim & { readonly owner: object };

const registry = new WeakMap<object, TOwnedClaim[]>();

/**
 * Reserves the claims of a root on a host, all or none.
 *
 * @returns the release of these claims, to call when the root stops.
 * @throws BonsaiError `HOST_ALREADY_CLAIMED` — a category of one instance per
 *   host is already active in another root; `OVERLAPPING_PERIMETERS` — a
 *   perimeter extends one of another root.
 * @internal
 */
export function claimHost(
  host: object,
  owner: object,
  claims: readonly THostClaim[]
): () => void {
  const existing = (registry.get(host) ?? []).filter((claim) => claim.owner !== owner);
  for (const claim of claims) {
    for (const other of existing) {
      if (other.category !== claim.category) continue;
      if (claim.perHost) {
        throw new BonsaiError(
          "HOST_ALREADY_CLAIMED",
          `the adapter of the category "${claim.category}" is already active in another root of this host: ` +
            `one instance per host (B.2)`
        );
      }
      if (
        claim.perimeter !== null && other.perimeter !== null &&
        (other.perimeter.startsWith(claim.perimeter) || claim.perimeter.startsWith(other.perimeter))
      ) {
        throw new BonsaiError(
          "OVERLAPPING_PERIMETERS",
          `the perimeter "${claim.perimeter}" (${claim.namespace}) overlaps "${other.perimeter}" (${other.namespace}), ` +
            `declared by another root of this host: no prefix may extend another (B.3)`
        );
      }
    }
  }
  registry.set(host, [
    ...(registry.get(host) ?? []),
    ...claims.map((claim) => ({ ...claim, owner }))
  ]);
  return () => {
    const remaining = registry.get(host)!.filter((claim) => claim.owner !== owner);
    registry.set(host, remaining);
  };
}
