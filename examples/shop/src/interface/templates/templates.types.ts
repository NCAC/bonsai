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
  /** État dynamique du menu : `"compact"` sous le premier point de rupture, sinon `"wide"`. */
  readonly layout: "compact" | "wide";
  /** `aria-expanded` du bouton : `"true"` quand la liste est visible. */
  readonly expanded: "true" | "false";
  /** Le bouton n'existe qu'en disposition compacte. */
  readonly toggleHidden: boolean;
  /** La liste se replie en disposition compacte, tant que le bouton ne l'a pas ouverte. */
  readonly listHidden: boolean;
  readonly items: readonly TMenuItem[];
};
