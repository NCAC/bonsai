/** Domain of the strate 1 gate: the catalog, cart and stock Features, and what their handlers read of the causal context. */
import { Entity } from "@bonsai/entity";
import {
  Feature,
  type TFeatureCallbacks,
  type TFeatureContext,
  type TFeatureDependencies,
  type TFeatureQueryContext
} from "@bonsai/feature";
import type { TCausalContext, TChannelToken } from "@bonsai/kernel";

// ─── Recording of the causal context read by the handlers ───────────────────

export const seen: Array<{ step: string; cause: TCausalContext }> = [];

// ─── catalog ────────────────────────────────────────────────────────────────

export type TProduct = { id: string; name: string; price: number; discontinued: boolean };
/** The state of the catalogue: its products. */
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
/** The Channel of the catalogue: discontinue a product; `productsChanged`; the products, one product, its price. */
export type TCatalogChannel = {
  commands: { discontinue: { productId: string } };
  events: { productsChanged: null };
  queries: {
    products: { params: null; result: readonly TProduct[] };
    product: { params: { id: string }; result: TProduct };
    price: { params: { id: string }; result: number };
  };
};
/** The catalogue depends on no other Feature. */
export const catalogFeatureDependencies = {} as const satisfies TFeatureDependencies;

export type TCatalogFeatureDependencies = typeof catalogFeatureDependencies;

/** The catalogue: lists the products, discontinues one. */
export class CatalogFeature
  extends Feature<CatalogEntity, TCatalogChannel, "catalog", TCatalogFeatureDependencies>
  implements TFeatureCallbacks<TCatalogChannel, CatalogEntity, TCatalogFeatureDependencies>
{
  static readonly channel: TChannelToken<TCatalogChannel, "catalog"> = {
    namespace: "catalog",
    events: ["productsChanged"]
  };
  get dependencies() {
    return catalogFeatureDependencies;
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
/** The state of the cart: its lines. */
export class CartEntity extends Entity<{ lines: TLine[] }, "cart:addProduct"> {
  protected defineInitialState() {
    return { lines: [] };
  }
}
/** The Channel of the cart: add a product; `productAdded`; the count and the total. */
export type TCartChannel = {
  commands: { addProduct: { productId: string } };
  events: { productAdded: { productId: string } };
  queries: { count: { params: null; result: number }; total: { params: null; result: number } };
};
/** The cart queries the catalogue. */
export const cartFeatureDependencies = {
  queries: [CatalogFeature.channel]
} as const satisfies TFeatureDependencies;

export type TCartFeatureDependencies = typeof cartFeatureDependencies;

/** The cart: adds a product at the price the catalogue gives. */
export class CartFeature extends Feature<CartEntity, TCartChannel, "cart", TCartFeatureDependencies>
  implements TFeatureCallbacks<TCartChannel, CartEntity, TCartFeatureDependencies>
{
  static readonly channel: TChannelToken<TCartChannel, "cart"> = {
    namespace: "cart",
    events: ["productAdded"]
  };
  get dependencies() {
    return cartFeatureDependencies;
  }
  protected get Entity() {
    return CartEntity;
  }
  onAddProductCommand(
    payload: { productId: string },
    context: TFeatureContext<TCartChannel, CartEntity, TCartFeatureDependencies>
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
  onCountQuery(_params: null, _context: TFeatureQueryContext<TCartFeatureDependencies>): number {
    return this.entity.state.lines.reduce((total, line) => total + line.quantity, 0);
  }
  onTotalQuery(_params: null, _context: TFeatureQueryContext<TCartFeatureDependencies>): number {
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
/** The Channel of the stock: `levelChanged`; the total level. */
export type TStockChannel = {
  commands: Record<never, never>;
  events: { levelChanged: { productId: string; level: number } };
  queries: { total: { params: null; result: number } };
};
/** The stock listens to the cart. */
export const stockFeatureDependencies = {
  listens: [CartFeature.channel]
} as const satisfies TFeatureDependencies;

export type TStockFeatureDependencies = typeof stockFeatureDependencies;

/** The stock: lowers the level of a product added to the cart. */
export class StockFeature
  extends Feature<StockEntity, TStockChannel, "stock", TStockFeatureDependencies>
  implements TFeatureCallbacks<TStockChannel, StockEntity, TStockFeatureDependencies>
{
  static readonly channel: TChannelToken<TStockChannel, "stock"> = {
    namespace: "stock",
    events: ["levelChanged"]
  };
  get dependencies() {
    return stockFeatureDependencies;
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
