/** The types of the catalogue: its data, its Channel, and the data of its templates. */

// ─── 1. Data ───────────────────────────────────────────────────────────────

/** A category of the catalogue, addressed by its slug. */
export type TCategory = { readonly slug: string; readonly label: string };

/** A product of the catalogue; its price is a number of euros. */
export type TProduct = {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly price: number;
  readonly description: string;
};

// ─── 2. Channel ────────────────────────────────────────────────────────────

/** The catalogue only answers: no Command changes it. */
export type TCatalogChannel = {
  commands: Record<never, never>;
  /** Emitted when the products change (price, availability): nothing does it in the example. */
  events: { productsChanged: null };
  queries: {
    /** The products of a category, or all of them with `null`. */
    products: { params: { category: string | null }; result: readonly TProduct[] };
    /** A product, or `null` if it does not exist (the sheet of an unknown address). */
    product: { params: { id: string }; result: TProduct | null };
    /** Every category, in the order of the menu. */
    categories: { params: null; result: readonly TCategory[] };
    /** A category by its slug, or `null` (the whole catalogue, or an unknown slug). */
    category: { params: { slug: string | null }; result: TCategory | null };
  };
};

// ─── 3. Data of the templates ──────────────────────────────────────────────

/** A card of the product list: the price is already formatted. */
export type TProductCard = {
  readonly id: string;
  readonly name: string;
  readonly price: string;
  readonly href: string;
};

/** Data of the template `catalog.product-list`. */
export type TProductListData = { readonly products: readonly TProductCard[] };

/** Data of the template `catalog.product-sheet`: `found` is `false` for an unknown address. */
export type TProductSheetData = {
  readonly found: boolean;
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly price: string;
};
