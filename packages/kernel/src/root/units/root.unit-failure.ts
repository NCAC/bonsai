/**
 * Failures that the author of a unit cannot recover locally (G7): a refused
 * submission, a Query error, a value that cannot be captured. The unit is
 * poisoned, so it fails even if the author intercepts the error.
 *
 * @internal
 */

import { capture } from "../../kernel.capture";
import type { TUnit } from "../root.records.types";

/** Poisons the unit with its first such error, then throws `error`. */
export function failUnit(unit: TUnit, error: unknown): never {
  unit.poisoned = unit.poisoned ?? { error };
  throw error;
}

/** Captures `value` by copy (G2); a value that cannot be captured fails the unit. */
export function captureInUnit<TValue>(unit: TUnit, value: TValue): TValue {
  try {
    return capture(value);
  } catch (error) {
    return failUnit(unit, error);
  }
}
