/** The types of the account: the user, its Channel, and the data of its template. */
import type { TOrder } from "../checkout/checkout.types";

// ─── 1. Data ───────────────────────────────────────────────────────────────

/** The signed-in user: a simulated sign-in, with no password. */
export type TUser = { readonly name: string; readonly email: string };

// ─── 2. Channel ────────────────────────────────────────────────────────────

/** Signing in and out; the history of orders grows when the checkout places one. */
export type TAccountChannel = {
  commands: { signIn: TUser; signOut: null };
  events: { userChanged: { user: TUser | null }; ordersChanged: { count: number } };
  queries: {
    user: { params: null; result: TUser | null };
    orders: { params: null; result: readonly TOrder[] };
  };
};

// ─── 3. Data of the template ───────────────────────────────────────────────

/** A row of the history: the summary and the total are already formatted. */
export type TOrderRow = {
  readonly id: string;
  readonly summary: string;
  readonly total: string;
};

/** Data of the template `account.order-list`. */
export type TOrderListData = { readonly empty: boolean; readonly orders: readonly TOrderRow[] };
