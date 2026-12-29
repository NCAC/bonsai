/**
 * La commande : un cadre qui indique l'étape, et dans son slot la vue de
 * l'étape, choisie par un Composer sur l'état de la commande et du panier.
 * La saisie vit dans l'état local de chaque étape ; seule une étape validée
 * franchit la frontière (guide des formulaires, pattern D).
 */
import {
  bind,
  Composer,
  type TComposeContext,
  type TComposerContract,
  type TComposition,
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
import { CartFeature } from "../domain/cart.feature";
import type { TStep } from "../domain/channels";
import { CheckoutFeature, isCardNumber } from "../domain/checkout.feature";
import { euros } from "../domain/products";
import { LinksBehavior } from "./links.behavior";
import { href } from "./routes";
import { textTemplate } from "./text.template";

/** Un formulaire : une clé pour tous ses champs (`data-field`), sa soumission, ses erreurs. */
const formUi = {
  field: ui<HTMLInputElement>()(["input"], { data: ["field"], capture: ["value"] }),
  form: ui<HTMLFormElement>()(["submit"], { cancelDefault: ["submit"] }),
  errors: ui<HTMLElement>()([])
} satisfies TUIContract;
/** Les éléments d'un formulaire, désignés par les classes ROCS de son Bloc. */
const formElements = (block: string) => ({
  field: `.${block}-input`,
  form: `.${block}`,
  errors: `.${block}-errors`
});

/** Un champ : son libellé (`Bloc-field`) et sa saisie (`Bloc-input`) ; `data-field` est une prise JavaScript. */
const input = (
  block: string,
  field: string,
  label: string
): string =>
  `<label class="${block}-field">${label} ` +
  `<input class="${block}-input" type="text" name="${field}" data-field="${field}"></label>`;

// ─── Livraison ──────────────────────────────────────────────────────────────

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
      `<button class="ShippingForm-submit" type="submit">Continuer vers le paiement</button></form>`;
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

// ─── Paiement ───────────────────────────────────────────────────────────────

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

// ─── Confirmation, panier vide ──────────────────────────────────────────────

const confirmationFeatures = {
  checkout: {
    feature: CheckoutFeature,
    listens: ["stepChanged"] as const,
    triggers: ["restart"] as const,
    queries: ["order"] as const
  }
} satisfies TFeatureContract;
const confirmationUi = {
  summary: ui<HTMLElement>()([]),
  restart: ui<HTMLButtonElement>()(["click"])
} satisfies TUIContract;
type TConfirmationContract = TViewContract<typeof confirmationFeatures, typeof confirmationUi>;

const confirmationTemplates = {
  summary: bind<TConfirmationContract>()({
    template: textTemplate<{ id: string; items: number; total: number; city: string } | null>((
      order
    ) =>
      order === null
        ? ""
        : `Commande ${order.id} confirmée : ${order.items} article(s), ${
          euros(order.total)
        }, livraison à ${order.city}.`
    ),
    query: "checkout:order",
    params: null,
    on: ["checkout:stepChanged"]
  })
} as const;

export class ConfirmationView extends View<TConfirmationContract>
  implements TViewCallbacks<TConfirmationContract, typeof confirmationTemplates>
{
  get features() {
    return confirmationFeatures;
  }
  get uiEvents() {
    return confirmationUi;
  }
  get uiElements() {
    return { summary: ".OrderConfirmation-summary", restart: ".OrderConfirmation-restart" };
  }
  override get template() {
    return `<div class="OrderConfirmation"><p class="OrderConfirmation-summary" role="status"></p>` +
      `<button class="OrderConfirmation-restart" type="button">Nouvelle commande</button></div>`;
  }
  override get templates(): TViewTemplates<TConfirmationContract> {
    return confirmationTemplates;
  }
  onRestartClick(_fact: TFact, context: TFactContext<TConfirmationContract>): void {
    context.trigger("checkout:restart", null);
  }
}

const emptyUi = {} satisfies TUIContract;
type TEmptyContract = TViewContract<Record<never, never>, typeof emptyUi>;

export class EmptyCartView extends View<TEmptyContract> implements TViewCallbacks<TEmptyContract> {
  get features() {
    return {};
  }
  get uiEvents() {
    return emptyUi;
  }
  get uiElements() {
    return {};
  }
  override get template() {
    return `<div class="EmptyCartNotice"><p class="EmptyCartNotice-message">Votre panier est vide.</p>` +
      `<a class="EmptyCartNotice-catalogLink" href="${href.home}" data-link="${href.home}">Voir le catalogue</a></div>`;
  }
  override get behaviors() {
    return [LinksBehavior] as const;
  }
}

// ─── Composer des étapes et cadre ───────────────────────────────────────────

const stepsFeatures = {
  checkout: {
    feature: CheckoutFeature,
    listens: ["stepChanged"] as const,
    queries: ["step"] as const
  },
  cart: { feature: CartFeature, listens: ["changed"] as const, queries: ["summary"] as const }
};
const stepsViews = {
  shipping: ShippingStepView,
  payment: PaymentStepView,
  confirmation: ConfirmationView,
  empty: EmptyCartView
};
type TStepsContract = TComposerContract<typeof stepsFeatures, typeof stepsViews>;

export class CheckoutStepsComposer extends Composer<TStepsContract> {
  get features() {
    return stepsFeatures;
  }
  get views() {
    return stepsViews;
  }
  resolve(context: TComposeContext<TStepsContract>): TComposition<TStepsContract> {
    const step = context.query("checkout:step", null);
    if (step === "done") return [{ view: "confirmation", key: "confirmation" }];
    if (context.query("cart:summary", null).count === 0) return [{ view: "empty", key: "empty" }];
    return [{ view: step, key: step }];
  }
}

const frameFeatures = {
  checkout: {
    feature: CheckoutFeature,
    listens: ["stepChanged"] as const,
    triggers: [] as const,
    queries: ["step"] as const
  }
} satisfies TFeatureContract;
const frameUi = { progress: ui<HTMLElement>()([]) } satisfies TUIContract;
type TFrameContract = TViewContract<typeof frameFeatures, typeof frameUi>;

const STEP_LABELS: Record<TStep, string> = {
  shipping: "Étape 1 sur 3 : livraison",
  payment: "Étape 2 sur 3 : paiement",
  done: "Étape 3 sur 3 : confirmation"
};
const frameTemplates = {
  progress: bind<TFrameContract>()({
    template: textTemplate<TStep>((step) => STEP_LABELS[step]),
    query: "checkout:step",
    params: null,
    on: ["checkout:stepChanged"]
  })
} as const;

export class CheckoutView extends View<TFrameContract>
  implements TViewCallbacks<TFrameContract, typeof frameTemplates>
{
  get features() {
    return frameFeatures;
  }
  get uiEvents() {
    return frameUi;
  }
  get uiElements() {
    return { progress: ".CheckoutPage-progress" };
  }
  override get template() {
    return `<section class="CheckoutPage"><h1 class="CheckoutPage-title">Commande</h1>` +
      `<p class="CheckoutPage-progress"></p><div class="CheckoutPage-step"></div></section>`;
  }
  override get templates(): TViewTemplates<TFrameContract> {
    return frameTemplates;
  }
  override get composers() {
    return { step: { slot: ".CheckoutPage-step", composer: CheckoutStepsComposer } } as const;
  }
}
