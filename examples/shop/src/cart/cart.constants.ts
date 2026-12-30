/**
 * Le jeton du Channel du panier, à part de sa Feature : le panier écoute la
 * commande, qui l'interroge (D17) ; des jetons portés par les classes des
 * Features formeraient un cycle d'imports.
 */
import type { TChannelToken } from "@bonsai/core";
import type { TCartChannel } from "./cart.types";

export const cartChannel: TChannelToken<TCartChannel, "cart"> = {
  namespace: "cart",
  events: ["changed"]
};
