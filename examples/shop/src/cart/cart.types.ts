/** Les types du panier : ses lignes, son Channel, et les données de son template. */

export type TLine = {
  readonly productId: string;
  readonly name: string;
  readonly price: number;
  readonly quantity: number;
};

/** Ce que voit l'interface à chaque changement du panier : de quoi projeter sans relire. */
export type TCartSummary = { readonly count: number; readonly total: number };

export type TCartChannel = {
  commands: {
    add: { productId: string };
    setQuantity: { productId: string; quantity: number };
    remove: { productId: string };
  };
  events: { changed: TCartSummary };
  queries: {
    lines: { params: null; result: readonly TLine[] };
    summary: { params: null; result: TCartSummary };
  };
};

export type TCartLineRow = {
  readonly productId: string;
  readonly name: string;
  readonly quantity: number;
  readonly total: string;
};

/** Données du template `cart.lines`. */
export type TCartLinesData = { readonly empty: boolean; readonly lines: readonly TCartLineRow[] };
