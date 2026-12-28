import { BonsaiError, type TBonsaiErrorOptions } from "@bonsai/error";

/**
 * Stable error codes for namespace invariant violations. A duplicate
 * namespace is impossible in a manifest (an object key, TS1117), and two
 * Channels of one namespace are refused by the kernel (`DUPLICATE_NAMESPACE`).
 */
export type TBonsaiNamespaceErrorCode =
  | "NAMESPACE_INVALID_FORMAT"
  | "NAMESPACE_RESERVED"
  | "NAMESPACE_UNKNOWN_REFERENCE"
  | "FEATURE_MISSING_CHANNEL"
  | "FEATURE_CHANNEL_NAMESPACE_MISMATCH"
  | "FEATURE_DEPENDENCY_NOT_QUERIED";

/**
 * Manifest violation detected at runtime (phases 0a–0c, ADR-08).
 *
 * A `BonsaiError` (ADR-05): codes are stable and meant to be matched by consumers.
 */
export class BonsaiNamespaceError extends BonsaiError {
  override readonly name: string = "BonsaiNamespaceError";
  declare readonly code: TBonsaiNamespaceErrorCode;

  constructor(
    code: TBonsaiNamespaceErrorCode,
    message: string,
    options: TBonsaiErrorOptions = {}
  ) {
    super(
      code,
      message,
      options
    );
  }
}
