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
export const badgeUiEvents = { level: ui<HTMLElement>()([]) } satisfies TUIContract;
export const badgeUiElements = { level: "[data-ui='level']" } satisfies TUIElements<
  typeof badgeUiEvents
>;
export type TBadgeContract = TViewContract<typeof badgeFeatures, typeof badgeUiEvents>;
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
  get template() {
    return `<span data-ui="level">…</span>`;
  }
  onStockLevelChangedEvent(_payload: unknown, context: TEventContext<TBadgeContract>): void {
    this.getUI("level").text(String(context.query("stock:total", null)));
  }
}
export class BadgeComposer
  extends Composer<TComposerContract<Record<string, never>, { badge: typeof StockBadgeView }>>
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
export const productUiEvents = {
  card: ui<HTMLDivElement>()([]),
  add: ui<HTMLButtonElement>()(["click"])
} satisfies TUIContract;
export const productUiElements = { card: "[data-ui='card']", add: ".add" } satisfies TUIElements<
  typeof productUiEvents
>;
export type TProductContract = TViewContract<
  typeof productFeatures,
  typeof productUiEvents,
  { productId: string }
>;

export const productTemplates = {
  card: bind<TProductContract>()({
    template: ProductCardTemplate,
    query: "catalog:product",
    params: (viewParams) => ({ id: viewParams.productId }),
    on: ["catalog:productsChanged"]
  })
} as const;

export class ProductView extends View<TProductContract>
  implements TViewCallbacks<TProductContract, typeof productTemplates>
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
  get template() {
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
export const summaryUiEvents = {
  count: ui<HTMLElement>()([]),
  total: ui<HTMLElement>()([])
} satisfies TUIContract;
export const summaryUiElements = {
  count: "[data-ui='count']",
  total: "[data-ui='total']"
} satisfies TUIElements<typeof summaryUiEvents>;
export type TSummaryContract = TViewContract<typeof summaryFeatures, typeof summaryUiEvents>;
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
  get template() {
    return `<span data-ui="count">0</span><span data-ui="total">0.00</span>`;
  }
  onCartProductAddedEvent(_payload: unknown, context: TEventContext<TSummaryContract>): void {
    this.getUI("count").text(String(context.query("cart:count", null)));
    this.getUI("total").text(context.query("cart:total", null).toFixed(2));
  }
}

// ─── Composers and Foundation ───────────────────────────────────────────────

export const catalogComposerFeatures = {
  catalog: {
    feature: CatalogFeature,
    listens: ["productsChanged"] as const,
    queries: ["products"] as const
  }
};
export const catalogViews = { product: ProductView };
export type TCatalogComposer = TComposerContract<
  typeof catalogComposerFeatures,
  typeof catalogViews
>;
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
export class SummaryComposer
  extends Composer<TComposerContract<Record<string, never>, { summary: typeof CartSummaryView }>>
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
