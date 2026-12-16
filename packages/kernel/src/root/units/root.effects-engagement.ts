/**
 * Engagement of the effects a validated unit prepared (C.3).
 *
 * @internal
 */

import { capture } from "../../kernel.capture";
import type {
  TEffectOutcome,
  TTraceEntry
} from "../../types/kernel.trace.types";
import { childContext } from "../root.causal-contexts";
import type {
  TComponentRecord,
  TEffectTarget,
  TPreparedEffect,
  TResourceRecord
} from "../root.records.types";
import { recordTrace, type TRootState } from "../root.state";

/**
 * Engages in preparation order. A synchronous failure closes the resource the
 * effect aims at and, for a part, every part below it: later effects aiming at
 * a closed resource are not attempted, the others are engaged. Sibling parts
 * are disjoint (T7), so one failing slot does not deprive the others, whatever
 * their declaration order.
 */
export function engageEffects(
  state: TRootState,
  effects: readonly TPreparedEffect[]
): void {
  if (effects.length === 0) return;
  const lines: Array<{
    effect: TPreparedEffect;
    outcome: TEffectOutcome;
    error?: unknown;
    closedBy?: number;
  }> = [];
  // Closed resources, each with the index of the failed line that closed it.
  const closedParts = new Map<TResourceRecord, number>();
  const closedKeys = new Map<TComponentRecord, Map<string, number>>();
  const closedBy = (target: TEffectTarget): number | undefined => {
    if ("part" in target) {
      for (
        let part: TResourceRecord | null = target.part;
        part !== null;
        part = part.container?.resource ?? null
      ) {
        const index = closedParts.get(part);
        if (index !== undefined) return index;
      }
      return undefined;
    }
    return closedKeys.get(target.owner)?.get(target.key);
  };
  const close = (target: TEffectTarget, index: number): void => {
    if ("part" in target) {
      closedParts.set(target.part, index);
      return;
    }
    const keys = closedKeys.get(target.owner) ?? new Map<string, number>();
    keys.set(target.key, index);
    closedKeys.set(target.owner, keys);
  };
  for (const effect of effects) {
    const closingLine = closedBy(effect.target);
    if (closingLine !== undefined) {
      lines.push({ effect, outcome: "not-attempted", closedBy: closingLine });
      continue;
    }
    try {
      effect.run();
      lines.push({ effect, outcome: "engaged" });
    } catch (error) {
      close(effect.target, lines.length);
      lines.push({ effect, outcome: "failed", error });
    }
  }
  // The engagement report is admitted to each living owner that declares it, as a
  // correlated result carrying its own lines only (C.3); the trace keeps the whole list.
  const owners = [...new Set(lines.map((line) => line.effect.owner))];
  const admitted = new Set<TComponentRecord>();
  const abandoned: TTraceEntry[] = [];
  for (const owner of owners) {
    if (
      owner.status === "destroyed" ||
      owner.spec.locals?.["$effects"] === undefined
    )
      continue;
    const own = lines.filter((line) => line.effect.owner === owner);
    const child = childContext(state, own[0]!.effect.context);
    if (child.depth > state.causalBound) {
      abandoned.push({
        type: "admission-abandoned",
        reason: "causal bound",
        name: "$effects"
      });
      continue;
    }
    admitted.add(owner);
    state.queue.push({
      kind: "local",
      target: owner,
      name: "$effects",
      payload: capture(
        own.map(({ effect, outcome }) => ({ label: effect.label, outcome }))
      ),
      context: child
    });
  }
  recordTrace(state, {
    type: "effects",
    report: lines.map(({ effect, outcome, error, closedBy: closingLine }) => ({
      owner: effect.owner.handle.name,
      label: effect.label,
      outcome,
      ...(outcome === "failed" ? { error } : {}),
      ...(closingLine === undefined ? {} : { closedBy: closingLine }),
      context: effect.context,
      admitted: admitted.has(effect.owner)
    }))
  });
  for (const entry of abandoned) recordTrace(state, entry);
}
