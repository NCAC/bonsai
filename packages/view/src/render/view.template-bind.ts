import type { TViewContract } from "../view.contract.types";
import type { TBind, TBindLocal } from "./view.template-bindings.types";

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

/**
 * Typed helper of a binding re-run by the local state (ADR-17): `params` and
 * `select` receive the local state, the template receives the output of
 * `select`, or the local state itself for a binding without Query.
 *
 * ```ts
 * const page = bindLocal<TCatalogViewContract>()({
 *   template: PageTemplate,
 *   query: "catalog:products",
 *   params: (_viewParams, local) => ({ page: local.page }),
 *   local: ["page"],
 *   select: (products, local) => ({ products, page: local.page })
 * });
 * ```
 */
export function bindLocal<TContract extends TViewContract>(): TBindLocal<TContract> {
  return (binding: unknown) => binding as never;
}
