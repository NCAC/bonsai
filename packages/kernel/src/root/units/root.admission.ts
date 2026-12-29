/**
 * Admission of an occurrence of the host or of an external system (A5.c).
 *
 * @internal
 */

import { capture } from "../../kernel.capture";
import { TransportError } from "../../kernel.errors";
import type { TCausalContext, TComponentHandle } from "../../types/kernel.component.types";
import type { TAdmission } from "../../types/kernel.contexts.types";
import { childContext, originContext } from "../root.causal-contexts";
import { recordTrace, type TRootState } from "../root.state";
import { drain } from "./root.delivery";

/**
 * The preamble mutates nothing: it checks the occurrence of life, qualifies
 * the context (C.4), captures the payload and queues a local message.
 */
export function admit(
  state: TRootState,
  { target, local, payload, admission }: {
    readonly target: TComponentHandle;
    readonly local: string;
    readonly payload: unknown;
    readonly admission: TAdmission;
  }
): void {
  if (state.lifecycle === "abandoned") {
    recordTrace(state, { type: "admission-abandoned", reason: "root abandoned", name: local });
    return;
  }
  const record = state.components.get(target.occurrence);
  if (record === undefined || record.status === "destroyed") {
    recordTrace(state, {
      type: "admission-abandoned",
      reason: "occurrence no longer alive",
      name: local
    });
    return;
  }
  if (record.declaration.locals?.[local] === undefined) {
    throw new TransportError(
      "UNDECLARED_MESSAGE",
      `local "${local}" not declared by ${record.handle.name}`
    );
  }
  let context: TCausalContext;
  if (admission.kind === "correlated") {
    if (admission.token.occurrence !== record.handle.occurrence) {
      recordTrace(state, {
        type: "admission-abandoned",
        reason: "result routed to another occurrence",
        name: local
      });
      return;
    }
    const child = childContext(state, admission.token.context);
    if (child.depth > state.causalBound) {
      // Refused at the preamble: no treatment starts, nothing is revoked (D9).
      recordTrace(state, { type: "admission-abandoned", reason: "causal bound", name: local });
      return;
    }
    context = child;
    // A correlated result continues the reaction that armed it, with its right (D18).
    state.rights.set(context.id, state.rights.get(admission.token.context.id) ?? false);
  } else {
    context = originContext(state, admission.kind === "independent" ? "spontaneous" : "unknown");
    // Only an established independent fact grants the right to command (D18, C.4).
    state.rights.set(context.id, admission.kind === "independent");
  }
  state.queue.push({
    kind: "local",
    target: record,
    name: local,
    payload: capture(payload),
    context
  });
  drain(state);
}
