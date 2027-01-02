/** The state of the catalogue: the products and the categories, set from the constants. */
import { Entity } from "@bonsai/core";
import { CATEGORIES, PRODUCTS } from "./catalog.constants";
import type { TCategory, TProduct } from "./catalog.types";

// ─── 1. State ──────────────────────────────────────────────────────────────

/** The whole catalogue, held in memory. */
export type TCatalogState = { products: TProduct[]; categories: TCategory[] };

// ─── 2. The Entity ─────────────────────────────────────────────────────────

/** Read-only: it declares no intent (`never`). */
export class CatalogEntity extends Entity<TCatalogState, never> {
  protected defineInitialState(): TCatalogState {
    return { products: [...PRODUCTS], categories: [...CATEGORIES] };
  }
}
