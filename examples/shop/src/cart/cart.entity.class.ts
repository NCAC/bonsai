/** L'état du panier : ses lignes, et les intentions qui les changent. */
import { Entity } from "@bonsai/core";
import type { TLine } from "./cart.types";

export type TCartState = { lines: TLine[] };

export class CartEntity extends Entity<
  TCartState,
  "cart:add" | "cart:setQuantity" | "cart:remove" | "cart:empty" | "cart:restore"
> {
  protected defineInitialState(): TCartState {
    return { lines: [] };
  }
}
