/** Le profil : l'utilisateur connecté, son historique de commandes, la déconnexion. */
import {
  bind,
  type TCreatedContext,
  type TFact,
  type TFactContext,
  type TFeatureContract,
  type TUIContract,
  type TViewCallbacks,
  type TViewContract,
  type TViewTemplates,
  ui,
  View
} from "@bonsai/core";
import { euros } from "../../catalog/catalog.price";
import { AccountFeature } from "../account.feature.class";
import { AccountOrderListTemplate } from "./account.order-list.template";

const profileFeatures = {
  account: {
    feature: AccountFeature,
    listens: ["ordersChanged"] as const,
    triggers: ["signOut"] as const,
    queries: ["user", "orders"] as const
  }
} satisfies TFeatureContract;
const profileUi = {
  greeting: ui<HTMLElement>()([]),
  orders: ui<HTMLElement>()([]),
  signOut: ui<HTMLButtonElement>()(["click"])
} satisfies TUIContract;
type TProfileContract = TViewContract<typeof profileFeatures, typeof profileUi>;

const profileTemplates = {
  orders: bind<TProfileContract>()({
    template: AccountOrderListTemplate,
    query: "account:orders",
    params: null,
    on: ["account:ordersChanged"],
    select: (orders) => ({
      empty: orders.length === 0,
      orders: orders.map((order) => ({
        id: order.id,
        summary: `${order.items} article(s), livraison à ${order.city}`,
        total: euros(order.total)
      }))
    })
  })
} as const;

export class ProfileView extends View<TProfileContract>
  implements TViewCallbacks<TProfileContract, typeof profileTemplates>
{
  get features() {
    return profileFeatures;
  }
  get uiEvents() {
    return profileUi;
  }
  get uiElements() {
    return {
      greeting: ".AccountPage-greeting",
      orders: ".AccountPage-orders",
      signOut: ".AccountPage-signOut"
    };
  }
  override get markup() {
    return `<section class="AccountPage"><h1 class="AccountPage-title">Mon compte</h1>` +
      `<p class="AccountPage-greeting"></p>` +
      `<h2 class="AccountPage-ordersTitle">Mes commandes</h2><div class="AccountPage-orders">` +
      `</div>` +
      `<button class="AccountPage-signOut" type="button">Se déconnecter</button></section>`;
  }
  override get templates(): TViewTemplates<TProfileContract> {
    return profileTemplates;
  }
  // L'utilisateur ne change pas tant que la page du compte est affichée : écrit une fois (ADR-47).
  onCreated(context: TCreatedContext<TProfileContract>): void {
    const user = context.query("account:user", null);
    if (user !== null) this.getUI("greeting").text(`Bonjour ${user.name} (${user.email})`);
  }
  onSignOutClick(_fact: TFact, context: TFactContext<TProfileContract>): void {
    context.trigger("account:signOut", null);
  }
}
