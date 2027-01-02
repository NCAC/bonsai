/**
 * The customer account: a simulated sign-in (name and email, no password) and
 * the history of orders, kept in the session storage. It records an order when
 * it is placed: it listens to the checkout (D17).
 */
import {
  Feature,
  type TFeatureCallbacks,
  type TFeatureContext,
  type TFeatureDependencies
} from "@bonsai/core";
import { checkoutChannel } from "../checkout/checkout.constants";
import type { TOrder } from "../checkout/checkout.types";
import { accountChannel } from "./account.constants";
import { AccountEntity } from "./account.entity.class";
import { ordersStorage, userStorage } from "./account.storage";
import type { TAccountChannel, TUser } from "./account.types";

// ─── 1. Dependencies ───────────────────────────────────────────────────────

/** The checkout, listened to for the placed order; the two storages, started before the account. */
const accountDependencies = {
  listens: [checkoutChannel],
  adapters: {
    queries: [userStorage.channel, ordersStorage.channel],
    triggers: [userStorage.channel, ordersStorage.channel]
  },
  dependsOn: [userStorage.channel, ordersStorage.channel]
} as const satisfies TFeatureDependencies;
type TAccountDependencies = typeof accountDependencies;

// ─── 2. Context ────────────────────────────────────────────────────────────

/** What the handlers receive: queries, mutations and emissions typed by the contract. */
type TAccountContext = TFeatureContext<TAccountChannel, AccountEntity, TAccountDependencies>;

// ─── 3. The Feature ────────────────────────────────────────────────────────

/** Signs the user in and out, and keeps the history; each change is written to the storage. */
export class AccountFeature
  extends Feature<AccountEntity, TAccountChannel, "account", TAccountDependencies>
  implements TFeatureCallbacks<TAccountChannel, AccountEntity, TAccountDependencies>
{
  // Declarations
  static readonly channel = accountChannel;
  get dependencies() {
    return accountDependencies;
  }
  protected get Entity() {
    return AccountEntity;
  }

  // Start-up: restored before the account is published (C.1)
  override onInit(context: TAccountContext): void {
    const user = context.query(
      userStorage.channel,
      "get",
      { key: "user" }
    );
    const orders = context.query(
      ordersStorage.channel,
      "get",
      { key: "orders" }
    );
    if (user.state !== "present" && orders.state !== "present") return;
    context.mutate("account:restore", (draft) => {
      if (user.state === "present") draft.user = { ...user.value };
      if (orders.state === "present") draft.orders = orders.value.map((order) => ({ ...order }));
    });
  }

  // Commands
  onSignInCommand(user: TUser, context: TAccountContext): void {
    if (user.name === "" || !user.email.includes("@")) return;
    const signed = { name: user.name, email: user.email };
    context.mutate("account:signIn", (draft) => {
      draft.user = signed;
    });
    context.emit("userChanged", { user: signed });
    context.trigger(
      userStorage.channel,
      "set",
      { key: "user", value: signed }
    );
  }

  onSignOutCommand(_payload: null, context: TAccountContext): void {
    context.mutate("account:signOut", (draft) => {
      draft.user = null;
    });
    context.emit("userChanged", { user: null });
    context.trigger(
      userStorage.channel,
      "remove",
      { key: "user" }
    );
  }

  // Events of the checkout
  /** Listening to the checkout means handling each of its Events: this one is not for us. */
  onCheckoutStepChangedEvent(): void {}

  /** A placed order enters the history (choreography, D17). */
  onCheckoutOrderPlacedEvent({ order }: { order: TOrder }, context: TAccountContext): void {
    context.mutate("account:recordOrder", (draft) => {
      draft.orders.unshift({ ...order });
    });
    const orders = this.entity.state.orders;
    context.emit("ordersChanged", { count: orders.length });
    context.trigger(
      ordersStorage.channel,
      "set",
      { key: "orders", value: orders.map((each) => ({ ...each })) }
    );
  }

  // Queries
  onUserQuery(): TUser | null {
    return this.entity.state.user;
  }
  onOrdersQuery(): readonly TOrder[] {
    return this.entity.state.orders;
  }
}
