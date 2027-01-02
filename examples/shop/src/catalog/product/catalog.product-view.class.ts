/** The page of a product: its sheet, or the notice that it does not exist. */
import {
  bind,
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
import { CatalogProductSheetTemplate } from "./catalog.product-sheet.template";

// ─── 1. Features: what the product page queries and triggers ───────────────

/** The catalogue, for the product; the cart, to add it. */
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
    triggers: ["add"] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;
type TProductFeatures = typeof productFeatures;

// ─── 2. UI: the elements the page writes or listens to ─────────────────────

const productUi = {
  /** The zone the sheet is projected into. */
  page: ui<HTMLElement>()([]),
  /** The button of the sheet; the product is the `data-item-id` of the sheet. */
  add: ui<HTMLButtonElement>()(["click"], { data: ["itemId"] })
} satisfies TUIContract;
type TProductUi = typeof productUi;

// ─── 3. Elements: the ROCS class of each key ───────────────────────────────

const productElements = {
  page: ".ProductPage-details",
  add: ".ProductSheet-add"
} satisfies TUIElements<TProductUi>;

// ─── 4. Parameters ─────────────────────────────────────────────────────────

/** The identifier of the product, taken from the address. */
type TProductParams = { readonly id: string };

// ─── 5. Contract ───────────────────────────────────────────────────────────

type TProductContract = TViewContract<TProductFeatures, TProductUi, TProductParams>;

// ─── 6. Templates ──────────────────────────────────────────────────────────

/** The sheet of the product, or `found: false` when the address names no product. */
const productTemplates = {
  page: bind<TProductContract>()({
    template: CatalogProductSheetTemplate,
    query: "catalog:product",
    params: ({ id }) => ({ id }),
    on: ["catalog:productsChanged"],
    select: (product) =>
      product === null
        ? { found: false, id: "", name: "", description: "", price: "" }
        : {
          found: true,
          id: product.id,
          name: product.name,
          description: product.description,
          price: euros(product.price)
        }
  })
} as const;
type TProductTemplates = typeof productTemplates;

// ─── 7. The View ───────────────────────────────────────────────────────────

/** The product page, with a link back to the catalogue. */
export class ProductView extends View<TProductContract>
  implements TViewCallbacks<TProductContract, TProductTemplates>
{
  // Declarations
  get features() {
    return productFeatures;
  }
  get uiEvents() {
    return productUi;
  }
  get uiElements() {
    return productElements;
  }
  override get markup() {
    return `<article class="ProductPage">` +
      `<a class="ProductPage-backLink" href="${href.home}" data-link="${href.home}">` +
      `← Catalogue</a><div class="ProductPage-details"></div></article>`;
  }
  override get templates(): TViewTemplates<TProductContract> {
    return productTemplates;
  }
  override get behaviors() {
    return [LinksBehavior] as const;
  }

  // Facts of the host
  onAddClick(fact: TFact<"itemId">, context: TFactContext<TProductContract>): void {
    if (fact.data.itemId !== null) context.trigger("cart:add", { productId: fact.data.itemId });
  }
}
