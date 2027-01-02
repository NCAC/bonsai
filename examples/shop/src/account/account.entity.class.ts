/** The state of the account: the signed-in user and the history of orders. */
import { Entity } from "@bonsai/core";
import type { TOrder } from "../checkout/checkout.types";
import type { TUser } from "./account.types";

// ─── 1. State ──────────────────────────────────────────────────────────────

/** The orders, the most recent first. */
export type TAccountState = { user: TUser | null; orders: TOrder[] };

// ─── 2. Intents ────────────────────────────────────────────────────────────

/** Sign in, sign out, record a placed order, restore from the session storage. */
type TAccountIntent =
  | "account:signIn"
  | "account:signOut"
  | "account:recordOrder"
  | "account:restore";

// ─── 3. The Entity ─────────────────────────────────────────────────────────

/** Nobody signed in and no order until the storage restores them. */
export class AccountEntity extends Entity<TAccountState, TAccountIntent> {
  protected defineInitialState(): TAccountState {
    return { user: null, orders: [] };
  }
}
