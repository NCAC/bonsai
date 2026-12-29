/**
 * Les stockages de la boutique (adaptateurs du domaine, ADR-37) : le panier
 * survit au rechargement (stockage local), la session du compte à la
 * navigation dans l'onglet (stockage de session).
 *
 * Une instance par entrée : la Query `get` type sa valeur par l'union des
 * entrées de l'instance, pas par la clé demandée.
 */
import { LocalStorageAdapter, SessionStorageAdapter } from "@bonsai/core";
import type { TLine, TOrder, TUser } from "./channels";

export const cartStorage = LocalStorageAdapter.entries<{ readonly lines: readonly TLine[] }>()
  .scope(
    "cartStorage",
    { prefix: "boutique.panier:" }
  );

export const userStorage = SessionStorageAdapter.entries<{ readonly user: TUser }>().scope(
  "userStorage",
  { prefix: "boutique.utilisateur:" }
);

export const ordersStorage = SessionStorageAdapter.entries<{ readonly orders: readonly TOrder[] }>()
  .scope("ordersStorage", { prefix: "boutique.commandes:" });
