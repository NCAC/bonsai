/** La connexion simulée : nom et email, validés dans la View puis par la Feature. */
import {
  type TFact,
  type TFactContext,
  type TFeatureContract,
  type TLocalUpdate,
  type TUIContract,
  type TViewCallbacks,
  type TViewContract,
  ui,
  View
} from "@bonsai/core";
import { AccountFeature } from "../account.feature.class";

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
    return { field: ".SignInForm-input", form: ".SignInForm", error: ".SignInForm-error" };
  }
  override get template() {
    return `<section class="SignInPage"><h1 class="SignInPage-title">Connexion</h1>` +
      `<form class="SignInForm" novalidate>` +
      `<label class="SignInForm-field">Nom ` +
      `<input class="SignInForm-input" type="text" name="name" data-field="name">` +
      `</label>` +
      `<label class="SignInForm-field">Email ` +
      `<input class="SignInForm-input" type="email" name="email" data-field="email"></label>` +
      `<p class="SignInForm-error" role="alert"></p>` +
      `<button class="SignInForm-submit" type="submit">Se connecter</button></form></section>`;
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
