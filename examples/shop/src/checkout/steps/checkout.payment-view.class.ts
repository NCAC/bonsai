/** The payment step: cardholder and card number, with the way back to the shipping. */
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
import { isCardNumber } from "../checkout.card-number";
import { CheckoutFeature } from "../checkout.feature.class";
import { formElements, formUi, input } from "./checkout.step-form";

// ─── 1. Features: what the step triggers ───────────────────────────────────

/** The checkout, to submit the validated payment or to go back. */
const paymentFeatures = {
  checkout: {
    feature: CheckoutFeature,
    listens: [] as const,
    triggers: ["submitPayment", "back"] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;
type TPaymentFeatures = typeof paymentFeatures;

// ─── 2. UI: those of every step form, and the way back ─────────────────────

const paymentUi = {
  ...formUi,
  /** The button that goes back to the shipping step. */
  back: ui<HTMLButtonElement>()(["click"])
} satisfies TUIContract;
type TPaymentUi = typeof paymentUi;

// ─── 3. Elements: the ROCS classes of the `PaymentForm` block ──────────────

const paymentElements = {
  ...formElements("PaymentForm"),
  back: ".PaymentForm-back"
} satisfies TUIElements<TPaymentUi>;

// ─── 4. Parameters and local state ─────────────────────────────────────────

/** The step receives nothing from its Composer. */
type TPaymentParams = Record<never, never>;
/** The fields of the step. */
type TPaymentField = "cardholder" | "card";
/** What is being typed, and the errors shown: it stays in the View until it is valid. */
type TPaymentLocal = { values: Record<TPaymentField, string>; errors: string };

// ─── 5. Contract ───────────────────────────────────────────────────────────

type TPaymentContract = TViewContract<TPaymentFeatures, TPaymentUi, TPaymentParams, TPaymentLocal>;

// ─── 6. The View ───────────────────────────────────────────────────────────

/** The card number follows the rule of the domain; the Feature checks it again. */
export class PaymentStepView extends View<TPaymentContract>
  implements TViewCallbacks<TPaymentContract>
{
  get features() {
    return paymentFeatures;
  }
  get uiEvents() {
    return paymentUi;
  }
  get uiElements() {
    return paymentElements;
  }
  override get markup() {
    return `<form class="PaymentForm" novalidate>` +
      input(
        "PaymentForm",
        "cardholder",
        "Titulaire de la carte"
      ) +
      input(
        "PaymentForm",
        "card",
        "Numéro de carte"
      ) +
      `<p class="PaymentForm-errors" role="alert"></p>` +
      `<button class="PaymentForm-back" type="button">Retour</button>` +
      `<button class="PaymentForm-submit" type="submit">Payer</button></form>`;
  }
  override get localState(): TPaymentLocal {
    return { values: { cardholder: "", card: "" }, errors: "" };
  }
  // Callbacks of the local state
  onLocalErrorsUpdated({ actual }: TLocalUpdate<string>): void {
    this.getUI("errors").text(actual);
  }

  // Facts of the host
  onFieldInput(fact: TFact<"field", "value">, context: TFactContext<TPaymentContract>): void {
    const field = fact.data.field;
    if (field !== "cardholder" && field !== "card") return;
    const value = fact.value.trim();
    context.updateLocal((draft) => {
      draft.values[field] = value;
    });
  }
  onFormSubmit(_fact: TFact, context: TFactContext<TPaymentContract>): void {
    const { values } = context.local;
    const errors = values.cardholder === ""
      ? "Le titulaire est requis."
      : isCardNumber(values.card)
      ? ""
      : "Le numéro de carte doit compter 16 chiffres.";
    context.updateLocal((draft) => {
      draft.errors = errors;
    });
    if (errors === "") context.trigger("checkout:submitPayment", { ...values });
  }
  onBackClick(_fact: TFact, context: TFactContext<TPaymentContract>): void {
    context.trigger("checkout:back", null);
  }
}
