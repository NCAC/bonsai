/** L'état du compte : l'utilisateur connecté et l'historique des commandes. */
import { Entity } from "@bonsai/core";
import type { TOrder } from "../checkout/checkout.types";
import type { TUser } from "./account.types";

export type TAccountState = { user: TUser | null; orders: TOrder[] };

export class AccountEntity extends Entity<
  TAccountState,
  "account:signIn" | "account:signOut" | "account:recordOrder" | "account:restore"
> {
  protected defineInitialState(): TAccountState {
    return { user: null, orders: [] };
  }
}
