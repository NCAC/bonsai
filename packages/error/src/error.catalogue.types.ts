/**
 * An entry of the catalogue of errors (ADR-42).
 */
export type TErrorEntry = {
  /** Rule of the theory, invariant or ADR that the error enforces. */
  readonly rule: string;
  /** When the error is raised. */
  readonly when: string;
  /** What to do: the default `suggestion` of the error. */
  readonly remedy: string;
};
