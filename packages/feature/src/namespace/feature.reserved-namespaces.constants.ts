/**
 * Namespaces reserved by the framework — forbidden to application Features.
 *
 *   - `local`  : localState key in namespaced data (I57, ADR-17)
 *   - `router` : framework navigation Feature, instantiated by Application (I28, ADR-13)
 *
 * Non-configurable framework constant. Any future extension changes this
 * constant and propagates through the derived types (I71).
 */
export const RESERVED_NAMESPACES = ["local", "router"] as const;
