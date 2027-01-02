/** The state of the checkout: the step, the shipping entered, the placed order. */
import { Entity } from "@bonsai/core";
import type { TOrder, TShipping, TStep } from "./checkout.types";

// ─── 1. State ──────────────────────────────────────────────────────────────

/** Only validated steps are kept: what is being typed lives in the Views. */
export type TCheckoutState = { step: TStep; shipping: TShipping | null; order: TOrder | null };

// ─── 2. Intents ────────────────────────────────────────────────────────────

/** Ship, go back, place the order, start again. */
type TCheckoutIntent = "checkout:ship" | "checkout:back" | "checkout:place" | "checkout:restart";

// ─── 3. The Entity ─────────────────────────────────────────────────────────

/** A checkout starts at the shipping step, with nothing entered. */
export class CheckoutEntity extends Entity<TCheckoutState, TCheckoutIntent> {
  protected defineInitialState(): TCheckoutState {
    return { step: "shipping", shipping: null, order: null };
  }
}
