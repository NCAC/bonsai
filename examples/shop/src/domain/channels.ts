/**
 * Les contrats et les jetons des Channels du domaine, à part des Features.
 *
 * Les Features se coordonnent par leurs Events (D17) : le panier et le compte
 * écoutent la commande, qui les interroge. Déclarés dans le module de chaque
 * Feature, les jetons formeraient un cycle d'imports.
 */
import type { TChannelToken } from "@bonsai/core";
import type { TCategory, TProduct } from "./products";

// ─── Types partagés ─────────────────────────────────────────────────────────

export type TLine = {
  readonly productId: string;
  readonly name: string;
  readonly price: number;
  readonly quantity: number;
};
/** Ce que voit l'interface à chaque changement du panier : de quoi projeter sans relire. */
export type TCartSummary = { readonly count: number; readonly total: number };

export type TUser = { readonly name: string; readonly email: string };
export type TOrder = {
  readonly id: string;
  readonly total: number;
  readonly items: number;
  readonly city: string;
};

export type TShipping = { readonly name: string; readonly address: string; readonly city: string };
export type TPayment = { readonly cardholder: string; readonly card: string };
export type TStep = "shipping" | "payment" | "done";

// ─── Contrats ───────────────────────────────────────────────────────────────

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

export type TAccountChannel = {
  commands: { signIn: TUser; signOut: null };
  events: { userChanged: { user: TUser | null }; ordersChanged: { count: number } };
  queries: {
    user: { params: null; result: TUser | null };
    orders: { params: null; result: readonly TOrder[] };
  };
};

export type TCheckoutChannel = {
  commands: { submitShipping: TShipping; submitPayment: TPayment; back: null; restart: null };
  events: { stepChanged: { step: TStep }; orderPlaced: { order: TOrder } };
  queries: {
    step: { params: null; result: TStep };
    order: { params: null; result: TOrder | null };
  };
};

// ─── Jetons ─────────────────────────────────────────────────────────────────

export const catalogChannel: TChannelToken<TCatalogChannel, "catalog"> = {
  namespace: "catalog",
  events: ["productsChanged"]
};
export const cartChannel: TChannelToken<TCartChannel, "cart"> = {
  namespace: "cart",
  events: ["changed"]
};
export const accountChannel: TChannelToken<TAccountChannel, "account"> = {
  namespace: "account",
  events: ["userChanged", "ordersChanged"]
};
export const checkoutChannel: TChannelToken<TCheckoutChannel, "checkout"> = {
  namespace: "checkout",
  events: ["stepChanged", "orderPlaced"]
};
