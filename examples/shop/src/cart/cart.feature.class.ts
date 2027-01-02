/**
 * The cart: lines at the price of the moment they were added, written to the
 * local storage after each change, and restored at start-up (C.1). It empties
 * itself when an order is placed: it listens to the checkout (D17).
 */
import {
  Feature,
  type TFeatureCallbacks,
  type TFeatureContext,
  type TFeatureDependencies
} from "@bonsai/core";
import { catalogChannel } from "../catalog/catalog.constants";
import { checkoutChannel } from "../checkout/checkout.constants";
import type { TOrder } from "../checkout/checkout.types";
import { cartChannel } from "./cart.constants";
import { CartEntity } from "./cart.entity.class";
import { cartStorage } from "./cart.storage";
import type { TCartChannel, TCartSummary, TLine } from "./cart.types";

// ─── 1. Dependencies ───────────────────────────────────────────────────────

/**
 * The checkout, listened to for the placed order; the catalogue, queried for
 * the price; the storage, read and written, and started before the cart.
 */
const cartDependencies = {
  listens: [checkoutChannel],
  queries: [catalogChannel],
  adapters: { queries: [cartStorage.channel], triggers: [cartStorage.channel] },
  dependsOn: [cartStorage.channel]
} as const satisfies TFeatureDependencies;
type TCartDependencies = typeof cartDependencies;

// ─── 2. Context ────────────────────────────────────────────────────────────

/** What the handlers receive: queries, mutations and emissions typed by the contract. */
type TCartContext = TFeatureContext<TCartChannel, CartEntity, TCartDependencies>;

// ─── 3. Summary ────────────────────────────────────────────────────────────

/** The number of items and the total, computed from the lines. */
const summaryOf = (lines: readonly TLine[]): TCartSummary => ({
  count: lines.reduce((count, line) => count + line.quantity, 0),
  total: lines.reduce((total, line) => total + line.quantity * line.price, 0)
});

// ─── 4. The Feature ────────────────────────────────────────────────────────

/** Edits the lines and publishes each change. */
export class CartFeature extends Feature<CartEntity, TCartChannel, "cart", TCartDependencies>
  implements TFeatureCallbacks<TCartChannel, CartEntity, TCartDependencies>
{
  // Declarations
  static readonly channel = cartChannel;
  get dependencies() {
    return cartDependencies;
  }
  protected get Entity() {
    return CartEntity;
  }

  // Start-up
  override onInit(context: TCartContext): void {
    const saved = context.query(
      cartStorage.channel,
      "get",
      { key: "lines" }
    );
    if (saved.state !== "present") return;
    // Restored before the cart is published: nobody sees it empty (C.1).
    context.mutate("cart:restore", (draft) => {
      draft.lines = saved.value.map((line) => ({ ...line }));
    });
  }

  // Commands
  onAddCommand({ productId }: { productId: string }, context: TCartContext): void {
    const product = context.query(
      catalogChannel,
      "product",
      { id: productId }
    );
    if (product === null) return;
    context.mutate("cart:add", (draft) => {
      const line = draft.lines.find((each) => each.productId === productId);
      if (line === undefined) {
        draft.lines.push({ productId, name: product.name, price: product.price, quantity: 1 });
      } else line.quantity++;
    });
    this.#changed(context);
  }

  onSetQuantityCommand(
    { productId, quantity }: { productId: string; quantity: number },
    context: TCartContext
  ): void {
    if (!Number.isInteger(quantity) || quantity < 0) return;
    if (quantity === 0) {
      this.onRemoveCommand({ productId }, context);
      return;
    }
    context.mutate("cart:setQuantity", (draft) => {
      const line = draft.lines.find((each) => each.productId === productId);
      if (line !== undefined) line.quantity = quantity;
    });
    this.#changed(context);
  }

  onRemoveCommand({ productId }: { productId: string }, context: TCartContext): void {
    context.mutate("cart:remove", (draft) => {
      draft.lines = draft.lines.filter((line) => line.productId !== productId);
    });
    this.#changed(context);
  }

  // Events of the checkout
  /** Listening to the checkout means handling each of its Events: this one is not for the cart. */
  onCheckoutStepChangedEvent(): void {}

  /** The order is placed: the cart empties itself (choreography, D17). */
  onCheckoutOrderPlacedEvent(_payload: { order: TOrder }, context: TCartContext): void {
    context.mutate("cart:empty", (draft) => {
      draft.lines = [];
    });
    this.#changed(context);
  }

  // Queries
  onLinesQuery(): readonly TLine[] {
    return this.entity.state.lines;
  }
  onSummaryQuery(): TCartSummary {
    return summaryOf(this.entity.state.lines);
  }

  // Private
  /** Publishes the change and writes it to the storage, after validation (C.3). */
  #changed(context: TCartContext): void {
    const lines = this.entity.state.lines;
    context.emit("changed", summaryOf(lines));
    context.trigger(
      cartStorage.channel,
      "set",
      { key: "lines", value: lines.map((line) => ({ ...line })) }
    );
  }
}
