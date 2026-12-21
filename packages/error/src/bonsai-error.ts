/**
 * @bonsai/error — Error and validation infrastructure of the Bonsai framework.
 *
 * Exports:
 * - `BonsaiError`, root of every error raised by the framework (ADR-05)
 * - `invariant()`, `hardInvariant()`, `warning()`, `isDev()` (ADR-06 modes)
 *
 * @packageDocumentation
 */

// ── Error hierarchy ─────────────────────────────────────────────
export { BonsaiError } from "./error.class";
export type { TBonsaiErrorOptions } from "./error.options.types";

// ── Validation functions ────────────────────────────────────────
export {
  hardInvariant,
  invariant,
  isDev,
  type TInvariantDetails,
  warning
} from "./error.invariant";
