/** The token of the checkout Channel, apart from its Feature (see `cart.constants.ts`). */
import type { TChannelToken } from "@bonsai/core";
import type { TCheckoutChannel } from "./checkout.types";

/** The token of the Channel: its namespace and the Events it can emit. */
export const checkoutChannel: TChannelToken<TCheckoutChannel, "checkout"> = {
  namespace: "checkout",
  events: ["stepChanged", "orderPlaced"]
};
