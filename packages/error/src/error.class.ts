import type { TCausalContext } from "@bonsai/types";
import { ERROR_CATALOGUE, type TBonsaiErrorCode } from "./error.catalogue";
import type { TBonsaiErrorOptions } from "./error.options.types";

/**
 * BonsaiError — root of every error raised by the framework (ADR-05).
 *
 * `instanceof BonsaiError` separates a violation detected by Bonsai from an
 * error of application code, which the framework never wraps nor modifies.
 *
 * - `code`: stable identifier to match on — a symbolic code (`NOT_AUTHORIZED`)
 *   or the id of the violated invariant (`I96`), always a key of the catalogue
 *   (ADR-42). Renaming one is a breaking change.
 * - `component`: namespace or name of the component involved, `""` if none.
 * - `suggestion`: what to do — the one given where the error is raised, or the
 *   remedy of its code in the catalogue.
 * - `context`: causal context of the validation unit or Query where the error
 *   was born, attached by the kernel (ADR-04); absent outside any unit.
 */
export class BonsaiError extends Error {
  override readonly name: string = "BonsaiError";
  readonly code: TBonsaiErrorCode;
  readonly component: string;
  readonly suggestion: string;
  /** Original error, when this one reports it. */
  declare readonly cause?: unknown;
  /** Causal context where the error was born; set once by the kernel (ADR-04). */
  declare readonly context?: TCausalContext;

  constructor(
    code: TBonsaiErrorCode,
    message: string,
    options: TBonsaiErrorOptions = {}
  ) {
    const component = options.component ?? "";
    const suggestion = options.suggestion ?? ERROR_CATALOGUE[code].remedy;
    super(
      `[${code}]${component ? ` ${component}` : ""} — ${message}\n  → ${suggestion}`
    );
    this.code = code;
    this.component = component;
    this.suggestion = suggestion;
    if (options.cause !== undefined) {
      Object.defineProperty(
        this,
        "cause",
        { value: options.cause, enumerable: false, writable: false, configurable: true }
      );
    }
  }
}
