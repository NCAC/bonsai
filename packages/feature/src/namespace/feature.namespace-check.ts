import type { ReservedNamespace } from "./feature.manifest.types";
import { BonsaiNamespaceError } from "./feature.namespace.errors";
import { RESERVED_NAMESPACES } from "./feature.reserved-namespaces.constants";

const CAMEL_CASE_PATTERN = /^[a-z][a-zA-Z]*$/;

/** Runtime camelCase format check. */
export function isCamelCaseNamespace(namespace: string): boolean {
  return CAMEL_CASE_PATTERN.test(namespace);
}

/** Runtime reserved-name check. */
export function isReservedNamespace(namespace: string): namespace is ReservedNamespace {
  return (RESERVED_NAMESPACES as readonly string[]).includes(namespace);
}

/**
 * Safety net — checks format + reservation at runtime.
 *
 * Called by the `Feature` constructor (immutable from construction) and by
 * `Application.start()` (whole-manifest validation). Throws
 * `BonsaiNamespaceError` with a stable code.
 */
export function assertValidNamespace(
  namespace: string,
  options?: { readonly framework?: boolean }
): void {
  if (typeof namespace !== "string" || namespace.length === 0) {
    throw new BonsaiNamespaceError(
      "NAMESPACE_INVALID_FORMAT",
      `Namespace must be a non-empty string, received: ${String(namespace)}`
    );
  }
  if (!isCamelCaseNamespace(namespace)) {
    throw new BonsaiNamespaceError(
      "NAMESPACE_INVALID_FORMAT",
      `Namespace "${namespace}" must be camelCase (lowercase first letter, letters only)`
    );
  }
  if (isReservedNamespace(namespace) && options?.framework !== true) {
    throw new BonsaiNamespaceError(
      "NAMESPACE_RESERVED",
      `Namespace "${namespace}" is reserved by the framework`
    );
  }
}
