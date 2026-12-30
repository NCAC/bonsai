/** Le jeton du Channel de la commande, à part de sa Feature (voir `cart.constants.ts`). */
import type { TChannelToken } from "@bonsai/core";
import type { TCheckoutChannel } from "./checkout.types";

export const checkoutChannel: TChannelToken<TCheckoutChannel, "checkout"> = {
  namespace: "checkout",
  events: ["stepChanged", "orderPlaced"]
};
