/**
 * State of one Root, shared by the modules that realise it: registry, queue,
 * trace and unit in progress (G6: one of each per Root). The `Root` class
 * holds it in a private field and never hands it out.
 *
 * @internal
 */

import type { TCorrelationToken } from "../types/kernel.contexts.types";
import type { TTraceEntry } from "../types/kernel.trace.types";
import type { TRootOptions } from "./root.options.types";
import type {
  TChannelRecord,
  TComponentRecord,
  TDelivery,
  TResourceRecord,
  TSubscriptionRecord,
  TUnit
} from "./root.records.types";

/** Where a root stands: created, starting, started, or abandoned after a failed startup. */
export type TRootLifecycle = "created" | "starting" | "started" | "abandoned";

/** The whole state of a root: its registry, its components, its trace, its current unit. */
export type TRootState = {
  readonly id: string;
  readonly causalBound: number;
  readonly longUnitMs: number;
  readonly now: () => number;
  readonly document: Document | null;
  readonly onTrace: ((entry: TTraceEntry) => void) | undefined;
  /** Entries the trace keeps (ADR-40). */
  readonly traceLimit: number;
  /** D18: right to command, by message context (the trigger of a treatment). */
  readonly rights: Map<string, boolean>;
  /** C.4: instrumented simulation in progress, if any. */
  simulating: { element: Element; type: string; token: TCorrelationToken } | null;
  readonly registry: Map<string, TChannelRecord>;
  readonly subscriptions: TSubscriptionRecord[];
  readonly components: Map<string, TComponentRecord>;
  readonly resources: Map<string, TResourceRecord>;
  readonly queue: TDelivery[];
  /** Components with an execution in progress, innermost last (G5). */
  readonly activeComponents: TComponentRecord[];
  readonly trace: TTraceEntry[];
  counter: number;
  currentUnit: TUnit | null;
  draining: boolean;
  lifecycle: TRootLifecycle;
  readonly rootRecord: TComponentRecord;
};

let rootCounter = 0;

/** Creates the state of a new root from its options. */
export function createRootState(options: TRootOptions): TRootState {
  const state = {
    id: `r${++rootCounter}`,
    causalBound: options.causalBound,
    longUnitMs: options.longUnitMs ?? 50,
    now: options.now ?? (() => performance.now()),
    document: options.document ?? null,
    onTrace: options.onTrace,
    traceLimit: Math.max(1, Math.floor(options.traceLimit ?? 1000)),
    rights: new Map<string, boolean>(),
    simulating: null,
    registry: new Map<string, TChannelRecord>(),
    subscriptions: [],
    components: new Map<string, TComponentRecord>(),
    resources: new Map<string, TResourceRecord>(),
    queue: [],
    activeComponents: [],
    trace: [],
    counter: 0,
    currentUnit: null,
    draining: false,
    lifecycle: "created" as TRootLifecycle
  };
  // The root's existence is provided by the host, not admitted (A0.d, 7.4).
  const rootRecord: TComponentRecord = {
    handle: Object.freeze({ occurrence: nextId(state, "c"), name: "root" }),
    declaration: { name: "root" },
    parent: null,
    children: [],
    status: "ready",
    channel: null,
    subscriptions: [],
    entity: null,
    resources: [],
    params: undefined,
    designation: null
  };
  return Object.assign(state, { rootRecord });
}

/** Identifier unique within the Root, never reused. */
export function nextId(state: Pick<TRootState, "id" | "counter">, prefix: string): string {
  return `${state.id}:${prefix}${++state.counter}`;
}

/** Appends an entry to the trace, a ring buffer, and passes it to the listener, if any (ADR-40). */
export function recordTrace(state: TRootState, entry: TTraceEntry): void {
  state.trace.push(entry);
  if (state.trace.length > state.traceLimit) state.trace.shift(); // ADR-40: a ring buffer
  if (state.onTrace === undefined) return;
  try {
    state.onTrace(entry);
  } catch {
    // The sink is technical: its failure changes nothing in the model (O2).
  }
}
