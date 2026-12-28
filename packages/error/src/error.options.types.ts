/**
 * Options of a `BonsaiError`, after its code and message.
 */
export type TBonsaiErrorOptions = {
  /** Namespace or name of the component involved. */
  readonly component?: string;
  /** What to do, given where the error is raised; defaults to the remedy of the code (ADR-42). */
  readonly suggestion?: string;
  /** Original error this one reports (standard `Error.cause`). */
  readonly cause?: unknown;
};
