/**
 * Le panier : des lignes au prix du moment de l'ajout, écrites dans le stockage
 * local après chaque changement, et restaurées au démarrage (C.1). Il se vide
 * quand une commande est passée : il écoute la commande (D17).
 */
import {
  Entity,
  Feature,
  type TFeatureCallbacks,
  type TFeatureContext,
  type TFeatureDependencies
} from "@bonsai/core";
import {
  cartChannel,
  catalogChannel,
  checkoutChannel,
  type TCartChannel,
  type TCartSummary,
  type TLine,
  type TOrder
} from "./channels";
import { cartStorage } from "./storages";

type TCartState = { lines: TLine[] };

export class CartEntity extends Entity<
  TCartState,
  "cart:add" | "cart:setQuantity" | "cart:remove" | "cart:empty" | "cart:restore"
> {
  protected defineInitialState(): TCartState {
    return { lines: [] };
  }
}

const cartDependencies = {
  listens: [checkoutChannel],
  queries: [catalogChannel],
  adapters: { queries: [cartStorage.channel], triggers: [cartStorage.channel] },
  dependsOn: [cartStorage.channel]
} as const satisfies TFeatureDependencies;

type TCartContext = TFeatureContext<TCartChannel, CartEntity, typeof cartDependencies>;

const summaryOf = (lines: readonly TLine[]): TCartSummary => ({
  count: lines.reduce((count, line) => count + line.quantity, 0),
  total: lines.reduce((total, line) => total + line.quantity * line.price, 0)
});

export class CartFeature extends Feature<CartEntity, TCartChannel, "cart", typeof cartDependencies>
  implements TFeatureCallbacks<TCartChannel, CartEntity, typeof cartDependencies>
{
  static readonly channel = cartChannel;
  get dependencies() {
    return cartDependencies;
  }
  protected get Entity() {
    return CartEntity;
  }

  override onInit(context: TCartContext): void {
    const saved = context.query(
      cartStorage.channel,
      "get",
      { key: "lines" }
    );
    if (saved.state !== "present") return;
    // Restauré avant la publication du panier : personne ne le voit vide (C.1).
    context.mutate("cart:restore", (draft) => {
      draft.lines = saved.value.map((line) => ({ ...line }));
    });
  }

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

  /** Écouter la commande, c'est traiter chacun de ses Events : celui-ci ne la concerne pas. */
  onCheckoutStepChangedEvent(): void {}

  /** La commande est passée : le panier se vide de lui-même (chorégraphie, D17). */
  onCheckoutOrderPlacedEvent(_payload: { order: TOrder }, context: TCartContext): void {
    context.mutate("cart:empty", (draft) => {
      draft.lines = [];
    });
    this.#changed(context);
  }

  onLinesQuery(): readonly TLine[] {
    return this.entity.state.lines;
  }
  onSummaryQuery(): TCartSummary {
    return summaryOf(this.entity.state.lines);
  }

  /** Publie le changement et l'écrit dans le stockage, après validation (C.3). */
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
