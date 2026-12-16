/**
 * TEST GATE — Strate 1 : catalog / cart / stock, causal context across Features
 *
 * Scenario (ADR-31, strate 1d):
 *
 *   - three Features: `catalog` (products), `cart` (reads the price in `catalog`),
 *     `stock` (listens to `cart`);
 *   - one `ProductView` per product, under its key, rendered by a **compiled Pug
 *     template** (mode C, zone `card`); each hosts a nested `StockBadgeView`
 *     (slot declared by `View.composers`) projected **without template**, in N1;
 *   - a `CartSummaryView`, also without template, in a second slot.
 *
 *   click on a card → fact → `cart:addProduct` → `cart.productAdded` →
 *   `stock.levelChanged` → views. One click is one origin: every delivery of the
 *   chain carries the same `originId`, the `parentId` of each is the previous
 *   link, and `depth` grows by one. Handlers read it through `context.cause`.
 *   Discontinuing a product destroys its card only, and the nested View with it.
 *
 * @jest-environment jsdom
 */

import {
  Composer,
  type TComposeContext,
  type TComposerContract,
  type TComposition
} from "@bonsai/composer";
import { Entity } from "@bonsai/entity";
import {
  Feature,
  type TFeatureCallbacks,
  type TFeatureContext,
  type TFeatureContract,
  type TFeatureQueryContext
} from "@bonsai/feature";
import { Foundation } from "@bonsai/foundation";
import type { TCausalContext, TChannelToken } from "@bonsai/kernel";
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
import { beforeEach, describe, expect, it } from "@jest/globals";
import { ProductCardTemplate } from "../fixtures/templates/product-card.template";
import { resetDOM } from "../helpers/dom-setup";
import { drive } from "../helpers/drive";

// ─── Recording of the causal context read by the handlers ───────────────────

const seen: Array<{ step: string; cause: TCausalContext }> = [];

// ─── catalog ────────────────────────────────────────────────────────────────

type TProduct = { id: string; name: string; price: number; discontinued: boolean };
class CatalogEntity extends Entity<{ products: TProduct[] }> {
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
type TCatalogChannel = {
  commands: { discontinue: { productId: string } };
  events: { productsChanged: null };
  queries: {
    products: { params: null; result: readonly TProduct[] };
    product: { params: { id: string }; result: TProduct };
    price: { params: { id: string }; result: number };
  };
};
class CatalogFeature extends Feature<CatalogEntity, TCatalogChannel, "catalog">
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

type TLine = { productId: string; quantity: number; price: number };
class CartEntity extends Entity<{ lines: TLine[] }> {
  protected defineInitialState() {
    return { lines: [] };
  }
}
type TCartChannel = {
  commands: { addProduct: { productId: string } };
  events: { productAdded: { productId: string } };
  queries: { count: { params: null; result: number }; total: { params: null; result: number } };
};
class CartFeature extends Feature<CartEntity, TCartChannel, "cart">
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

class StockEntity extends Entity<{ levels: Record<string, number> }> {
  protected defineInitialState() {
    return { levels: { firstCard: 3, p2: 5, thirdCard: 1 } };
  }
}
type TStockChannel = {
  commands: Record<never, never>;
  events: { levelChanged: { productId: string; level: number } };
  queries: { total: { params: null; result: number } };
};
const stockListens = [CartFeature.channel] as const;
class StockFeature extends Feature<StockEntity, TStockChannel, "stock">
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

// ─── StockBadgeView: nested, no template (N1 through getUI) ─────────────────

const badgeFeatures = {
  stock: {
    feature: StockFeature,
    listens: ["levelChanged"] as const,
    triggers: [] as const,
    queries: ["total"] as const
  }
} satisfies TFeatureContract;
const badgeUiEvents = { level: ui<HTMLElement>()([]) } satisfies TUIContract;
const badgeUiElements = { level: "[data-ui='level']" } satisfies TUIElements<typeof badgeUiEvents>;
type TBadgeContract = TViewContract<typeof badgeFeatures, typeof badgeUiEvents>;
class StockBadgeView extends View<TBadgeContract> implements TViewCallbacks<TBadgeContract> {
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
class BadgeComposer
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

const productFeatures = {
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
const productUiEvents = {
  card: ui<HTMLDivElement>()([]),
  add: ui<HTMLButtonElement>()(["click"])
} satisfies TUIContract;
const productUiElements = { card: "[data-ui='card']", add: ".add" } satisfies TUIElements<
  typeof productUiEvents
>;
type TProductContract = TViewContract<
  typeof productFeatures,
  typeof productUiEvents,
  { productId: string }
>;

const productTemplates = {
  card: bind<TProductContract>()({
    template: ProductCardTemplate,
    query: "catalog:product",
    params: (viewParams) => ({ id: viewParams.productId }),
    on: ["catalog:productsChanged"]
  })
} as const;

class ProductView extends View<TProductContract>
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

const summaryFeatures = {
  cart: {
    feature: CartFeature,
    listens: ["productAdded"] as const,
    triggers: [] as const,
    queries: ["count", "total"] as const
  }
} satisfies TFeatureContract;
const summaryUiEvents = {
  count: ui<HTMLElement>()([]),
  total: ui<HTMLElement>()([])
} satisfies TUIContract;
const summaryUiElements = {
  count: "[data-ui='count']",
  total: "[data-ui='total']"
} satisfies TUIElements<typeof summaryUiEvents>;
type TSummaryContract = TViewContract<typeof summaryFeatures, typeof summaryUiEvents>;
class CartSummaryView extends View<TSummaryContract> implements TViewCallbacks<TSummaryContract> {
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

const catalogComposerFeatures = {
  catalog: {
    feature: CatalogFeature,
    listens: ["productsChanged"] as const,
    queries: ["products"] as const
  }
};
const catalogViews = { product: ProductView };
type TCatalogComposer = TComposerContract<typeof catalogComposerFeatures, typeof catalogViews>;
class CatalogComposer extends Composer<TCatalogComposer> {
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
class SummaryComposer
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
class Page extends Foundation {
  get composers() {
    return {
      catalog: { slot: "#catalog", composer: CatalogComposer },
      summary: { slot: "#summary", composer: SummaryComposer }
    } as const;
  }
}

// ─── Helpers ────────────────────────────────────────────────────────────────

const select = <TElement extends Element>(selector: string): TElement =>
  document.querySelector(selector) as TElement;
const card = (id: string): HTMLElement => select(`article[data-product-id='${id}']`);
const cards = (): string[] =>
  Array.from(document.querySelectorAll("article")).map((element) =>
    element.getAttribute("data-product-id")!
  );
const badges = (): string[] =>
  Array.from(document.querySelectorAll(".stock-slot [data-ui='level']")).map((element) =>
    element.textContent!
  );

const mount = () =>
  drive({ catalog: CatalogFeature, cart: CartFeature, stock: StockFeature }, {
    foundation: Page,
    document
  });

describe("🚪 GATE Strate 1 — catalog / cart / stock, causal context [ADR-31]", () => {
  beforeEach(() => {
    resetDOM();
    document.body.innerHTML = `<div id="summary"></div><div id="catalog"></div>`;
    seen.length = 0;
  });

  it("one card per product, rendered by the compiled Pug template; nested View and summary without template", () => {
    const driver = mount();
    expect(cards()).toEqual(["p1", "p2", "p3"]);
    expect(card("p2").querySelector(".name")!.textContent).toBe("Pot");
    expect(card("p2").querySelector(".price")!.textContent).toBe("12.5");
    expect(badges()).toEqual(["…", "…", "…"]);
    expect(select("[data-ui='count']").textContent).toBe("0");
    expect(driver.failures()).toEqual([]);
  });

  it("a click crosses three Features under one origin; handlers read the chain through context.cause", () => {
    const driver = mount();
    seen.length = 0;
    (card("p2").querySelector(".add") as HTMLElement).click();

    // Views, without template: summary and every nested badge are projected in N1
    expect(select("[data-ui='count']").textContent).toBe("1");
    expect(select("[data-ui='total']").textContent).toBe("12.50");
    expect(badges()).toEqual(["8", "8", "8"]); // stock total: 3 + 5 + 1, minus the unit added

    const [command, event] = seen.map((context) => context.cause);
    expect(seen.map((context) => context.step)).toEqual(["cart.addProduct", "stock.productAdded"]);
    expect(command.originKind).toBe(event.originKind);
    expect(event.originId).toBe(command.originId); // same origin
    expect(event.parentId).toBe(command.id); // the Event comes from the Command's unit
    expect(event.depth).toBe(command.depth + 1);

    // Trace: every delivery of the chain carries the origin of the click
    const origin = command.originId;
    const chain = driver.root.trace.flatMap((entry) =>
      entry.type === "delivered" && entry.context.originId === origin
        ? [`${entry.kind}:${entry.to}:${entry.name}`]
        : []
    );
    expect(chain).toEqual(
      expect.arrayContaining(["command:cart:addProduct", "event:stock:productAdded"])
    );
    expect(driver.failures()).toEqual([]);
  });

  it("discontinuing a product destroys its card and its nested View, and only those", () => {
    const driver = mount();
    const [firstCard, thirdCard] = [card("p1"), card("p3")];
    driver.send(
      "catalog",
      "discontinue",
      { productId: "p2" }
    );

    expect(cards()).toEqual(["p1", "p3"]);
    expect(card("p1")).toBe(firstCard); // untouched cards keep their nodes
    expect(card("p3")).toBe(thirdCard);
    expect(badges()).toHaveLength(2); // the nested View went with its parent (cascade)
    expect(document.querySelectorAll("[data-product-id='p2']")).toHaveLength(0);

    // the remaining chain still works end to end
    (card("p3").querySelector(".add") as HTMLElement).click();
    expect(select("[data-ui='count']").textContent).toBe("1");
    expect(driver.failures()).toEqual([]);
  });
});
