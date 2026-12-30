/** Les types de la commande : ses étapes, la commande passée, son Channel. */

export type TShipping = { readonly name: string; readonly address: string; readonly city: string };
export type TPayment = { readonly cardholder: string; readonly card: string };
export type TStep = "shipping" | "payment" | "done";

/** Une commande passée : créée par la commande, gardée par le compte. */
export type TOrder = {
  readonly id: string;
  readonly total: number;
  readonly items: number;
  readonly city: string;
};

export type TCheckoutChannel = {
  commands: { submitShipping: TShipping; submitPayment: TPayment; back: null; restart: null };
  events: { stepChanged: { step: TStep }; orderPlaced: { order: TOrder } };
  queries: {
    step: { params: null; result: TStep };
    order: { params: null; result: TOrder | null };
  };
};
