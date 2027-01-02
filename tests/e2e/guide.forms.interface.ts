/**
 * Forms guide — the interface of its examples, as the guide shows it
 * (docs/guides/FORMS-GUIDE.md). Run by guide.forms.test.ts.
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

// ─── 1. Pattern B — a simple form: the state of the input in the View ──────

/** The newsletter: the View subscribes, and listens to the confirmation. */
const newsletterViewFeatures = {
  newsletter: {
    feature: NewsletterFeature,
    listens: ["subscribed"] as const,
    triggers: ["subscribe"] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;
type TNewsletterViewFeatures = typeof newsletterViewFeatures;

/** The field, the form, and where the error and the confirmation show. */
const newsletterViewUiEvents = {
  emailInput: ui<HTMLInputElement>()(["input"], { capture: ["value"] }), // fact.value (ADR-44)
  form: ui<HTMLFormElement>()(["submit"], { cancelDefault: ["submit"] }), // D20
  errorMsg: ui<HTMLSpanElement>()([]),
  successMsg: ui<HTMLDivElement>()([])
} satisfies TUIContract;
type TNewsletterViewUiEvents = typeof newsletterViewUiEvents;

/** The selector of each key. */
const newsletterViewUiElements = {
  emailInput: "[data-ui='emailInput']",
  form: "[data-ui='form']",
  errorMsg: "[data-ui='errorMsg']",
  successMsg: "[data-ui='successMsg']"
} satisfies TUIElements<TNewsletterViewUiEvents>;

/** The input, its error, and whether it was submitted: presentation only. */
type TNewsletterLocal = { email: string; error: string | null; isSubmitted: boolean };

/** The contract of the View. */
type TNewsletterViewContract = TViewContract<
  TNewsletterViewFeatures,
  TNewsletterViewUiEvents,
  {}, // paramètres de création : aucun
  TNewsletterLocal // état local (ADR-17)
>;

/** The newsletter form: validates locally, submits once valid. */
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
  get markup() {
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
    // Only the submission crosses the boundary, from the handler of a fact (D18).
    context.trigger("newsletter:subscribe", { email });
  }

  // N1: at the end of the treatment, once per key of the local state that changed.
  onLocalErrorUpdated({ actual }: TLocalUpdate<string | null>): void {
    this.getUI("errorMsg").text(actual ?? "");
    this.getUI("emailInput").attribute("data-state", actual === null ? "valid" : "invalid");
  }

  onLocalIsSubmittedUpdated({ actual }: TLocalUpdate<boolean>): void {
    this.getUI("successMsg").visible(actual);
  }

  // A handler of an Event projects and queries; it does not command (D18).
  onNewsletterSubscribedEvent(
    _payload: { email: string },
    context: TEventContext<TNewsletterViewContract>
  ): void {
    context.updateLocal((draft) => {
      draft.isSubmitted = true;
    });
  }
}

// ─── 2. Pattern C — a reusable form: a Behavior ────────────────────────────

/** A field of the form. */
type TField = keyof TContactFields;
/** The fields of the form, in their order. */
const FIELDS = ["name", "email", "message"] as const;

/** The values typed and their errors: the local state of the Behavior. */
type TContactFormLocal = {
  values: TContactFields;
  errors: Record<TField, string | null>;
};

/** The contact: the Behavior sends the message. */
const contactFormFeatures = {
  contact: {
    feature: ContactFeature,
    listens: [] as const,
    triggers: ["submitContact"] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;
type TContactFormFeatures = typeof contactFormFeatures;

/** The fields and the form, inside the part of the View that carries the Behavior. */
const contactFormUi = {
  contactForm: ui<HTMLFormElement>()(["submit"], { cancelDefault: ["submit"] }),
  nameField: ui<HTMLInputElement>()(["input"], { capture: ["value"] }),
  emailField: ui<HTMLInputElement>()(["input"], { capture: ["value"] }),
  messageField: ui<HTMLTextAreaElement>()(["input"], { capture: ["value"] }),
  nameError: ui<HTMLElement>()([]),
  emailError: ui<HTMLElement>()([]),
  messageError: ui<HTMLElement>()([])
} satisfies TUIContract;
type TContactFormUi = typeof contactFormUi;

/** The contract of the Behavior, with its parameters. */
type TContactFormContract = TBehaviorContract<
  TContactFormFeatures,
  TContactFormUi,
  { minMessage: number }, // paramètres : des valeurs seulement (A3.d)
  TContactFormLocal // sa partie de l'état local de la View
>;

/** Pure validation: a function of the module, not a state of the Behavior. */
function check(
  field: TField,
  value: string,
  minMessage: number
): string | null {
  if (field === "name") return value.length < 2 ? "Nom trop court" : null;
  if (field === "email") return value.includes("@") ? null : "Email invalide";
  return value.length < minMessage ? "Message trop court" : null;
}

/** The contact form as a Behavior: reusable by any View with the same elements. */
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
    } satisfies TUIElements<TContactFormUi>;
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
    // The Behavior commands itself, from the fact of the submission (D18).
    if (FIELDS.every((field) => errors[field] === null)) {
      context.trigger("contact:submitContact", { ...values });
    }
  }

  onLocalErrorsUpdated({ actual }: TLocalUpdate<Readonly<Record<TField, string | null>>>): void {
    for (const field of FIELDS) this.getUI(`${field}Error`).text(actual[field] ?? "");
  }
}

/** The contact: the page listens to the confirmation. */
const contactPageFeatures = {
  contact: {
    feature: ContactFeature,
    listens: ["contactSubmitted"] as const,
    triggers: [] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;
type TContactPageFeatures = typeof contactPageFeatures;
/** Where the confirmation shows. */
const contactPageUi = { successMsg: ui<HTMLElement>()([]) } satisfies TUIContract;
type TContactPageUi = typeof contactPageUi;
/** The contract of the page. */
type TContactPageContract = TViewContract<TContactPageFeatures, TContactPageUi>;

/** The contact page: carries the form Behavior, shows the confirmation. */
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
  get markup() {
    return `<form data-ui="contactForm"><input data-ui="contactName"><i data-ui="contactNameError"></i>` +
      `<input data-ui="contactEmail"><i data-ui="contactEmailError"></i>` +
      `<textarea data-ui="contactMessage"></textarea><i data-ui="contactMessageError"></i>` +
      `<button>Send</button></form><p data-ui="successMsg" style="display: none">Envoyé</p>`;
  }
  override get behaviors() {
    return [ContactFormBehavior.with({ minMessage: 10 })] as const;
  }
  // The Event of the confirmation updates the rendering, without a new Command (D18).
  onContactContactSubmittedEvent(_payload: { email: string }): void {
    this.getUI("successMsg").visible(true);
  }
}

// ─── 3. Pattern D — a wizard: local input, steps validated in the Entity ───

/** The checkout: the step submits the shipping data. */
const shippingStepViewFeatures = {
  checkout: {
    feature: CheckoutFeature,
    listens: [] as const,
    triggers: ["completeShipping"] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;
type TShippingStepViewFeatures = typeof shippingStepViewFeatures;

/** The fields and the form of the step. */
const shippingStepViewUiEvents = {
  addressField: ui<HTMLInputElement>()(["input"], { capture: ["value"] }),
  cityField: ui<HTMLInputElement>()(["input"], { capture: ["value"] }),
  zipField: ui<HTMLInputElement>()(["input"], { capture: ["value"] }),
  nextBtn: ui<HTMLButtonElement>()(["click"])
} satisfies TUIContract;
type TShippingStepViewUiEvents = typeof shippingStepViewUiEvents;

/** The contract of the step, with its local input. */
type TShippingStepViewContract = TViewContract<
  TShippingStepViewFeatures,
  TShippingStepViewUiEvents,
  {},
  { values: TShipping }
>;

/** The shipping step: local input, validated by the Entity on submission. */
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
  get markup() {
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
    // The validated step crosses the boundary: a Command, then the Entity.
    if (Object.values(values).every((value) => value.length > 0)) {
      context.trigger("checkout:completeShipping", { ...values });
    }
  }
}

/** The next steps, reduced here to their presence. */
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
  get markup() {
    return `<p>Paiement</p>`;
  }
}

/** The checkout: the Composer follows the current step. */
const checkoutComposerFeatures = {
  checkout: {
    feature: CheckoutFeature,
    listens: ["stepCompleted"] as const,
    triggers: [] as const,
    queries: ["currentStep"] as const
  }
} satisfies TFeatureContract;
type TCheckoutComposerFeatures = typeof checkoutComposerFeatures;
/** One View per step. */
const checkoutComposerViews = { shipping: ShippingStepView, payment: PaymentStepView };
type TCheckoutComposerViews = typeof checkoutComposerViews;
/** The contract of the Composer. */
type TCheckoutComposerContract = TComposerContract<
  TCheckoutComposerFeatures,
  TCheckoutComposerViews
>;

/** Shows the View of the current step. */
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

// ─── 4. §5 — validation against the domain, in the handler of the input ────

/** The registration: the View asks whether a name is taken. */
const registrationViewFeatures = {
  registration: {
    feature: RegistrationFeature,
    listens: [] as const,
    triggers: [] as const,
    queries: ["usernameAvailable"] as const
  }
} satisfies TFeatureContract;
/** The field of the name, and where its availability shows. */
const registrationViewUi = {
  usernameInput: ui<HTMLInputElement>()(["input"], { capture: ["value"] }),
  usernameError: ui<HTMLElement>()([])
} satisfies TUIContract;
/** The contract of the View. */
type TRegistrationViewContract = TViewContract<
  typeof registrationViewFeatures,
  typeof registrationViewUi,
  {},
  { username: string; error: string | null }
>;

/** The registration form: checks the name against the domain as it is typed. */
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
  get markup() {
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
    // A synchronous Query, in the handler of the fact: no timer, no debounce (G5, A5.a).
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
