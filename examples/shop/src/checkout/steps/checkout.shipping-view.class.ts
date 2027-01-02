/** The shipping step: name, address, city, validated in the View, then by the Feature. */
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

// ─── 1. Features: what the step triggers ───────────────────────────────────

/** The checkout, to submit the validated shipping. */
const shippingFeatures = {
  checkout: {
    feature: CheckoutFeature,
    listens: [] as const,
    triggers: ["submitShipping"] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;
type TShippingFeatures = typeof shippingFeatures;

// ─── 2. UI and elements: those of every step form ──────────────────────────

/** The shared keys of a step form (`checkout.step-form.ts`). */
type TShippingUi = typeof formUi;
/** The ROCS classes of the `ShippingForm` block. */
const shippingElements = formElements("ShippingForm");

// ─── 3. Parameters and local state ─────────────────────────────────────────

/** The step receives nothing from its Composer. */
type TShippingParams = Record<never, never>;
/** The fields of the step. */
type TShippingField = "name" | "address" | "city";
/** What is being typed, and the errors shown: it stays in the View until it is valid. */
type TShippingLocal = { values: Record<TShippingField, string>; errors: string };

// ─── 4. Contract ───────────────────────────────────────────────────────────

type TShippingContract = TViewContract<
  TShippingFeatures,
  TShippingUi,
  TShippingParams,
  TShippingLocal
>;

// ─── 5. Fields ─────────────────────────────────────────────────────────────

/** Whether a `data-field` names a field of the step. */
const isShippingField = (field: string | null): field is TShippingField =>
  field === "name" || field === "address" || field === "city";

// ─── 6. The View ───────────────────────────────────────────────────────────

/** Every field is required; the Feature checks them again before moving on. */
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
    return shippingElements;
  }
  override get markup() {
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
  // Callbacks of the local state
  onLocalErrorsUpdated({ actual }: TLocalUpdate<string>): void {
    this.getUI("errors").text(actual);
  }

  // Facts of the host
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
}
