/**
 * Options of a `BonsaiError`, after its code and message.
 */
export type TBonsaiErrorOptions = {
  /** Namespace or name of the component involved. */
  readonly component?: string;
  /** Actionable hint for the developer. */
  readonly suggestion?: string;
  /** Original error this one reports (standard `Error.cause`). */
  readonly cause?: unknown;
};
