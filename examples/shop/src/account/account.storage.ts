/**
 * Les stockages du compte (adaptateurs du domaine, ADR-37) : la session survit à
 * la navigation dans l'onglet. Une instance par entrée : la Query `get` type sa
 * valeur par l'union des entrées de l'instance, pas par la clé demandée.
 */
import { SessionStorageAdapter } from "@bonsai/core";
import type { TOrder } from "../checkout/checkout.types";
import type { TUser } from "./account.types";

export const userStorage = SessionStorageAdapter.entries<{ readonly user: TUser }>().scope(
  "userStorage",
  { prefix: "boutique.utilisateur:" }
);

export const ordersStorage = SessionStorageAdapter.entries<{ readonly orders: readonly TOrder[] }>()
  .scope(
    "ordersStorage",
    { prefix: "boutique.commandes:" }
  );
