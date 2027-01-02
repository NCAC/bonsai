/**
 * The pages of the shop, derived from the path of the route.
 *
 * The router of Bonsai does no pattern matching (D15): it gives
 * `{ path, query, hash }`, and the application derives its page from it. A pure
 * function, shared by the page Composer and by the title of the document.
 */

// ─── 1. Pages ──────────────────────────────────────────────────────────────

/** A page of the shop, with what its address carries. */
export type TPage =
  | { readonly kind: "catalog"; readonly category: string | null }
  | { readonly kind: "product"; readonly id: string }
  | { readonly kind: "cart" }
  | { readonly kind: "checkout" }
  | { readonly kind: "account" }
  | { readonly kind: "notFound" };

// ─── 2. Addresses ──────────────────────────────────────────────────────────

/** The address of each page: the links and the routes are written from it. */
export const href = {
  home: "/",
  category: (slug: string): string => `/categorie/${slug}`,
  product: (id: string): string => `/produit/${id}`,
  cart: "/panier",
  checkout: "/commande",
  account: "/compte"
} as const;

// ─── 3. From a path to a page ──────────────────────────────────────────────

/** A slug or an identifier: anything else is an unknown address. */
const segment = /^[a-z0-9-]+$/;

/** The page of a path; an address that matches no page is `notFound`. */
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
