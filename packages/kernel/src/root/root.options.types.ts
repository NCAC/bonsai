import type { TTraceEntry } from "../types/kernel.trace.types";

/** The options of a root, fixed by the Application at its creation. */
export type TRootOptions = {
  /** Causal bound fixed by the Manifest (D9). */
  readonly causalBound: number;
  /** Threshold above which a unit or a drain is reported (ADR-35). Default: 50 ms. */
  readonly longUnitMs?: number;
  /** Host document: distributable resources are admitted from it and parts materialized in it (lot M4). */
  readonly document?: Document;
  /** Clock in milliseconds. Default: `performance.now()`. Injected by tests. */
  readonly now?: () => number;
  /**
   * Technical sink, outside the application transport (O2): receives every
   * trace entry as it is written. It admits nothing and must not drive the
   * root; an error it throws is ignored. `reportToConsole` is the default
   * sink of an Application in development.
   */
  readonly onTrace?: (entry: TTraceEntry) => void;
  /**
   * Number of entries the trace keeps (ADR-40): a ring buffer, the oldest go
   * first. `onTrace` still receives every entry. Default: 1 000.
   */
  readonly traceLimit?: number;
};
