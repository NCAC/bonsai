/** L'étape de livraison : nom, adresse, ville, validés dans la View puis par la Feature. */
import {
  type TFact,
  type TFactContext,
  type TFeatureContract,
  type TLocalUpdate,
  type TViewCallbacks,
  type TViewContract,
  View
} from "@bonsai/core";
import { CheckoutFeature } from "../checkout.feature.class";
import { formElements, formUi, input } from "./checkout.step-form";

type TShippingField = "name" | "address" | "city";
type TShippingLocal = { values: Record<TShippingField, string>; errors: string };

const shippingFeatures = {
  checkout: {
    feature: CheckoutFeature,
    listens: [] as const,
    triggers: ["submitShipping"] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;
type TShippingContract = TViewContract<
  typeof shippingFeatures,
  typeof formUi,
  Record<never, never>,
  TShippingLocal
>;

const isShippingField = (field: string | null): field is TShippingField =>
  field === "name" || field === "address" || field === "city";

export class ShippingStepView extends View<TShippingContract>
  implements TViewCallbacks<TShippingContract>
{
  get features() {
    return shippingFeatures;
  }
  get uiEvents() {
    return formUi;
  }
  get uiElements() {
    return formElements("ShippingForm");
  }
  override get template() {
    return `<form class="ShippingForm" novalidate>` +
      input(
        "ShippingForm",
        "name",
        "Nom"
      ) +
      input(
        "ShippingForm",
        "address",
        "Adresse"
      ) +
      input(
        "ShippingForm",
        "city",
        "Ville"
      ) +
      `<p class="ShippingForm-errors" role="alert"></p>` +
      `<button class="ShippingForm-submit" type="submit">Continuer vers le paiement</button>` +
      `</form>`;
  }
  override get localState(): TShippingLocal {
    return { values: { name: "", address: "", city: "" }, errors: "" };
  }
  onFieldInput(fact: TFact<"field", "value">, context: TFactContext<TShippingContract>): void {
    const field = fact.data.field;
    if (!isShippingField(field)) return;
    const value = fact.value.trim();
    context.updateLocal((draft) => {
      draft.values[field] = value;
    });
  }
  onFormSubmit(_fact: TFact, context: TFactContext<TShippingContract>): void {
    const { values } = context.local;
    const missing = (["name", "address", "city"] as const).filter((field) => values[field] === "");
    context.updateLocal((draft) => {
      draft.errors = missing.length === 0 ? "" : "Nom, adresse et ville sont requis.";
    });
    if (missing.length === 0) context.trigger("checkout:submitShipping", { ...values });
  }
  onLocalErrorsUpdated({ actual }: TLocalUpdate<string>): void {
    this.getUI("errors").text(actual);
  }
}
