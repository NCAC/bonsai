/**
 * Synchronous Queries (G5) and the read-only context of their handler (A3.g).
 *
 * @internal
 */

import { attachContext } from "../../kernel.error-context";
import { TransportError } from "../../kernel.errors";
import type { TReadContext, TUnitContext } from "../../types/kernel.contexts.types";
import { childContext } from "../root.causal-contexts";
import type { TComponentRecord, TUnitScope } from "../root.records.types";
import type { TRootState } from "../root.state";
import { captureInUnit, failUnit } from "../units/root.unit-failure";

/**
 * Answers a Query within the author's unit, refused towards a Channel the
 * author did not declare, or a target not ready or active; any failure fails
 * the author's unit (G7).
 */
export function runQuery<TResult>(
  state: TRootState,
  { author, namespace, name, params, cause, unit }: TUnitScope & {
    readonly author: TComponentRecord;
    readonly namespace: string;
    readonly name: string;
    readonly params: unknown;
  }
): TResult {
  // P2, D16: a component interacts only with what it declared.
  if (!(author.declaration.queriedNamespaces ?? []).includes(namespace)) {
    return failUnit(
      unit,
      new TransportError(
        "UNDECLARED_DEPENDENCY",
        `${author.handle.name} does not declare the Channel "${namespace}" among the ones it queries`
      )
    );
  }
  const channel = state.registry.get(namespace);
  if (channel === undefined || !channel.alive) {
    return failUnit(
      unit,
      new TransportError("UNKNOWN_TARGET", `no Channel "${namespace}" in this root`)
    );
  }
  const target = channel.owner;
  const handler = target.declaration.channel?.queries?.[name];
  if (handler === undefined) {
    return failUnit(
      unit,
      new TransportError("UNDECLARED_MESSAGE", `query "${namespace}:${name}" not declared`)
    );
  }
  if (target.status !== "ready") {
    return failUnit(
      unit,
      new TransportError("TARGET_NOT_READY", `${target.handle.name} is not ready (C.1)`)
    );
  }
  if (state.activeComponents.includes(target)) {
    return failUnit(
      unit,
      new TransportError("TARGET_ACTIVE", `${target.handle.name} has an execution in progress (G5)`)
    );
  }
  const context = childContext(state, cause);
  if (context.depth > state.causalBound) {
    return failUnit(
      unit,
      new TransportError(
        "CAUSAL_BOUND",
        `depth ${context.depth} exceeds bound ${state.causalBound}`
      )
    );
  }
  const value = captureInUnit(unit, params);
  state.activeComponents.push(target);
  try {
    const result = handler(
      value,
      createReadContext(state, { self: target, cause: context, unit })
    );
    return captureInUnit(unit, result) as TResult;
  } catch (error) {
    // Born while answering the Query: it carries the Query's context (ADR-04).
    attachContext(error, context);
    // Any Query failure interrupts the author's unit; no local recovery (G7).
    return failUnit(unit, error);
  } finally {
    state.activeComponents.pop();
  }
}

function createReadContext(
  state: TRootState,
  { self, cause, unit }: TUnitScope & { readonly self: TComponentRecord }
): TReadContext & TUnitContext {
  const forbidden = (operation: string) => (): never =>
    failUnit(
      unit,
      new TransportError("READ_ONLY", `${operation} forbidden while answering a Query (A3.g)`)
    );
  return {
    self: self.handle,
    cause,
    query: <TResult>(
      namespace: string,
      name: string,
      params?: unknown
    ): TResult => runQuery<TResult>(state, { author: self, namespace, name, params, cause, unit }),
    state: <TState>(): TState => {
      if (self.entity === null) return forbidden("state without Entity")();
      return self.entity.state as TState;
    },
    mutate: forbidden("mutate"),
    params: forbidden("params"),
    designation: forbidden("designation"),
    admitDistributable: forbidden("admitDistributable"),
    resolve: forbidden("resolve"),
    attributed: forbidden("attributed"),
    project: forbidden("project"),
    checkPart: forbidden("checkPart"),
    simulate: forbidden("simulate"),
    trigger: forbidden("trigger"),
    emit: forbidden("emit"),
    local: forbidden("local"),
    create: forbidden("create"),
    destroy: forbidden("destroy"),
    journal: forbidden("journal"),
    prepareEffect: forbidden("prepareEffect"),
    mayCommand: forbidden("mayCommand"),
    correlate: forbidden("correlate")
  };
}
