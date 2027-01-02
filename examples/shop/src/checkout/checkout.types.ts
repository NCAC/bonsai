/** The types of the checkout: its steps, the placed order, its Channel. */

// ─── 1. Data ───────────────────────────────────────────────────────────────

/** The delivery address, validated by the shipping step. */
export type TShipping = { readonly name: string; readonly address: string; readonly city: string };
/** The card, checked by the domain (`isCardNumber`) and never kept. */
export type TPayment = { readonly cardholder: string; readonly card: string };
/** The step the checkout is at; `done` once the order is placed. */
export type TStep = "shipping" | "payment" | "done";

/** A placed order: created by the checkout, kept by the account. */
export type TOrder = {
  readonly id: string;
  readonly total: number;
  readonly items: number;
  readonly city: string;
};

// ─── 2. Channel ────────────────────────────────────────────────────────────

/** Each validated step is a Command; the placed order is told to the cart and the account. */
export type TCheckoutChannel = {
  commands: { submitShipping: TShipping; submitPayment: TPayment; back: null; restart: null };
  events: { stepChanged: { step: TStep }; orderPlaced: { order: TOrder } };
  queries: {
    step: { params: null; result: TStep };
    order: { params: null; result: TOrder | null };
  };
};
