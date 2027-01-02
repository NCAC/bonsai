/**
 * The storages of the account (adapters of the domain, ADR-37): the session
 * survives navigating in the tab. One instance per entry: the Query `get` types
 * its value by the union of the entries of the instance, not by the key asked.
 */
import { SessionStorageAdapter } from "@bonsai/core";
import type { TOrder } from "../checkout/checkout.types";
import type { TUser } from "./account.types";

// ─── 1. The user ───────────────────────────────────────────────────────────

/** What is stored for the user: one entry. */
type TUserStorageEntries = { readonly user: TUser };

/** The session storage of the user, scoped by a prefix of its own. */
export const userStorage = SessionStorageAdapter.entries<TUserStorageEntries>().scope(
  "userStorage",
  { prefix: "boutique.utilisateur:" }
);

// ─── 2. The orders ─────────────────────────────────────────────────────────

/** What is stored for the history: one entry. */
type TOrdersStorageEntries = { readonly orders: readonly TOrder[] };

/** The session storage of the history, scoped by a prefix of its own. */
export const ordersStorage = SessionStorageAdapter.entries<TOrdersStorageEntries>()
  .scope(
    "ordersStorage",
    { prefix: "boutique.commandes:" }
  );
