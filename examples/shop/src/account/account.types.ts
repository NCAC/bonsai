/** Les types du compte : l'utilisateur, son Channel, et les données de son template. */
import type { TOrder } from "../checkout/checkout.types";

export type TUser = { readonly name: string; readonly email: string };

export type TAccountChannel = {
  commands: { signIn: TUser; signOut: null };
  events: { userChanged: { user: TUser | null }; ordersChanged: { count: number } };
  queries: {
    user: { params: null; result: TUser | null };
    orders: { params: null; result: readonly TOrder[] };
  };
};

export type TOrderRow = {
  readonly id: string;
  readonly summary: string;
  readonly total: string;
};

/** Données du template `account.order-list`. */
export type TOrderListData = { readonly empty: boolean; readonly orders: readonly TOrderRow[] };
