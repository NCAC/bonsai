/** L'état de la commande : l'étape, la livraison saisie, la commande passée. */
import { Entity } from "@bonsai/core";
import type { TOrder, TShipping, TStep } from "./checkout.types";

export type TCheckoutState = { step: TStep; shipping: TShipping | null; order: TOrder | null };

export class CheckoutEntity extends Entity<
  TCheckoutState,
  "checkout:ship" | "checkout:back" | "checkout:place" | "checkout:restart"
> {
  protected defineInitialState(): TCheckoutState {
    return { step: "shipping", shipping: null, order: null };
  }
}
