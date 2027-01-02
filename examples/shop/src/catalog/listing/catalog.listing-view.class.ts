/** The catalogue: every product, or those of a category, with adding to the cart. */
import {
  bind,
  type TCreatedContext,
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
import { CartFeature } from "../../cart/cart.feature.class";
import { LinksBehavior } from "../../navigation/navigation.links-behavior.class";
import { href } from "../../navigation/navigation.routes";
import { CatalogFeature } from "../catalog.feature.class";
import { euros } from "../catalog.price";
import { CatalogProductListTemplate } from "./catalog.product-list.template";

// ─── 1. Features: what the catalogue page queries and triggers ─────────────

/** The catalogue, for the products and the title; the cart, to add a product to it. */
const catalogFeatures = {
  catalog: {
    feature: CatalogFeature,
    listens: ["productsChanged"] as const,
    triggers: [] as const,
    queries: ["products", "category"] as const
  },
  cart: {
    feature: CartFeature,
    listens: [] as const,
    triggers: ["add"] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;
type TCatalogFeatures = typeof catalogFeatures;

// ─── 2. UI: the elements the page writes or listens to ─────────────────────

const catalogUi = {
  /** The title: the label of the category, or the whole catalogue. */
  title: ui<HTMLElement>()([]),
  /** The zone the product list is projected into. */
  page: ui<HTMLElement>()([]),
  /** The button of a card; the product is the `data-item-id` of the card. */
  add: ui<HTMLButtonElement>()(["click"], { data: ["itemId"] })
} satisfies TUIContract;
type TCatalogUi = typeof catalogUi;

// ─── 3. Elements: the ROCS class of each key ───────────────────────────────

/** The ROCS role of each element is also its handle for the JavaScript. */
const catalogElements = {
  title: ".CatalogPage-title",
  page: ".CatalogPage-products",
  add: ".CatalogProduct-add"
} satisfies TUIElements<TCatalogUi>;

// ─── 4. Parameters ─────────────────────────────────────────────────────────

/** The category given by the route, or `null` for the whole catalogue. */
type TCatalogParams = { readonly category: string | null };

// ─── 5. Contract ───────────────────────────────────────────────────────────

type TCatalogContract = TViewContract<TCatalogFeatures, TCatalogUi, TCatalogParams>;

// ─── 6. Templates ──────────────────────────────────────────────────────────

/** The product list, queried for the category and projected again when the products change. */
const catalogTemplates = {
  page: bind<TCatalogContract>()({
    template: CatalogProductListTemplate,
    query: "catalog:products",
    params: ({ category }) => ({ category }),
    on: ["catalog:productsChanged"],
    select: (products) => ({
      products: products.map((product) => ({
        id: product.id,
        name: product.name,
        price: euros(product.price),
        href: href.product(product.id)
      }))
    })
  })
} as const;
type TCatalogTemplates = typeof catalogTemplates;

// ─── 7. The View ───────────────────────────────────────────────────────────

/** The catalogue page; its links go through the router (`LinksBehavior`). */
export class CatalogView extends View<TCatalogContract>
  implements TViewCallbacks<TCatalogContract, TCatalogTemplates>
{
  // Declarations
  get features() {
    return catalogFeatures;
  }
  get uiEvents() {
    return catalogUi;
  }
  get uiElements() {
    return catalogElements;
  }
  override get markup() {
    return `<section class="CatalogPage"><h1 class="CatalogPage-title"></h1>` +
      `<div class="CatalogPage-products"></div></section>`;
  }
  override get templates(): TViewTemplates<TCatalogContract> {
    return catalogTemplates;
  }
  override get behaviors() {
    return [LinksBehavior] as const;
  }

  // Creation: the category comes from the parameters, so its title is written once (ADR-47)
  onCreated(context: TCreatedContext<TCatalogContract>): void {
    const category = context.query("catalog:category", { slug: this.params.category });
    this.getUI("title").text(category?.label ?? "Tout le catalogue");
  }

  // Facts of the host
  onAddClick(fact: TFact<"itemId">, context: TFactContext<TCatalogContract>): void {
    if (fact.data.itemId !== null) context.trigger("cart:add", { productId: fact.data.itemId });
  }
}
