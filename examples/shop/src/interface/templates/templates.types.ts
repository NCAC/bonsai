/** Données des templates compilés : ce que leur `select` prépare depuis les Queries. */

export type TProductCard = {
  readonly id: string;
  readonly name: string;
  readonly price: string;
  readonly href: string;
};
export type TProductListData = { readonly products: readonly TProductCard[] };

export type TProductDetailData = {
  readonly found: boolean;
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly price: string;
};

export type TCartLineRow = {
  readonly productId: string;
  readonly name: string;
  readonly quantity: number;
  readonly total: string;
};
export type TCartLinesData = { readonly empty: boolean; readonly lines: readonly TCartLineRow[] };

export type TOrderRow = {
  readonly id: string;
  readonly summary: string;
  readonly total: string;
};
export type TOrderListData = { readonly empty: boolean; readonly orders: readonly TOrderRow[] };

export type TMenuItem = { readonly href: string; readonly label: string };
export type THeaderMenuData = {
  /** `"true"` sous le premier point de rupture : le menu se replie derrière son bouton. */
  readonly compact: string;
  readonly open: string;
  readonly items: readonly TMenuItem[];
};
