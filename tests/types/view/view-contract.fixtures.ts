/** Fixtures shared by the type tests of the View contract (tests/types/view/). */
import { type TChannelToken } from "@bonsai/kernel";

// ─── Fixtures : deux Features factices avec leurs TChannel ───────────────

export type TCartChannel = {
  readonly commands: { addItem: { productId: string; quantity: number } };
  readonly events: { itemAdded: { productId: string } };
  readonly queries: { count: { params: void; result: number } };
};

export type TUserChannel = {
  readonly commands: { signIn: { email: string } };
  readonly events: { signedIn: { userId: string } };
  readonly queries: { getProfile: { params: void; result: { name: string } } };
};

export class CartFeature {
  static readonly channel: TChannelToken<TCartChannel, "cart"> = {
    namespace: "cart"
  };
}

export class UserFeature {
  static readonly channel: TChannelToken<TUserChannel, "user"> = {
    namespace: "user"
  };
}
