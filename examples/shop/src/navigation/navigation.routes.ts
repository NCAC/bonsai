/**
 * Les pages de la boutique, dérivées du chemin de la route.
 *
 * Le routeur de Bonsai ne fait pas de correspondance de motifs (D15) : il donne
 * `{ path, query, hash }`, et l'application en dérive sa page. Une fonction
 * pure, partagée par le Composer de page et par le titre du document.
 */

export type TPage =
  | { readonly kind: "catalog"; readonly category: string | null }
  | { readonly kind: "product"; readonly id: string }
  | { readonly kind: "cart" }
  | { readonly kind: "checkout" }
  | { readonly kind: "account" }
  | { readonly kind: "notFound" };

export const href = {
  home: "/",
  category: (slug: string): string => `/categorie/${slug}`,
  product: (id: string): string => `/produit/${id}`,
  cart: "/panier",
  checkout: "/commande",
  account: "/compte"
} as const;

const segment = /^[a-z0-9-]+$/;

export function pageOf(path: string): TPage {
  const parts = path.split("/").filter((part) => part !== "");
  const [first, second, ...rest] = parts;
  if (first === undefined) return { kind: "catalog", category: null };
  if (rest.length > 0) return { kind: "notFound" };
  if (first === "categorie" && second !== undefined && segment.test(second)) {
    return { kind: "catalog", category: second };
  }
  if (first === "produit" && second !== undefined && segment.test(second)) {
    return { kind: "product", id: second };
  }
  if (second !== undefined) return { kind: "notFound" };
  if (first === "panier") return { kind: "cart" };
  if (first === "commande") return { kind: "checkout" };
  if (first === "compte") return { kind: "account" };
  return { kind: "notFound" };
}
