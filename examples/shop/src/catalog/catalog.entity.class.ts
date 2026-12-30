/** L'état du catalogue : les produits et les catégories, initialisés depuis les constantes. */
import { Entity } from "@bonsai/core";
import { CATEGORIES, PRODUCTS } from "./catalog.constants";
import type { TCategory, TProduct } from "./catalog.types";

export type TCatalogState = { products: TProduct[]; categories: TCategory[] };

export class CatalogEntity extends Entity<TCatalogState, never> {
  protected defineInitialState(): TCatalogState {
    return { products: [...PRODUCTS], categories: [...CATEGORIES] };
  }
}
