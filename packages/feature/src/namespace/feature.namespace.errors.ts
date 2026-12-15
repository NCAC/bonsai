import { BonsaiError } from "@bonsai/error";

/**
 * Stable error codes for namespace invariant violations.
 *
 * `NAMESPACE_DUPLICATE` is theoretically impossible with a manifest (TS1117
 * catches it), but the runtime safety net still raises it in case the
 * manifest is built dynamically.
 */
export type TBonsaiNamespaceErrorCode =
  | "NAMESPACE_INVALID_FORMAT"
  | "NAMESPACE_RESERVED"
  | "NAMESPACE_DUPLICATE"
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

  constructor(code: TBonsaiNamespaceErrorCode, message: string) {
    super(code, message);
  }
}
