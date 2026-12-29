/** Le compte : connexion simulée, puis profil et historique des commandes. */
import {
  bind,
  type TFact,
  type TFactContext,
  type TFeatureContract,
  type TLocalUpdate,
  type TUIContract,
  type TViewCallbacks,
  type TViewContract,
  type TViewTemplates,
  ui,
  View
} from "@bonsai/core";
import { AccountFeature } from "../domain/account.feature";
import { euros } from "../domain/products";
import { OrderListTemplate } from "./templates/order-list.template";
import { textTemplate } from "./text.template";

// ─── Connexion ──────────────────────────────────────────────────────────────

type TSignInLocal = { name: string; email: string; error: string };

const signInFeatures = {
  account: {
    feature: AccountFeature,
    listens: [] as const,
    triggers: ["signIn"] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;
const signInUi = {
  field: ui<HTMLInputElement>()(["input"], { data: ["field"], capture: ["value"] }),
  form: ui<HTMLFormElement>()(["submit"], { cancelDefault: ["submit"] }),
  error: ui<HTMLElement>()([])
} satisfies TUIContract;
type TSignInContract = TViewContract<
  typeof signInFeatures,
  typeof signInUi,
  Record<never, never>,
  TSignInLocal
>;

export class SignInView extends View<TSignInContract> implements TViewCallbacks<TSignInContract> {
  get features() {
    return signInFeatures;
  }
  get uiEvents() {
    return signInUi;
  }
  get uiElements() {
    return { field: "input[data-field]", form: "form", error: "[data-ui='error']" };
  }
  override get template() {
    return `<h1 class="page-title">Connexion</h1><form class="sign-in" novalidate>` +
      `<label>Nom <input type="text" name="name" data-field="name"></label>` +
      `<label>Email <input type="email" name="email" data-field="email"></label>` +
      `<p class="errors" data-ui="error" role="alert"></p>` +
      `<button type="submit">Se connecter</button></form>`;
  }
  override get localState(): TSignInLocal {
    return { name: "", email: "", error: "" };
  }
  onFieldInput(fact: TFact<"field", "value">, context: TFactContext<TSignInContract>): void {
    const field = fact.data.field;
    const value = fact.value.trim();
    context.updateLocal((draft) => {
      if (field === "name") draft.name = value;
      if (field === "email") draft.email = value;
    });
  }
  onFormSubmit(_fact: TFact, context: TFactContext<TSignInContract>): void {
    const { name, email } = context.local;
    const error = name === "" ? "Le nom est requis." : email.includes("@") ? "" : "Email invalide.";
    context.updateLocal((draft) => {
      draft.error = error;
    });
    if (error === "") context.trigger("account:signIn", { name, email });
  }
  onLocalErrorUpdated({ actual }: TLocalUpdate<string>): void {
    this.getUI("error").text(actual);
  }
}

// ─── Profil ─────────────────────────────────────────────────────────────────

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
  greeting: bind<TProfileContract>()({
    template: textTemplate<{ name: string; email: string } | null>((user) =>
      user === null ? "" : `Bonjour ${user.name} (${user.email})`
    ),
    query: "account:user",
    params: null,
    on: ["account:ordersChanged"]
  }),
  orders: bind<TProfileContract>()({
    template: OrderListTemplate,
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
      greeting: "[data-ui='greeting']",
      orders: "[data-ui='orders']",
      signOut: "button.sign-out"
    };
  }
  override get template() {
    return `<h1 class="page-title">Mon compte</h1><p data-ui="greeting"></p>` +
      `<h2>Mes commandes</h2><div data-ui="orders"></div>` +
      `<button type="button" class="sign-out">Se déconnecter</button>`;
  }
  override get templates(): TViewTemplates<TProfileContract> {
    return profileTemplates;
  }
  onSignOutClick(_fact: TFact, context: TFactContext<TProfileContract>): void {
    context.trigger("account:signOut", null);
  }
}
