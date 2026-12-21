import type { TViewContract } from "../view.contract.types";
import type { TBind } from "./view.template-bindings.types";

/**
 * Typed binding helper (ADR-26): `select` receives the result of the Query,
 * the template receives the output of `select`, and `on` keeps its literal
 * keys for `TViewCallbacks`.
 *
 * ```ts
 * const items = bind<TCartViewContract>()({
 *   template: CartItemsTemplate,
 *   query: "cart:items",
 *   on: ["cart:itemAdded", "cart:itemRemoved"],
 *   select: (items) => items.filter((item) => item.quantity > 0)
 * });
 * ```
 */
export function bind<TContract extends TViewContract>(): TBind<TContract> {
  return (binding: unknown) => binding as never;
}
