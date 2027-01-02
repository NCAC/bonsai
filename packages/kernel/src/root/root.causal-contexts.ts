/**
 * Causal contexts, created by the kernel only (G8): an origin for a fact
 * that starts a chain, a child for every message submitted within it.
 *
 * @internal
 */

import type { TCausalContext, TOriginKind } from "../types/kernel.component.types";
import { nextId, type TRootState } from "./root.state";

/** The causal context of a new origin: a fact admitted from the host, or the startup (A5). */
export function originContext(state: TRootState, kind: TOriginKind): TCausalContext {
  const id = nextId(state, "m");
  return Object.freeze({ id, parentId: null, originId: id, originKind: kind, depth: 0 });
}

/** The causal context of a message caused by another: same origin, one level deeper (D9). */
export function childContext(state: TRootState, parent: TCausalContext): TCausalContext {
  return Object.freeze({
    id: nextId(state, "m"),
    parentId: parent.id,
    originId: parent.originId,
    originKind: parent.originKind,
    depth: parent.depth + 1
  });
}
