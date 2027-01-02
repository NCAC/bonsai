/** The state of the cart: its lines, and the intents that change them. */
import { Entity } from "@bonsai/core";
import type { TLine } from "./cart.types";

// ─── 1. State ──────────────────────────────────────────────────────────────

/** The lines, in the order they were added. */
export type TCartState = { lines: TLine[] };

// ─── 2. Intents ────────────────────────────────────────────────────────────

/** One intent per Command, plus emptying after an order and restoring from the storage. */
type TCartIntent = "cart:add" | "cart:setQuantity" | "cart:remove" | "cart:empty" | "cart:restore";

// ─── 3. The Entity ─────────────────────────────────────────────────────────

/** An empty cart until the storage restores it. */
export class CartEntity extends Entity<TCartState, TCartIntent> {
  protected defineInitialState(): TCartState {
    return { lines: [] };
  }
}
