/** Les types du catalogue : ses données, son Channel, et les données de ses templates. */

export type TCategory = { readonly slug: string; readonly label: string };

export type TProduct = {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly price: number;
  readonly description: string;
};

export type TCatalogChannel = {
  commands: Record<never, never>;
  /** Émis quand les produits changent (prix, disponibilité) : rien ne le fait dans l'exemple. */
  events: { productsChanged: null };
  queries: {
    /** Les produits d'une catégorie, ou tous avec `null`. */
    products: { params: { category: string | null }; result: readonly TProduct[] };
    /** Un produit, ou `null` s'il n'existe pas (fiche d'une adresse inconnue). */
    product: { params: { id: string }; result: TProduct | null };
    categories: { params: null; result: readonly TCategory[] };
    /** Une catégorie par son slug, ou `null` (tout le catalogue, ou un slug inconnu). */
    category: { params: { slug: string | null }; result: TCategory | null };
  };
};

/** Une carte de la liste des produits. */
export type TProductCard = {
  readonly id: string;
  readonly name: string;
  readonly price: string;
  readonly href: string;
};

/** Données du template `catalog.product-list`. */
export type TProductListData = { readonly products: readonly TProductCard[] };

/** Données du template `catalog.product-sheet` : `found` à `false` pour une adresse inconnue. */
export type TProductSheetData = {
  readonly found: boolean;
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly price: string;
};
