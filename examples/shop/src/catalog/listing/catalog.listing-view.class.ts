/** Le catalogue : tous les produits, ou ceux d'une catégorie, avec l'ajout au panier. */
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
import { textTemplate } from "../../shop.text-template";
import { CatalogFeature } from "../catalog.feature.class";
import { euros } from "../catalog.price";
import { CatalogProductListTemplate } from "./catalog.product-list.template";

/** Ajouter au panier depuis une carte : le produit est l'élément `data-item-id` de la carte. */
const catalogUi = {
  title: ui<HTMLElement>()([]),
  page: ui<HTMLElement>()([]),
  add: ui<HTMLButtonElement>()(["click"], { data: ["itemId"] })
} satisfies TUIContract;

const catalogElements = {
  title: ".CatalogPage-title",
  page: ".CatalogPage-products",
  add: ".CatalogProduct-add"
} satisfies TUIElements<typeof catalogUi>;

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

type TCatalogContract = TViewContract<
  typeof catalogFeatures,
  typeof catalogUi,
  { readonly category: string | null }
>;

const catalogTemplates = {
  // Ni le `template` ni `select` ne lisent les paramètres de création :
  // le titre passe par une Query.
  title: bind<TCatalogContract>()({
    template: textTemplate<{ label: string } | null>((category) =>
      category?.label ?? "Tout le catalogue"
    ),
    query: "catalog:category",
    params: ({ category }) => ({ slug: category }),
    on: ["catalog:productsChanged"]
  }),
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

export class CatalogView extends View<TCatalogContract>
  implements TViewCallbacks<TCatalogContract, typeof catalogTemplates>
{
  get features() {
    return catalogFeatures;
  }
  get uiEvents() {
    return catalogUi;
  }
  get uiElements() {
    return catalogElements;
  }
  override get template() {
    return `<section class="CatalogPage"><h1 class="CatalogPage-title"></h1>` +
      `<div class="CatalogPage-products"></div></section>`;
  }
  override get templates(): TViewTemplates<TCatalogContract> {
    return catalogTemplates;
  }
  override get behaviors() {
    return [LinksBehavior] as const;
  }
  onAddClick(fact: TFact<"itemId">, context: TFactContext<TCatalogContract>): void {
    if (fact.data.itemId !== null) context.trigger("cart:add", { productId: fact.data.itemId });
  }
}
