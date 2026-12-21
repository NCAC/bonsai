import type { TUnitContext } from "@bonsai/kernel";
import type { TViewContract } from "../view.contract.types";
import { parseNamespacedKey } from "../view.namespaced-key";
import type { TEventContext, TFactContext } from "./view.handlers.types";

/** Context given to the handler of an Event (D18): the cause and Queries, no `trigger`. */
export function eventContextOf<TContract extends TViewContract = TViewContract>(
  context: TUnitContext
): TEventContext<TContract> {
  return {
    cause: context.cause,
    query: ((key: string, parameters: unknown) => {
      const { namespace, name } = parseNamespacedKey(key);
      return context.query(
        namespace,
        name,
        parameters
      );
    }) as TEventContext<TContract>["query"]
  };
}

/** Context given to the handler of a host fact: the Event context, plus `trigger`. */
export function factContextOf<TContract extends TViewContract = TViewContract>(
  context: TUnitContext
): TFactContext<TContract> {
  return {
    ...eventContextOf<TContract>(context),
    trigger: ((key: string, payload: unknown) => {
      const { namespace, name } = parseNamespacedKey(key);
      context.trigger(
        namespace,
        name,
        payload
      );
    }) as TFactContext<TContract>["trigger"]
  };
}
