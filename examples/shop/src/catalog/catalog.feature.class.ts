/** Le catalogue : produits et catégories, en lecture seule. */
import { Feature, type TFeatureCallbacks, type TFeatureDependencies } from "@bonsai/core";
import { catalogChannel } from "./catalog.constants";
import { CatalogEntity } from "./catalog.entity.class";
import type { TCatalogChannel, TCategory, TProduct } from "./catalog.types";

const catalogDependencies = {} as const satisfies TFeatureDependencies;

export class CatalogFeature
  extends Feature<CatalogEntity, TCatalogChannel, "catalog", typeof catalogDependencies>
  implements TFeatureCallbacks<TCatalogChannel, CatalogEntity, typeof catalogDependencies>
{
  static readonly channel = catalogChannel;
  get dependencies() {
    return catalogDependencies;
  }
  protected get Entity() {
    return CatalogEntity;
  }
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
