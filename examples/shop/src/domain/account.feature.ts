/**
 * Le compte client : une connexion simulée (nom et email, sans mot de passe)
 * et l'historique des commandes, gardés dans le stockage de session. Il
 * enregistre une commande quand elle est passée : il écoute la commande (D17).
 */
import {
  Entity,
  Feature,
  type TFeatureCallbacks,
  type TFeatureContext,
  type TFeatureDependencies
} from "@bonsai/core";
import {
  accountChannel,
  checkoutChannel,
  type TAccountChannel,
  type TOrder,
  type TUser
} from "./channels";
import { ordersStorage, userStorage } from "./storages";

type TAccountState = { user: TUser | null; orders: TOrder[] };

export class AccountEntity extends Entity<
  TAccountState,
  "account:signIn" | "account:signOut" | "account:recordOrder" | "account:restore"
> {
  protected defineInitialState(): TAccountState {
    return { user: null, orders: [] };
  }
}

const accountDependencies = {
  listens: [checkoutChannel],
  adapters: {
    queries: [userStorage.channel, ordersStorage.channel],
    triggers: [userStorage.channel, ordersStorage.channel]
  },
  dependsOn: [userStorage.channel, ordersStorage.channel]
} as const satisfies TFeatureDependencies;

type TAccountContext = TFeatureContext<TAccountChannel, AccountEntity, typeof accountDependencies>;

export class AccountFeature
  extends Feature<AccountEntity, TAccountChannel, "account", typeof accountDependencies>
  implements TFeatureCallbacks<TAccountChannel, AccountEntity, typeof accountDependencies>
{
  static readonly channel = accountChannel;
  get dependencies() {
    return accountDependencies;
  }
  protected get Entity() {
    return AccountEntity;
  }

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

  /** Écouter la commande, c'est traiter chacun de ses Events : celui-ci ne la concerne pas. */
  onCheckoutStepChangedEvent(): void {}

  /** Une commande passée entre dans l'historique (chorégraphie, D17). */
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

  onUserQuery(): TUser | null {
    return this.entity.state.user;
  }
  onOrdersQuery(): readonly TOrder[] {
    return this.entity.state.orders;
  }
}
