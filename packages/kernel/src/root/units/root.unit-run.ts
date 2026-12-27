/**
 * Validation units (9.13): a treatment runs in one unit, which either
 * validates, then publishes its deferred messages and engages its effects,
 * or fails and restores everything it journaled (G7).
 *
 * @internal
 */

import { attachContext } from "../../kernel.error-context";
import { InvariantError, TransportError } from "../../kernel.errors";
import type {
  TCausalContext,
  TEntityDefinition,
  TInvariantIssue
} from "../../types/kernel.component.types";
import type { TUnitContext } from "../../types/kernel.contexts.types";
import { createUnitContext } from "../contexts/root.unit-context";
import type { TComponentRecord, TUnit } from "../root.records.types";
import { recordTrace, type TRootState } from "../root.state";
import { engageEffects } from "./root.effects-engagement";

/** Runs `body` in a new unit owned by `owner`; returns the failure, or `null` once validated. */
export function runUnit(
  state: TRootState,
  { owner, cause, body, right = false }: {
    readonly owner: TComponentRecord;
    readonly cause: TCausalContext;
    readonly body: (context: TUnitContext) => void;
    /** D18: whether the trigger of this unit grants the right to command. */
    readonly right?: boolean;
  }
): { error: unknown } | null {
  const startedAt = state.now();
  const unit: TUnit = {
    open: true,
    staged: [],
    undo: [],
    effects: [],
    touched: new Set(),
    restitutions: [],
    right,
    poisoned: null
  };
  state.currentUnit = unit;
  state.activeComponents.push(owner);
  let failure: { error: unknown } | null = null;
  try {
    body(createUnitContext(state, { self: owner, cause, unit }));
  } catch (error) {
    failure = { error };
  } finally {
    state.activeComponents.pop();
    unit.open = false;
    state.currentUnit = null;
  }
  // A Query error or a refused submission cannot be recovered locally (G7).
  if (failure === null && unit.poisoned !== null) {
    // The author intercepted a Query failure: the unit fails anyway (G7).
    failure = {
      error: new TransportError(
        "UNRECOVERABLE",
        "Query refusée ou en échec : l'unité est annulée et ne peut pas reprendre localement (G7)",
        unit.poisoned.error
      )
    };
  }
  if (failure === null) failure = checkInvariants(unit);
  if (failure !== null) {
    attachContext(failure.error, cause);
    // An intercepted refusal reported by UNRECOVERABLE is also dated (ADR-04).
    if (unit.poisoned !== null) attachContext(unit.poisoned.error, cause);
    for (let index = unit.undo.length - 1; index >= 0; index--) {
      try {
        unit.undo[index]!();
      } catch {
        // Undo must not throw; a failing undo is a kernel defect.
      }
    }
    recordTrace(state, {
      type: "unit-failed",
      owner: owner.handle.name,
      context: cause,
      error: failure.error
    });
    reportLongRun(state, {
      type: "long-unit",
      startedAt,
      owner: owner.handle.name,
      context: cause
    });
    return failure;
  }
  for (const entry of unit.restitutions) recordTrace(state, entry);
  state.queue.push(...unit.staged);
  engageEffects(state, unit.effects);
  reportLongRun(state, { type: "long-unit", startedAt, owner: owner.handle.name, context: cause });
  return null;
}

/** A4.a: business invariants of every Entity touched by the unit. */
function checkInvariants(unit: TUnit): { error: unknown } | null {
  for (const record of unit.touched) {
    if (record.status === "destroyed" || record.entity === null) continue;
    const failure = checkEntityState(record.entity.definition, record.entity.state);
    if (failure !== null) return failure;
  }
  return null;
}

/**
 * A4.a: the invariants of an Entity, checked on a state — its own at the end
 * of a unit, or a candidate before a restoration (ADR-40).
 */
export function checkEntityState(
  definition: TEntityDefinition<unknown>,
  state: unknown
): { error: unknown } | null {
  for (const invariant of definition.invariants ?? []) {
    let result: boolean | ReadonlyArray<TInvariantIssue>;
    try {
      result = invariant.check(state);
    } catch (error) {
      return { error };
    }
    const issues = typeof result === "boolean" ? [] : result;
    if (result === false || issues.length > 0) {
      return {
        error: new InvariantError(
          definition.name,
          invariant.name,
          issues
        )
      };
    }
  }
  return null;
}

/** A run measured against the threshold of ADR-35: a unit, or a drain of the queue. */
type TLongRunReport =
  | {
    readonly type: "long-unit";
    readonly startedAt: number;
    readonly owner: string;
    readonly context: TCausalContext;
  }
  | {
    readonly type: "long-drain";
    readonly startedAt: number;
    readonly units: number;
    readonly context: TCausalContext;
  };

/** Reports a unit or a drain longer than the threshold (ADR-35, O2). */
export function reportLongRun(state: TRootState, report: TLongRunReport): void {
  const durationMs = state.now() - report.startedAt;
  if (durationMs <= state.longUnitMs) return;
  if (report.type === "long-unit") {
    recordTrace(state, {
      type: report.type,
      owner: report.owner,
      context: report.context,
      durationMs
    });
  } else {
    recordTrace(state, {
      type: report.type,
      units: report.units,
      context: report.context,
      durationMs
    });
  }
}
