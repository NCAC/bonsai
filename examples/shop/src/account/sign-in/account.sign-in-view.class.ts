/** The simulated sign-in: name and email, validated in the View, then by the Feature. */
import {
  type TFact,
  type TFactContext,
  type TFeatureContract,
  type TLocalUpdate,
  type TUIContract,
  type TUIElements,
  type TViewCallbacks,
  type TViewContract,
  ui,
  View
} from "@bonsai/core";
import { AccountFeature } from "../account.feature.class";

// ─── 1. Features: what the sign-in triggers ────────────────────────────────

/** The account, to sign the user in. */
const signInFeatures = {
  account: {
    feature: AccountFeature,
    listens: [] as const,
    triggers: ["signIn"] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;
type TSignInFeatures = typeof signInFeatures;

// ─── 2. UI: the elements the form writes or listens to ─────────────────────

const signInUi = {
  /** Any field; `data-field` tells which one, `value` is captured on each input. */
  field: ui<HTMLInputElement>()(["input"], { data: ["field"], capture: ["value"] }),
  /** The form, whose submission is kept from reloading the page. */
  form: ui<HTMLFormElement>()(["submit"], { cancelDefault: ["submit"] }),
  /** The error, announced as an alert. */
  error: ui<HTMLElement>()([])
} satisfies TUIContract;
type TSignInUi = typeof signInUi;

// ─── 3. Elements: the ROCS class of each key ───────────────────────────────

const signInElements = {
  field: ".SignInForm-input",
  form: ".SignInForm",
  error: ".SignInForm-error"
} satisfies TUIElements<TSignInUi>;

// ─── 4. Parameters and local state ─────────────────────────────────────────

/** The page receives nothing from its Composer. */
type TSignInParams = Record<never, never>;
/** What is being typed, and the error shown: it stays in the View until it is valid. */
type TSignInLocal = { name: string; email: string; error: string };

// ─── 5. Contract ───────────────────────────────────────────────────────────

type TSignInContract = TViewContract<TSignInFeatures, TSignInUi, TSignInParams, TSignInLocal>;

// ─── 6. The View ───────────────────────────────────────────────────────────

/** A name and an email containing `@`; the Feature checks them again. */
export class SignInView extends View<TSignInContract> implements TViewCallbacks<TSignInContract> {
  // Declarations
  get features() {
    return signInFeatures;
  }
  get uiEvents() {
    return signInUi;
  }
  get uiElements() {
    return signInElements;
  }
  override get markup() {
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

  // Callbacks of the local state
  onLocalErrorUpdated({ actual }: TLocalUpdate<string>): void {
    this.getUI("error").text(actual);
  }

  // Facts of the host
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
}
