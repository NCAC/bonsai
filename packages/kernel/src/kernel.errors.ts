/**
 * Execution kernel — transport errors (G5, G7, D9).
 *
 * A transport error is not a business answer: it interrupts the author and
 * propagates to the outermost validation unit, which then fails (G7).
 *
 * Every kernel error derives from `BonsaiError` (ADR-05): stable `code`, and
 * the causal context where it was born (`context`, ADR-04). `cause` keeps its
 * standard `Error.cause` meaning: the original error being reported.
 */

import { BonsaiError } from "@bonsai/error";
import type { TInvariantIssue } from "./types/kernel.component.types";

/** Why the transport refused a message, each code with the rule it enforces. */
export type TTransportErrorCode =
  | "UNKNOWN_TARGET" // no such Channel in this root (G6)
  | "UNDECLARED_MESSAGE" // message absent from the declared contract (D16)
  | "UNDECLARED_DEPENDENCY" // Query to a Channel the author did not declare (P2, D16, I17)
  | "TARGET_NOT_READY" // Query to a target not ready (C.1)
  | "TARGET_ACTIVE" // Query to a target with an execution in progress (G5)
  | "READ_ONLY" // forbidden operation during a Query (A3.g)
  | "NOT_OWNER" // emit on a Channel one does not own (A3.e), destroy a non-child (A1.b)
  | "CAUSAL_BOUND" // depth beyond the Manifest bound (D9)
  | "NOT_CAPTURABLE" // payload that cannot be captured by value (G2, A3.d)
  | "DUPLICATE_NAMESPACE" // two Channels with the same namespace in one root
  | "NO_UNIT" // operation outside any validation unit (A5.a)
  | "UNRECOVERABLE" // a Query failure was intercepted by the author (G7)
  | "PORTION_TAKEN" // portion already attributed: parts never overlap (T7)
  | "INVALID_DESIGNATION" // designation of a part that ended, or not owned by the resolver (8.5)
  | "HOST_NOT_FOUND" // the host element to admit does not exist (D3)
  | "NOT_AUTHORIZED" // a Command of the user interface whose trigger grants no right (D18)
  | "ROOT_ABANDONED"; // the root failed to start

/** Raised when the transport refuses a message: unknown target, undeclared message, no unit… */
export class TransportError extends BonsaiError {
  override readonly name: string = "TransportError";
  declare readonly code: TTransportErrorCode;

  constructor(
    code: TTransportErrorCode,
    message: string,
    cause?: unknown
  ) {
    super(
      code,
      message,
      { cause }
    );
  }
}

/** Raised by `Root.start()` when the startup unit fails (§2.5, C.1). */
export class StartupError extends BonsaiError {
  override readonly name: string = "StartupError";
  declare readonly code: "STARTUP_FAILED";
  declare readonly cause: unknown;

  constructor(cause: unknown) {
    super(
      "STARTUP_FAILED",
      "the model under construction was abandoned (§2.5)",
      { cause }
    );
  }
}

/**
 * A business invariant is violated at the end of a validation unit (A4.a).
 * Not a transport error: the unit fails and is rolled back (G7).
 */
export class InvariantError extends BonsaiError {
  override readonly name: string = "InvariantError";
  declare readonly code: "INVARIANT_VIOLATED";
  readonly entity: string;
  readonly invariant: string;
  /** Problems reported by the invariant, such as those of a schema (ADR-11); empty otherwise. */
  readonly issues: ReadonlyArray<TInvariantIssue>;

  constructor(
    entity: string,
    invariant: string,
    issues: ReadonlyArray<TInvariantIssue> = []
  ) {
    super(
      "INVARIANT_VIOLATED",
      `invariant "${invariant}" violated at the end of the validation unit (A4.a)${
        describeIssues(issues)
      }`,
      { component: entity }
    );
    this.entity = entity;
    this.invariant = invariant;
    this.issues = issues;
  }
}

/** `: items.0.quantity — message; total — message` for the error message, or nothing. */
function describeIssues(issues: ReadonlyArray<TInvariantIssue>): string {
  if (issues.length === 0) return "";
  return `: ${
    issues.map((issue) => (issue.path === "" ? issue.message : `${issue.path} — ${issue.message}`))
      .join("; ")
  }`;
}

/** Why the Manifest cannot be ordered. */
export type TManifestErrorCode =
  | "UNKNOWN_DEPENDENCY" // an initial dependency names no namespace of the Manifest (C.1)
  | "CYCLIC_DEPENDENCIES"; // initial dependencies form a cycle (C.1)

/** The Manifest cannot be ordered: unknown or cyclic initial dependency (C.1). */
export class ManifestError extends BonsaiError {
  override readonly name: string = "ManifestError";
  declare readonly code: TManifestErrorCode;

  constructor(code: TManifestErrorCode, message: string) {
    super(code, message);
  }
}
