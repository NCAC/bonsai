/** The catalogue: products and categories, read-only. */
import { Feature, type TFeatureCallbacks, type TFeatureDependencies } from "@bonsai/core";
import { catalogChannel } from "./catalog.constants";
import { CatalogEntity } from "./catalog.entity.class";
import type { TCatalogChannel, TCategory, TProduct } from "./catalog.types";

// ─── 1. Dependencies ───────────────────────────────────────────────────────

/** The catalogue needs no adapter: its data ship with the application. */
const catalogDependencies = {} as const satisfies TFeatureDependencies;
type TCatalogDependencies = typeof catalogDependencies;

// ─── 2. The Feature ────────────────────────────────────────────────────────

/** Answers the Queries of the catalogue from its Entity. */
export class CatalogFeature
  extends Feature<CatalogEntity, TCatalogChannel, "catalog", TCatalogDependencies>
  implements TFeatureCallbacks<TCatalogChannel, CatalogEntity, TCatalogDependencies>
{
  // Declarations
  static readonly channel = catalogChannel;
  get dependencies() {
    return catalogDependencies;
  }
  protected get Entity() {
    return CatalogEntity;
  }

  // Queries
  onProductsQuery({ category }: { category: string | null }): readonly TProduct[] {
    const { products } = this.entity.state;
    return category === null
      ? products
      : products.filter((product) => product.category === category);
  }
  onProductQuery({ id }: { id: string }): TProduct | null {
    return this.entity.state.products.find((product) => product.id === id) ?? null;
  }
  onCategoriesQuery(): readonly TCategory[] {
    return this.entity.state.categories;
  }
  onCategoryQuery({ slug }: { slug: string | null }): TCategory | null {
    return this.entity.state.categories.find((category) => category.slug === slug) ?? null;
  }
}
