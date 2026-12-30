/** L'étape de paiement : titulaire et numéro de carte, avec le retour à la livraison. */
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
import { isCardNumber } from "../checkout.card-number";
import { CheckoutFeature } from "../checkout.feature.class";
import { formElements, formUi, input } from "./checkout.step-form";

type TPaymentField = "cardholder" | "card";
type TPaymentLocal = { values: Record<TPaymentField, string>; errors: string };

const paymentFeatures = {
  checkout: {
    feature: CheckoutFeature,
    listens: [] as const,
    triggers: ["submitPayment", "back"] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;
const paymentUi = { ...formUi, back: ui<HTMLButtonElement>()(["click"]) } satisfies TUIContract;
type TPaymentContract = TViewContract<
  typeof paymentFeatures,
  typeof paymentUi,
  Record<never, never>,
  TPaymentLocal
>;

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
    return { ...formElements("PaymentForm"), back: ".PaymentForm-back" };
  }
  override get template() {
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
  onLocalErrorsUpdated({ actual }: TLocalUpdate<string>): void {
    this.getUI("errors").text(actual);
  }
}
