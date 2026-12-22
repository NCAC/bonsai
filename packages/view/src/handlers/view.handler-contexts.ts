import type { TUnitContext } from "@bonsai/kernel";
import type { LocalStateHolder } from "../local/view.local-state";
import type { TViewContract } from "../view.contract.types";
import { parseNamespacedKey } from "../view.namespaced-key";
import type { TEventContext, TFactContext, TLocalContext } from "./view.handlers.types";

/** What every View handler can do: read the cause, ask Queries. */
function queryContextOf(context: TUnitContext): Record<string, unknown> {
  return {
    cause: context.cause,
    query: (key: string, parameters: unknown) => {
      const { namespace, name } = parseNamespacedKey(key);
      return context.query(
        namespace,
        name,
        parameters
      );
    }
  };
}

/** Read access to the local state (ADR-17). */
function withLocalRead(
  target: Record<string, unknown>,
  local: LocalStateHolder
): Record<string, unknown> {
  return Object.defineProperty(
    target,
    "local",
    {
      enumerable: true,
      get: () => local.value
    }
  );
}

/** Read and write access to the local state, when the View declares one (ADR-17). */
function withLocalAccess(
  target: Record<string, unknown>,
  context: TUnitContext,
  local: LocalStateHolder
): Record<string, unknown> {
  if (!local.declared) return target;
  withLocalRead(target, local);
  target["updateLocal"] = (recipe: (draft: Record<string, unknown>) => void) =>
    local.update(context, recipe);
  return target;
}

/** Context given to the handler of an Event (D18): the cause and Queries, no `trigger`. */
export function eventContextOf<TContract extends TViewContract = TViewContract>(
  context: TUnitContext,
  local: LocalStateHolder
): TEventContext<TContract> {
  return withLocalAccess(
    queryContextOf(context),
    context,
    local
  ) as TEventContext<TContract>;
}

/** Context given to the handler of a host fact: the Event context, plus `trigger`. */
export function factContextOf<TContract extends TViewContract = TViewContract>(
  context: TUnitContext,
  local: LocalStateHolder
): TFactContext<TContract> {
  const target = withLocalAccess(
    queryContextOf(context),
    context,
    local
  );
  target["trigger"] = (key: string, payload: unknown) => {
    const { namespace, name } = parseNamespacedKey(key);
    context.trigger(
      namespace,
      name,
      payload
    );
  };
  return target as TFactContext<TContract>;
}

/**
 * Context given to a callback `onLocal{Key}Updated` (ADR-17): reads and Queries
 * only. Called only on a change, hence for a View that declares a local state.
 */
export function localContextOf<TContract extends TViewContract = TViewContract>(
  context: TUnitContext,
  local: LocalStateHolder
): TLocalContext<TContract> {
  return withLocalRead(queryContextOf(context), local) as TLocalContext<TContract>;
}
