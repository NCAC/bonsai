/** The token of the account Channel, apart from its Feature (see `cart.constants.ts`). */
import type { TChannelToken } from "@bonsai/core";
import type { TAccountChannel } from "./account.types";

/** The token of the Channel: its namespace and the Events it can emit. */
export const accountChannel: TChannelToken<TAccountChannel, "account"> = {
  namespace: "account",
  events: ["userChanged", "ordersChanged"]
};
