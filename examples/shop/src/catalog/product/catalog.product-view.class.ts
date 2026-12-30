/** La page d'un produit : sa fiche, ou l'avis qu'il n'existe pas. */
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

/** Ajouter au panier depuis la fiche : le produit est l'élément `data-item-id` de la fiche. */
const productUi = {
  page: ui<HTMLElement>()([]),
  add: ui<HTMLButtonElement>()(["click"], { data: ["itemId"] })
} satisfies TUIContract;

const productElements = {
  page: ".ProductPage-details",
  add: ".ProductSheet-add"
} satisfies TUIElements<typeof productUi>;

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

type TProductContract = TViewContract<
  typeof productFeatures,
  typeof productUi,
  { readonly id: string }
>;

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

export class ProductView extends View<TProductContract>
  implements TViewCallbacks<TProductContract, typeof productTemplates>
{
  get features() {
    return productFeatures;
  }
  get uiEvents() {
    return productUi;
  }
  get uiElements() {
    return productElements;
  }
  override get template() {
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
  onAddClick(fact: TFact<"itemId">, context: TFactContext<TProductContract>): void {
    if (fact.data.itemId !== null) context.trigger("cart:add", { productId: fact.data.itemId });
  }
}
