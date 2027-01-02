/**
 * The catalogue: the token of its Channel and its data, static and shared by
 * the server and the client.
 */
import type { TChannelToken } from "@bonsai/core";
import type { TCatalogChannel, TCategory, TProduct } from "./catalog.types";

/** The token of the Channel: its namespace and the Events it can emit. */
export const catalogChannel: TChannelToken<TCatalogChannel, "catalog"> = {
  namespace: "catalog",
  events: ["productsChanged"]
};

/** The categories, in the order of the menu. */
export const CATEGORIES: readonly TCategory[] = [
  { slug: "arbres", label: "Arbres" },
  { slug: "pots", label: "Pots" },
  { slug: "outils", label: "Outils" }
];

/** The products on sale; their texts are the content of the demonstration. */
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
