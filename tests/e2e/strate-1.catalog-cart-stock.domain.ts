/** Domain of the strate 1 gate: the catalog, cart and stock Features, and what their handlers read of the causal context. */
import { Entity } from "@bonsai/entity";
import {
  Feature,
  type TFeatureCallbacks,
  type TFeatureContext,
  type TFeatureQueryContext
} from "@bonsai/feature";
import type { TCausalContext, TChannelToken } from "@bonsai/kernel";

// ─── Recording of the causal context read by the handlers ───────────────────

export const seen: Array<{ step: string; cause: TCausalContext }> = [];

// ─── catalog ────────────────────────────────────────────────────────────────

export type TProduct = { id: string; name: string; price: number; discontinued: boolean };
export class CatalogEntity extends Entity<{ products: TProduct[] }, "catalog:discontinueProduct"> {
  protected defineInitialState() {
    return {
      products: [
        { id: "p1", name: "Bonsai", price: 40, discontinued: false },
        { id: "p2", name: "Pot", price: 12.5, discontinued: false },
        { id: "p3", name: "Shears", price: 25, discontinued: false }
      ]
    };
  }
}
export type TCatalogChannel = {
  commands: { discontinue: { productId: string } };
  events: { productsChanged: null };
  queries: {
    products: { params: null; result: readonly TProduct[] };
    product: { params: { id: string }; result: TProduct };
    price: { params: { id: string }; result: number };
  };
};
export class CatalogFeature extends Feature<CatalogEntity, TCatalogChannel, "catalog">
  implements TFeatureCallbacks<TCatalogChannel, readonly [], CatalogEntity>
{
  static readonly channel: TChannelToken<TCatalogChannel, "catalog"> = {
    namespace: "catalog",
    events: ["productsChanged"]
  };
  get listens() {
    return [] as const;
  }
  get queries() {
    return [] as const;
  }
  protected get Entity() {
    return CatalogEntity;
  }
  onDiscontinueCommand(
    payload: { productId: string },
    context: TFeatureContext<TCatalogChannel, CatalogEntity>
  ): void {
    context.mutate("catalog:discontinueProduct", (draft) => {
      const product = draft.products.find((product) => product.id === payload.productId);
      if (product !== undefined) product.discontinued = true;
    });
    context.emit("productsChanged", null);
  }
  onProductsQuery(): readonly TProduct[] {
    return this.entity.state.products.filter((product) => !product.discontinued);
  }
  onProductQuery(params: { id: string }): TProduct {
    return this.entity.state.products.find((product) => product.id === params.id)!;
  }
  onPriceQuery(params: { id: string }): number {
    return this.entity.state.products.find((product) => product.id === params.id)!.price;
  }
}

// ─── cart (reads the price in catalog) ──────────────────────────────────────

export type TLine = { productId: string; quantity: number; price: number };
export class CartEntity extends Entity<{ lines: TLine[] }, "cart:addProduct"> {
  protected defineInitialState() {
    return { lines: [] };
  }
}
export type TCartChannel = {
  commands: { addProduct: { productId: string } };
  events: { productAdded: { productId: string } };
  queries: { count: { params: null; result: number }; total: { params: null; result: number } };
};
export class CartFeature extends Feature<CartEntity, TCartChannel, "cart">
  implements TFeatureCallbacks<TCartChannel, readonly [], CartEntity>
{
  static readonly channel: TChannelToken<TCartChannel, "cart"> = {
    namespace: "cart",
    events: ["productAdded"]
  };
  get listens() {
    return [] as const;
  }
  get queries() {
    return [CatalogFeature.channel] as const;
  }
  protected get Entity() {
    return CartEntity;
  }
  onAddProductCommand(
    payload: { productId: string },
    context: TFeatureContext<TCartChannel, CartEntity>
  ): void {
    seen.push({ step: "cart.addProduct", cause: context.cause });
    const price = context.query(
      CatalogFeature.channel,
      "price",
      { id: payload.productId }
    );
    context.mutate("cart:addProduct", (draft) => {
      const line = draft.lines.find((line) => line.productId === payload.productId);
      if (line === undefined) {
        draft.lines.push({ productId: payload.productId, quantity: 1, price });
      } else line.quantity++;
    });
    context.emit("productAdded", { productId: payload.productId });
  }
  onCountQuery(_params: null, _context: TFeatureQueryContext): number {
    return this.entity.state.lines.reduce((total, line) => total + line.quantity, 0);
  }
  onTotalQuery(_params: null, _context: TFeatureQueryContext): number {
    return this.entity.state.lines.reduce((total, line) => total + line.quantity * line.price, 0);
  }
}

// ─── stock (listens to cart) ────────────────────────────────────────────────

export class StockEntity
  extends Entity<{ levels: Record<string, number> }, "stock:decrementLevel">
{
  protected defineInitialState() {
    return { levels: { firstCard: 3, p2: 5, thirdCard: 1 } };
  }
}
export type TStockChannel = {
  commands: Record<never, never>;
  events: { levelChanged: { productId: string; level: number } };
  queries: { total: { params: null; result: number } };
};
export const stockListens = [CartFeature.channel] as const;
export class StockFeature extends Feature<StockEntity, TStockChannel, "stock">
  implements TFeatureCallbacks<TStockChannel, typeof stockListens, StockEntity>
{
  static readonly channel: TChannelToken<TStockChannel, "stock"> = {
    namespace: "stock",
    events: ["levelChanged"]
  };
  get listens() {
    return stockListens;
  }
  get queries() {
    return [] as const;
  }
  protected get Entity() {
    return StockEntity;
  }
  onCartProductAddedEvent(
    payload: { productId: string },
    context: TFeatureContext<TStockChannel, StockEntity>
  ): void {
    seen.push({ step: "stock.productAdded", cause: context.cause });
    let level = 0;
    context.mutate("stock:decrementLevel", (draft) => {
      level = --draft.levels[payload.productId];
    });
    context.emit("levelChanged", { productId: payload.productId, level });
  }
  onTotalQuery(): number {
    return Object.values(this.entity.state.levels).reduce((total, level) => total + level, 0);
  }
}
