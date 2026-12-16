/**
 * Creation order of the children declared by a Manifest (16.9, D14, C.1).
 *
 * @internal
 */

import { ManifestError } from "../kernel.errors";
import type { TManifestEntry } from "../types/kernel.component.types";

/**
 * Orders the entries so that each comes after its initial Query dependencies;
 * among entries without remaining dependency, declaration order decides. A
 * cycle or an unknown dependency is refused before startup (C.1).
 */
export function orderManifest(
  entries: readonly TManifestEntry[]
): TManifestEntry[] {
  const byNamespace = new Map<string, TManifestEntry>();
  for (const entry of entries) {
    if (entry.channel !== undefined)
      byNamespace.set(entry.channel.namespace, entry);
  }
  for (const entry of entries) {
    for (const dependency of entry.dependsOn ?? []) {
      if (!byNamespace.has(dependency))
        throw new ManifestError(
          "UNKNOWN_DEPENDENCY",
          `${entry.name} depends on unknown namespace "${dependency}" (C.1)`
        );
    }
  }
  const ordered: TManifestEntry[] = [];
  const placed = new Set<TManifestEntry>();
  while (ordered.length < entries.length) {
    const next = entries.find(
      (entry) =>
        !placed.has(entry) &&
        (entry.dependsOn ?? []).every((dependency) =>
          placed.has(byNamespace.get(dependency)!)
        )
    );
    if (next === undefined) {
      const blocked = entries
        .filter((entry) => !placed.has(entry))
        .map((entry) => entry.name);
      throw new ManifestError(
        "CYCLIC_DEPENDENCIES",
        `cyclic initial dependencies between ${blocked.join(", ")} (C.1)`
      );
    }
    ordered.push(next);
    placed.add(next);
  }
  return ordered;
}
