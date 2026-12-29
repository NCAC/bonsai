/**
 * Guide des formulaires — l'interface de ses exemples, telle que le guide la
 * montre (docs/guides/FORMS-GUIDE.md). Exécutée par guide.forms.test.ts.
 */

import {
  Behavior,
  Composer,
  type TBehaviorCallbacks,
  type TBehaviorContract,
  type TComposeContext,
  type TComposerContract,
  type TComposition,
  type TEventContext,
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
import {
  CheckoutFeature,
  ContactFeature,
  NewsletterFeature,
  RegistrationFeature,
  type TContactFields,
  type TShipping
} from "./guide.forms.domain";

// ─── Pattern B — formulaire simple : l'état de saisie dans la View ──────────

const newsletterViewFeatures = {
  newsletter: {
    feature: NewsletterFeature,
    listens: ["subscribed"] as const,
    triggers: ["subscribe"] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;

const newsletterViewUiEvents = {
  emailInput: ui<HTMLInputElement>()(["input"], { capture: ["value"] }), // fact.value (ADR-44)
  form: ui<HTMLFormElement>()(["submit"], { cancelDefault: ["submit"] }), // D20
  errorMsg: ui<HTMLSpanElement>()([]),
  successMsg: ui<HTMLDivElement>()([])
} satisfies TUIContract;

const newsletterViewUiElements = {
  emailInput: "[data-ui='emailInput']",
  form: "[data-ui='form']",
  errorMsg: "[data-ui='errorMsg']",
  successMsg: "[data-ui='successMsg']"
} satisfies TUIElements<typeof newsletterViewUiEvents>;

type TNewsletterLocal = { email: string; error: string | null; isSubmitted: boolean };

type TNewsletterViewContract = TViewContract<
  typeof newsletterViewFeatures,
  typeof newsletterViewUiEvents,
  {}, // paramètres de création : aucun
  TNewsletterLocal // état local (ADR-17)
>;

export class NewsletterView extends View<TNewsletterViewContract>
  implements TViewCallbacks<TNewsletterViewContract>
{
  get features() {
    return newsletterViewFeatures;
  }
  get uiEvents() {
    return newsletterViewUiEvents;
  }
  get uiElements() {
    return newsletterViewUiElements;
  }
  get template() {
    return `<form data-ui="form"><input data-ui="emailInput"><span data-ui="errorMsg"></span>` +
      `<button>Subscribe</button></form><div data-ui="successMsg" style="display: none">Merci !</div>`;
  }
  override get localState(): TNewsletterLocal {
    return { email: "", error: null, isSubmitted: false };
  }

  onEmailInputInput(
    fact: TFact<never, "value">,
    context: TFactContext<TNewsletterViewContract>
  ): void {
    const email = fact.value; // capturée avec le fait, jamais relue dans le DOM (C.5, I39)
    context.updateLocal((draft) => {
      draft.email = email;
      draft.error = email.length > 0 && !email.includes("@") ? "Email invalide" : null;
    });
  }

  onFormSubmit(_fact: TFact, context: TFactContext<TNewsletterViewContract>): void {
    const { email } = context.local;
    if (!email.includes("@")) {
      context.updateLocal((draft) => {
        draft.error = "Email invalide";
      });
      return;
    }
    // Seule la soumission franchit la frontière, depuis le handler d'un fait (D18).
    context.trigger("newsletter:subscribe", { email });
  }

  // N1 : en fin de traitement, une fois par clé de l'état local qui a changé.
  onLocalErrorUpdated({ actual }: TLocalUpdate<string | null>): void {
    this.getUI("errorMsg").text(actual ?? "");
    this.getUI("emailInput").attribute("data-state", actual === null ? "valid" : "invalid");
  }

  onLocalIsSubmittedUpdated({ actual }: TLocalUpdate<boolean>): void {
    this.getUI("successMsg").visible(actual);
  }

  // Un handler d'Event projette et interroge ; il ne commande pas (D18).
  onNewsletterSubscribedEvent(
    _payload: { email: string },
    context: TEventContext<TNewsletterViewContract>
  ): void {
    context.updateLocal((draft) => {
      draft.isSubmitted = true;
    });
  }
}

// ─── Pattern C — formulaire réutilisable : un Behavior ──────────────────────

type TField = keyof TContactFields;
const FIELDS = ["name", "email", "message"] as const;

type TContactFormLocal = {
  values: TContactFields;
  errors: Record<TField, string | null>;
};

const contactFormFeatures = {
  contact: {
    feature: ContactFeature,
    listens: [] as const,
    triggers: ["submitContact"] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;

const contactFormUi = {
  contactForm: ui<HTMLFormElement>()(["submit"], { cancelDefault: ["submit"] }),
  nameField: ui<HTMLInputElement>()(["input"], { capture: ["value"] }),
  emailField: ui<HTMLInputElement>()(["input"], { capture: ["value"] }),
  messageField: ui<HTMLTextAreaElement>()(["input"], { capture: ["value"] }),
  nameError: ui<HTMLElement>()([]),
  emailError: ui<HTMLElement>()([]),
  messageError: ui<HTMLElement>()([])
} satisfies TUIContract;

type TContactFormContract = TBehaviorContract<
  typeof contactFormFeatures,
  typeof contactFormUi,
  { minMessage: number }, // paramètres : des valeurs seulement (A3.d)
  TContactFormLocal // sa partie de l'état local de la View
>;

/** Validation pure : une fonction du module, pas un état du Behavior. */
function check(
  field: TField,
  value: string,
  minMessage: number
): string | null {
  if (field === "name") return value.length < 2 ? "Nom trop court" : null;
  if (field === "email") return value.includes("@") ? null : "Email invalide";
  return value.length < minMessage ? "Message trop court" : null;
}

export class ContactFormBehavior extends Behavior<TContactFormContract>
  implements TBehaviorCallbacks<TContactFormContract>
{
  get features() {
    return contactFormFeatures;
  }
  get uiEvents() {
    return contactFormUi;
  }
  get uiElements() {
    return {
      contactForm: "[data-ui='contactForm']",
      nameField: "[data-ui='contactName']",
      emailField: "[data-ui='contactEmail']",
      messageField: "[data-ui='contactMessage']",
      nameError: "[data-ui='contactNameError']",
      emailError: "[data-ui='contactEmailError']",
      messageError: "[data-ui='contactMessageError']"
    } satisfies TUIElements<typeof contactFormUi>;
  }
  override get localState(): TContactFormLocal {
    return {
      values: { name: "", email: "", message: "" },
      errors: { name: null, email: null, message: null }
    };
  }

  #input(
    field: TField,
    value: string,
    context: TFactContext<TContactFormContract>
  ): void {
    context.updateLocal((draft) => {
      draft.values[field] = value;
      draft.errors[field] = check(
        field,
        value,
        this.params.minMessage
      );
    });
  }
  onNameFieldInput(fact: TFact<never, "value">, context: TFactContext<TContactFormContract>): void {
    this.#input(
      "name",
      fact.value,
      context
    );
  }
  onEmailFieldInput(
    fact: TFact<never, "value">,
    context: TFactContext<TContactFormContract>
  ): void {
    this.#input(
      "email",
      fact.value,
      context
    );
  }
  onMessageFieldInput(
    fact: TFact<never, "value">,
    context: TFactContext<TContactFormContract>
  ): void {
    this.#input(
      "message",
      fact.value,
      context
    );
  }

  onContactFormSubmit(_fact: TFact, context: TFactContext<TContactFormContract>): void {
    const { values } = context.local;
    const errors = Object.fromEntries(
      FIELDS.map((field) => [
        field,
        check(
          field,
          values[field],
          this.params.minMessage
        )
      ])
    ) as Record<TField, string | null>;
    context.updateLocal((draft) => {
      draft.errors = errors;
    });
    // Le Behavior commande lui-même, depuis le fait de soumission (D18).
    if (FIELDS.every((field) => errors[field] === null)) {
      context.trigger("contact:submitContact", { ...values });
    }
  }

  onLocalErrorsUpdated({ actual }: TLocalUpdate<Readonly<Record<TField, string | null>>>): void {
    for (const field of FIELDS) this.getUI(`${field}Error`).text(actual[field] ?? "");
  }
}

const contactPageFeatures = {
  contact: {
    feature: ContactFeature,
    listens: ["contactSubmitted"] as const,
    triggers: [] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;
const contactPageUi = { successMsg: ui<HTMLElement>()([]) } satisfies TUIContract;
type TContactPageContract = TViewContract<typeof contactPageFeatures, typeof contactPageUi>;

export class ContactPageView extends View<TContactPageContract>
  implements TViewCallbacks<TContactPageContract>
{
  get features() {
    return contactPageFeatures;
  }
  get uiEvents() {
    return contactPageUi;
  }
  get uiElements() {
    return { successMsg: "[data-ui='successMsg']" };
  }
  get template() {
    return `<form data-ui="contactForm"><input data-ui="contactName"><i data-ui="contactNameError"></i>` +
      `<input data-ui="contactEmail"><i data-ui="contactEmailError"></i>` +
      `<textarea data-ui="contactMessage"></textarea><i data-ui="contactMessageError"></i>` +
      `<button>Send</button></form><p data-ui="successMsg" style="display: none">Envoyé</p>`;
  }
  override get behaviors() {
    return [ContactFormBehavior.with({ minMessage: 10 })] as const;
  }
  // L'Event de confirmation actualise le rendu, sans nouvelle Command (D18).
  onContactContactSubmittedEvent(_payload: { email: string }): void {
    this.getUI("successMsg").visible(true);
  }
}

// ─── Pattern D — wizard : saisie locale, étapes validées dans l'Entity ──────

const shippingStepViewFeatures = {
  checkout: {
    feature: CheckoutFeature,
    listens: [] as const,
    triggers: ["completeShipping"] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;

const shippingStepViewUiEvents = {
  addressField: ui<HTMLInputElement>()(["input"], { capture: ["value"] }),
  cityField: ui<HTMLInputElement>()(["input"], { capture: ["value"] }),
  zipField: ui<HTMLInputElement>()(["input"], { capture: ["value"] }),
  nextBtn: ui<HTMLButtonElement>()(["click"])
} satisfies TUIContract;

type TShippingStepViewContract = TViewContract<
  typeof shippingStepViewFeatures,
  typeof shippingStepViewUiEvents,
  {},
  { values: TShipping }
>;

export class ShippingStepView extends View<TShippingStepViewContract>
  implements TViewCallbacks<TShippingStepViewContract>
{
  get features() {
    return shippingStepViewFeatures;
  }
  get uiEvents() {
    return shippingStepViewUiEvents;
  }
  get uiElements() {
    return {
      addressField: "[name=address]",
      cityField: "[name=city]",
      zipField: "[name=zip]",
      nextBtn: "button"
    };
  }
  get template() {
    return `<input name="address"><input name="city"><input name="zip"><button>Next</button>`;
  }
  override get localState() {
    return { values: { address: "", city: "", zip: "" } };
  }
  onAddressFieldInput(
    fact: TFact<never, "value">,
    context: TFactContext<TShippingStepViewContract>
  ): void {
    context.updateLocal((draft) => {
      draft.values.address = fact.value;
    });
  }
  onCityFieldInput(
    fact: TFact<never, "value">,
    context: TFactContext<TShippingStepViewContract>
  ): void {
    context.updateLocal((draft) => {
      draft.values.city = fact.value;
    });
  }
  onZipFieldInput(
    fact: TFact<never, "value">,
    context: TFactContext<TShippingStepViewContract>
  ): void {
    context.updateLocal((draft) => {
      draft.values.zip = fact.value;
    });
  }
  onNextBtnClick(_fact: TFact, context: TFactContext<TShippingStepViewContract>): void {
    const { values } = context.local;
    // L'étape validée franchit la frontière : Command, puis Entity.
    if (Object.values(values).every((value) => value.length > 0)) {
      context.trigger("checkout:completeShipping", { ...values });
    }
  }
}

/** Les étapes suivantes, réduites ici à leur présence. */
export class PaymentStepView extends View<TViewContract<{}, {}>> {
  get features() {
    return {};
  }
  get uiEvents() {
    return {};
  }
  get uiElements() {
    return {};
  }
  get template() {
    return `<p>Paiement</p>`;
  }
}

const checkoutComposerFeatures = {
  checkout: {
    feature: CheckoutFeature,
    listens: ["stepCompleted"] as const,
    triggers: [] as const,
    queries: ["currentStep"] as const
  }
} satisfies TFeatureContract;
const checkoutComposerViews = { shipping: ShippingStepView, payment: PaymentStepView };
type TCheckoutComposerContract = TComposerContract<
  typeof checkoutComposerFeatures,
  typeof checkoutComposerViews
>;

export class CheckoutComposer extends Composer<TCheckoutComposerContract> {
  get features() {
    return checkoutComposerFeatures;
  }
  get views() {
    return checkoutComposerViews;
  }
  resolve(
    context: TComposeContext<TCheckoutComposerContract>
  ): TComposition<TCheckoutComposerContract> {
    const view = context.query("checkout:currentStep", null) === 0 ? "shipping" : "payment";
    return [{ view, key: view }];
  }
}

// ─── §5 — validation contre le domaine, dans le handler de saisie ──────────

const registrationViewFeatures = {
  registration: {
    feature: RegistrationFeature,
    listens: [] as const,
    triggers: [] as const,
    queries: ["usernameAvailable"] as const
  }
} satisfies TFeatureContract;
const registrationViewUi = {
  usernameInput: ui<HTMLInputElement>()(["input"], { capture: ["value"] }),
  usernameError: ui<HTMLElement>()([])
} satisfies TUIContract;
type TRegistrationViewContract = TViewContract<
  typeof registrationViewFeatures,
  typeof registrationViewUi,
  {},
  { username: string; error: string | null }
>;

export class RegistrationView extends View<TRegistrationViewContract>
  implements TViewCallbacks<TRegistrationViewContract>
{
  get features() {
    return registrationViewFeatures;
  }
  get uiEvents() {
    return registrationViewUi;
  }
  get uiElements() {
    return { usernameInput: "input", usernameError: "em" };
  }
  get template() {
    return `<input><em></em>`;
  }
  override get localState() {
    return { username: "", error: null as string | null };
  }
  onUsernameInputInput(
    fact: TFact<never, "value">,
    context: TFactContext<TRegistrationViewContract>
  ): void {
    const username = fact.value;
    // Query synchrone, dans le handler du fait : aucune minuterie, aucun debounce (G5, A5.a).
    const available = username.length >= 3 &&
      context.query("registration:usernameAvailable", { username });
    context.updateLocal((draft) => {
      draft.username = username;
      draft.error = username.length < 3
        ? "Min. 3 caractères"
        : available
        ? null
        : "Ce nom est déjà pris";
    });
  }
  onLocalErrorUpdated({ actual }: TLocalUpdate<string | null>): void {
    this.getUI("usernameError").text(actual ?? "");
  }
}
