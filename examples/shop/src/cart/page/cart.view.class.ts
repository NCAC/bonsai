/** The cart: editable quantities, removable lines, the total, and the way to the checkout. */
import {
  bind,
  type TCreatedContext,
  type TEventContext,
  type TFact,
  type TFactContext,
  type TFeatureContract,
  type TUIContract,
  type TUIElements,
  type TViewCallbacks,
  type TViewContract,
  type TViewTemplates,
  ui,
  View
} from "@bonsai/core";
import { euros } from "../../catalog/catalog.price";
import { LinksBehavior } from "../../navigation/navigation.links-behavior.class";
import { href } from "../../navigation/navigation.routes";
import { CartFeature } from "../cart.feature.class";
import { CartLinesTemplate } from "./cart.lines.template";

// ─── 1. Features: what the cart page listens to, triggers and queries ──────

/** The cart, for its lines and its total; the page edits quantities and removes lines. */
const cartFeatures = {
  cart: {
    feature: CartFeature,
    listens: ["changed"] as const,
    triggers: ["setQuantity", "remove"] as const,
    queries: ["lines", "summary"] as const
  }
} satisfies TFeatureContract;
type TCartFeatures = typeof cartFeatures;

// ─── 2. UI: the elements the page writes or listens to ─────────────────────

const cartUi = {
  /** The zone the lines are projected into. */
  lines: ui<HTMLElement>()([]),
  /** The total of the cart, kept up to date. */
  total: ui<HTMLElement>()([]),
  /** The quantity field of a line; the product is the `data-item-id` of the line. */
  quantity: ui<HTMLInputElement>()(["change"], { data: ["itemId"], capture: ["value"] }),
  /** The button that removes a line. */
  remove: ui<HTMLButtonElement>()(["click"], { data: ["itemId"] })
} satisfies TUIContract;
type TCartUi = typeof cartUi;

// ─── 3. Elements: the ROCS class of each key ───────────────────────────────

const cartElements = {
  lines: ".CartPage-lines",
  total: ".CartPage-total",
  quantity: ".CartLine-quantity",
  remove: ".CartLine-remove"
} satisfies TUIElements<TCartUi>;

// ─── 4. Contract ───────────────────────────────────────────────────────────

type TCartContract = TViewContract<TCartFeatures, TCartUi>;

// ─── 5. Templates ──────────────────────────────────────────────────────────

/** The lines, or the notice of an empty cart, projected again on each change. */
const cartTemplates = {
  lines: bind<TCartContract>()({
    template: CartLinesTemplate,
    query: "cart:lines",
    params: null,
    on: ["cart:changed"],
    select: (lines) => ({
      empty: lines.length === 0,
      lines: lines.map((line) => ({
        productId: line.productId,
        name: line.name,
        quantity: line.quantity,
        total: euros(line.quantity * line.price)
      }))
    })
  })
} as const;
type TCartTemplates = typeof cartTemplates;

// ─── 6. The View ───────────────────────────────────────────────────────────

/** The cart page; its link to the checkout goes through the router. */
export class CartView extends View<TCartContract>
  implements TViewCallbacks<TCartContract, TCartTemplates>
{
  // Declarations
  get features() {
    return cartFeatures;
  }
  get uiEvents() {
    return cartUi;
  }
  get uiElements() {
    return cartElements;
  }
  override get markup() {
    return `<section class="CartPage"><h1 class="CartPage-title">Panier</h1>` +
      `<div class="CartPage-lines"></div>` +
      `<p class="CartPage-summary">Total : <strong class="CartPage-total"></strong></p>` +
      `<a class="CartPage-checkoutLink" href="${href.checkout}" data-link="${href.checkout}">` +
      `Passer la commande</a>` +
      `</section>`;
  }
  override get templates(): TViewTemplates<TCartContract> {
    return cartTemplates;
  }
  override get behaviors() {
    return [LinksBehavior] as const;
  }

  // Creation: the total is written once, then on each change of the cart (ADR-47)
  onCreated(context: TCreatedContext<TCartContract>): void {
    this.#showTotal(context);
  }

  // Events of the domain
  onCartChangedEvent(_payload: unknown, context: TEventContext<TCartContract>): void {
    this.#showTotal(context);
  }

  // Facts of the host
  onQuantityChange(fact: TFact<"itemId", "value">, context: TFactContext<TCartContract>): void {
    const productId = fact.data.itemId;
    const quantity = Number(fact.value);
    if (productId !== null && Number.isInteger(quantity)) {
      context.trigger("cart:setQuantity", { productId, quantity });
    }
  }
  onRemoveClick(fact: TFact<"itemId">, context: TFactContext<TCartContract>): void {
    if (fact.data.itemId !== null) context.trigger("cart:remove", { productId: fact.data.itemId });
  }

  // Private
  #showTotal(context: TEventContext<TCartContract>): void {
    this.getUI("total").text(euros(context.query("cart:summary", null).total));
  }
}
