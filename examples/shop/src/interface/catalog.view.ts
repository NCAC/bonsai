/** Le catalogue (tout, ou une catégorie) et la fiche d'un produit. */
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
import { CartFeature } from "../domain/cart.feature";
import { CatalogFeature } from "../domain/catalog.feature";
import { euros } from "../domain/products";
import { LinksBehavior } from "./links.behavior";
import { href } from "./routes";
import { ProductDetailTemplate } from "./templates/product-detail.template";
import { ProductListTemplate } from "./templates/product-list.template";
import { textTemplate } from "./text.template";

/** Ajouter au panier, depuis une carte ou une fiche : le produit est l'élément `data-item-id`. */
const productUi = {
  page: ui<HTMLElement>()([]),
  add: ui<HTMLButtonElement>()(["click"], { data: ["itemId"] })
} satisfies TUIContract;
const productElements = { page: "[data-ui='page']", add: "button.add" } satisfies TUIElements<
  typeof productUi
>;

const catalogUi = { ...productUi, title: ui<HTMLElement>()([]) } satisfies TUIContract;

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
  // Ni le `template` ni `select` ne lisent les paramètres de création : le titre passe par une Query.
  title: bind<TCatalogContract>()({
    template: textTemplate<{ label: string } | null>((category) =>
      category?.label ?? "Tout le catalogue"
    ),
    query: "catalog:category",
    params: ({ category }) => ({ slug: category }),
    on: ["catalog:productsChanged"]
  }),
  page: bind<TCatalogContract>()({
    template: ProductListTemplate,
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
    return { ...productElements, title: "[data-ui='title']" };
  }
  override get template() {
    return `<h1 class="page-title" data-ui="title"></h1><section data-ui="page"></section>`;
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

// ─── Fiche produit ──────────────────────────────────────────────────────────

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
    template: ProductDetailTemplate,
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
    return `<a class="back" href="${href.home}" data-link="${href.home}">← Catalogue</a><section data-ui="page"></section>`;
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
