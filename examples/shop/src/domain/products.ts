/** Données du catalogue : statiques, partagées par le serveur et le client. */

export type TCategory = { readonly slug: string; readonly label: string };

export type TProduct = {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly price: number;
  readonly description: string;
};

export const CATEGORIES: readonly TCategory[] = [
  { slug: "arbres", label: "Arbres" },
  { slug: "pots", label: "Pots" },
  { slug: "outils", label: "Outils" }
];

export const PRODUCTS: readonly TProduct[] = [
  {
    id: "erable",
    name: "Érable du Japon",
    category: "arbres",
    price: 89,
    description: "Feuillage rouge à l'automne, quinze ans de formation."
  },
  {
    id: "genevrier",
    name: "Genévrier de Chine",
    category: "arbres",
    price: 64,
    description: "Bois mort travaillé, rustique en extérieur."
  },
  {
    id: "ficus",
    name: "Ficus retusa",
    category: "arbres",
    price: 35,
    description: "Le compagnon d'intérieur des débutants."
  },
  {
    id: "pot-email",
    name: "Pot émaillé bleu",
    category: "pots",
    price: 28,
    description: "Grès émaillé, trous de drainage et de ligature."
  },
  {
    id: "pot-brut",
    name: "Pot en grès brut",
    category: "pots",
    price: 19,
    description: "Rectangulaire, pour les conifères."
  },
  {
    id: "ciseaux",
    name: "Ciseaux à bourgeons",
    category: "outils",
    price: 24,
    description: "Acier forgé, lames fines pour la taille d'entretien."
  },
  {
    id: "pince",
    name: "Pince concave",
    category: "outils",
    price: 42,
    description: "Coupe en creux qui cicatrise sans bourrelet."
  }
];

/** Montant affiché en euros : « 89,00 € ». */
export const euros = (amount: number): string => `${amount.toFixed(2).replace(".", ",")} €`;
