/**
 * @bonsai/error — Error and validation infrastructure of the Bonsai framework.
 *
 * Exports:
 * - `BonsaiError`, root of every error raised by the framework (ADR-05)
 * - `invariant()`, `hardInvariant()`, `warning()`, `isDev()` (ADR-06 modes)
 * - `reasonOf()`, the reason of a failure (internal)
 * - `ERROR_CATALOGUE` and `TBonsaiErrorCode`: every code, its rule and its remedy (ADR-42)
 *
 * @packageDocumentation
 */

// ── Error hierarchy ─────────────────────────────────────────────
export { ERROR_CATALOGUE, type TBonsaiErrorCode } from "./error.catalogue";
export type { TErrorEntry } from "./error.catalogue.types";
export { BonsaiError } from "./error.class";
export type { TBonsaiErrorOptions } from "./error.options.types";
export { reasonOf } from "./error.reason";

// ── Validation functions ────────────────────────────────────────
export {
  hardInvariant,
  invariant,
  isDev,
  type TInvariantDetails,
  warning
} from "./error.invariant";
