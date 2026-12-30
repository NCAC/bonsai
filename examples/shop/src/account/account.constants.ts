/** Le jeton du Channel du compte, à part de sa Feature (voir `cart.constants.ts`). */
import type { TChannelToken } from "@bonsai/core";
import type { TAccountChannel } from "./account.types";

export const accountChannel: TChannelToken<TAccountChannel, "account"> = {
  namespace: "account",
  events: ["userChanged", "ordersChanged"]
};
