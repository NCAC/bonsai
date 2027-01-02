/** User interface of the strate 1 gate: Views, Composers, Foundation, and the helpers that read the document. */
import {
  Composer,
  type TComposeContext,
  type TComposerContract,
  type TComposition
} from "@bonsai/composer";
import { type TFeatureContract } from "@bonsai/feature";
import { Foundation } from "@bonsai/foundation";
import {
  bind,
  type TEventContext,
  type TFact,
  type TFactContext,
  type TUIContract,
  type TUIElements,
  type TViewCallbacks,
  type TViewContract,
  type TViewTemplates,
  ui,
  View
} from "@bonsai/view";
import { ProductCardTemplate } from "../fixtures/templates/product-card.template";
import { drive } from "../helpers/drive";
import {
  CartFeature,
  CatalogFeature,
  seen,
  StockFeature
} from "./strate-1.catalog-cart-stock.domain";

// ─── StockBadgeView: nested, no template (N1 through getUI) ─────────────────

export const badgeFeatures = {
  stock: {
    feature: StockFeature,
    listens: ["levelChanged"] as const,
    triggers: [] as const,
    queries: ["total"] as const
  }
} satisfies TFeatureContract;
type TBadgeFeatures = typeof badgeFeatures;
/** The level of the stock, written by the badge. */
export const badgeUiEvents = { level: ui<HTMLElement>()([]) } satisfies TUIContract;
type TBadgeUiEvents = typeof badgeUiEvents;
/** The selector of the level. */
export const badgeUiElements = { level: "[data-ui='level']" } satisfies TUIElements<
  TBadgeUiEvents
>;
/** The contract of the badge. */
export type TBadgeContract = TViewContract<TBadgeFeatures, TBadgeUiEvents>;
/** Shows the total level of the stock, on each change. */
export class StockBadgeView extends View<TBadgeContract> implements TViewCallbacks<TBadgeContract> {
  get features() {
    return badgeFeatures;
  }
  get uiEvents() {
    return badgeUiEvents;
  }
  get uiElements() {
    return badgeUiElements;
  }
  get markup() {
    return `<span data-ui="level">…</span>`;
  }
  onStockLevelChangedEvent(_payload: unknown, context: TEventContext<TBadgeContract>): void {
    this.getUI("level").text(String(context.query("stock:total", null)));
  }
}
type TStockBadgeViewClass = typeof StockBadgeView;
/** Always composes the badge of the stock. */
export class BadgeComposer
  extends Composer<TComposerContract<Record<string, never>, { badge: TStockBadgeViewClass }>>
{
  get features() {
    return {};
  }
  get views() {
    return { badge: StockBadgeView };
  }
  resolve() {
    return [{ view: "badge" as const, key: "badge" }];
  }
}

// ─── ProductView: Pug template (zone `card`) + nested slot ──────────────────

export const productFeatures = {
  catalog: {
    feature: CatalogFeature,
    listens: ["productsChanged"] as const,
    triggers: [] as const,
    queries: ["product"] as const
  },
  cart: {
    feature: CartFeature,
    listens: [] as const,
    triggers: ["addProduct"] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;
type TProductFeatures = typeof productFeatures;
/** The card of a product and its button that adds it to the cart. */
export const productUiEvents = {
  card: ui<HTMLDivElement>()([]),
  add: ui<HTMLButtonElement>()(["click"])
} satisfies TUIContract;
type TProductUiEvents = typeof productUiEvents;
/** The selector of each key. */
export const productUiElements = { card: "[data-ui='card']", add: ".add" } satisfies TUIElements<
  TProductUiEvents
>;
/** The contract of a product card, with the product as parameter. */
export type TProductContract = TViewContract<
  TProductFeatures,
  TProductUiEvents,
  { productId: string }
>;

/** The card, projected from the product. */
export const productTemplates = {
  card: bind<TProductContract>()({
    template: ProductCardTemplate,
    query: "catalog:product",
    params: (viewParams) => ({ id: viewParams.productId }),
    on: ["catalog:productsChanged"]
  })
} as const;
type TProductTemplates = typeof productTemplates;

/** A product card: adds the product to the cart. */
export class ProductView extends View<TProductContract>
  implements TViewCallbacks<TProductContract, TProductTemplates>
{
  get features() {
    return productFeatures;
  }
  get uiEvents() {
    return productUiEvents;
  }
  get uiElements() {
    return productUiElements;
  }
  get markup() {
    return `<div data-ui="card"></div><div class="stock-slot"></div>`;
  }
  override get templates(): TViewTemplates<TProductContract> {
    return productTemplates;
  }
  override get composers() {
    return { stock: { slot: ".stock-slot", composer: BadgeComposer } } as const;
  }
  onAddClick(_fact: TFact, context: TFactContext<TProductContract>): void {
    context.trigger("cart:addProduct", { productId: this.params.productId });
  }
}

// ─── CartSummaryView: no template ───────────────────────────────────────────

export const summaryFeatures = {
  cart: {
    feature: CartFeature,
    listens: ["productAdded"] as const,
    triggers: [] as const,
    queries: ["count", "total"] as const
  }
} satisfies TFeatureContract;
type TSummaryFeatures = typeof summaryFeatures;
/** The count and the total of the cart. */
export const summaryUiEvents = {
  count: ui<HTMLElement>()([]),
  total: ui<HTMLElement>()([])
} satisfies TUIContract;
type TSummaryUiEvents = typeof summaryUiEvents;
/** The selector of each key. */
export const summaryUiElements = {
  count: "[data-ui='count']",
  total: "[data-ui='total']"
} satisfies TUIElements<TSummaryUiEvents>;
/** The contract of the summary. */
export type TSummaryContract = TViewContract<TSummaryFeatures, TSummaryUiEvents>;
/** The summary of the cart. */
export class CartSummaryView extends View<TSummaryContract>
  implements TViewCallbacks<TSummaryContract>
{
  get features() {
    return summaryFeatures;
  }
  get uiEvents() {
    return summaryUiEvents;
  }
  get uiElements() {
    return summaryUiElements;
  }
  get markup() {
    return `<span data-ui="count">0</span><span data-ui="total">0.00</span>`;
  }
  onCartProductAddedEvent(_payload: unknown, context: TEventContext<TSummaryContract>): void {
    this.getUI("count").text(String(context.query("cart:count", null)));
    this.getUI("total").text(context.query("cart:total", null).toFixed(2));
  }
}
type TCartSummaryViewClass = typeof CartSummaryView;

// ─── Composers and Foundation ───────────────────────────────────────────────

export const catalogComposerFeatures = {
  catalog: {
    feature: CatalogFeature,
    listens: ["productsChanged"] as const,
    queries: ["products"] as const
  }
};
type TCatalogComposerFeatures = typeof catalogComposerFeatures;
/** One View per product. */
export const catalogViews = { product: ProductView };
type TCatalogViews = typeof catalogViews;
/** The contract of the catalogue Composer. */
export type TCatalogComposer = TComposerContract<
  TCatalogComposerFeatures,
  TCatalogViews
>;
/** One product card per product of the catalogue, keyed by its identifier. */
export class CatalogComposer extends Composer<TCatalogComposer> {
  get features() {
    return catalogComposerFeatures;
  }
  get views() {
    return catalogViews;
  }
  resolve(context: TComposeContext<TCatalogComposer>): TComposition<TCatalogComposer> {
    seen.push({ step: "catalogComposer.resolve", cause: context.cause });
    return context.query("catalog:products", null).map((product) => ({
      view: "product" as const,
      key: product.id,
      params: { productId: product.id }
    }));
  }
}
/** Always composes the summary of the cart. */
export class SummaryComposer
  extends Composer<TComposerContract<Record<string, never>, { summary: TCartSummaryViewClass }>>
{
  get features() {
    return {};
  }
  get views() {
    return { summary: CartSummaryView };
  }
  resolve() {
    return [{ view: "summary" as const, key: "summary" }];
  }
}
/** The page: the catalogue and the summary. */
export class Page extends Foundation {
  get composers() {
    return {
      catalog: { slot: "#catalog", composer: CatalogComposer },
      summary: { slot: "#summary", composer: SummaryComposer }
    } as const;
  }
}

// ─── Helpers ────────────────────────────────────────────────────────────────

export const select = <TElement extends Element>(selector: string): TElement =>
  document.querySelector(selector) as TElement;
// ─── Test harness: read and drive the page ─────────────────────────────────
export const card = (id: string): HTMLElement => select(`article[data-product-id='${id}']`);
export const cards = (): string[] =>
  Array.from(document.querySelectorAll("article")).map((element) =>
    element.getAttribute("data-product-id")!
  );
export const badges = (): string[] =>
  Array.from(document.querySelectorAll(".stock-slot [data-ui='level']")).map((element) =>
    element.textContent!
  );

export const mount = () =>
  drive({ catalog: CatalogFeature, cart: CartFeature, stock: StockFeature }, {
    foundation: Page,
    document
  });
