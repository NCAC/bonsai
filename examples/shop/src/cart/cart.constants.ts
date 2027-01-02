/**
 * The token of the cart Channel, apart from its Feature: the cart listens to
 * the checkout, which queries it (D17); tokens carried by the classes of the
 * Features would form a cycle of imports.
 */
import type { TChannelToken } from "@bonsai/core";
import type { TCartChannel } from "./cart.types";

/** The token of the Channel: its namespace and the Events it can emit. */
export const cartChannel: TChannelToken<TCartChannel, "cart"> = {
  namespace: "cart",
  events: ["changed"]
};
