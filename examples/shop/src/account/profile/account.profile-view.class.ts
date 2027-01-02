/** The profile: the signed-in user, the history of orders, signing out. */
import {
  bind,
  type TCreatedContext,
  type TFact,
  type TFactContext,
  type TFeatureContract,
  type TUIContract,
  type TUIElements,
  type TViewCallbacks,
  type TViewContract,
  type TViewTemplates,
  ui,
  View
} from "@bonsai/core";
import { euros } from "../../catalog/catalog.price";
import { AccountFeature } from "../account.feature.class";
import { AccountOrderListTemplate } from "./account.order-list.template";

// ─── 1. Features: what the profile listens to, triggers and queries ────────

/** The account, for the user and the orders, and to sign out. */
const profileFeatures = {
  account: {
    feature: AccountFeature,
    listens: ["ordersChanged"] as const,
    triggers: ["signOut"] as const,
    queries: ["user", "orders"] as const
  }
} satisfies TFeatureContract;
type TProfileFeatures = typeof profileFeatures;

// ─── 2. UI: the elements the profile writes or listens to ──────────────────

const profileUi = {
  /** The greeting, with the name and the email of the user. */
  greeting: ui<HTMLElement>()([]),
  /** The zone the history is projected into. */
  orders: ui<HTMLElement>()([]),
  /** The button that signs out. */
  signOut: ui<HTMLButtonElement>()(["click"])
} satisfies TUIContract;
type TProfileUi = typeof profileUi;

// ─── 3. Elements: the ROCS class of each key ───────────────────────────────

const profileElements = {
  greeting: ".AccountPage-greeting",
  orders: ".AccountPage-orders",
  signOut: ".AccountPage-signOut"
} satisfies TUIElements<TProfileUi>;

// ─── 4. Contract ───────────────────────────────────────────────────────────

type TProfileContract = TViewContract<TProfileFeatures, TProfileUi>;

// ─── 5. Templates ──────────────────────────────────────────────────────────

/** The history, or the notice that there is no order yet, projected again on each new order. */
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
type TProfileTemplates = typeof profileTemplates;

// ─── 6. The View ───────────────────────────────────────────────────────────

/** Shown only to a signed-in user: the routes send the others to the sign-in. */
export class ProfileView extends View<TProfileContract>
  implements TViewCallbacks<TProfileContract, TProfileTemplates>
{
  // Declarations
  get features() {
    return profileFeatures;
  }
  get uiEvents() {
    return profileUi;
  }
  get uiElements() {
    return profileElements;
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

  // Creation: the user does not change while the page is shown, so it is written once (ADR-47)
  onCreated(context: TCreatedContext<TProfileContract>): void {
    const user = context.query("account:user", null);
    if (user !== null) this.getUI("greeting").text(`Bonjour ${user.name} (${user.email})`);
  }

  // Facts of the host
  onSignOutClick(_fact: TFact, context: TFactContext<TProfileContract>): void {
    context.trigger("account:signOut", null);
  }
}
