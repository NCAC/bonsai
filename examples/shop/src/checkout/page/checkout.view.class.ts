/**
 * La commande : un cadre qui indique l'étape, et dans son slot la vue de
 * l'étape, choisie par un Composer sur l'état de la commande et du panier.
 * La saisie vit dans l'état local de chaque étape ; seule une étape validée
 * franchit la frontière (guide des formulaires, pattern D).
 */
import {
  type TCreatedContext,
  type TEventContext,
  type TFeatureContract,
  type TUIContract,
  type TViewCallbacks,
  type TViewContract,
  ui,
  View
} from "@bonsai/core";
import { CheckoutFeature } from "../checkout.feature.class";
import type { TStep } from "../checkout.types";
import { CheckoutStepsComposer } from "./checkout.steps-composer.class";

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

export class CheckoutView extends View<TFrameContract> implements TViewCallbacks<TFrameContract> {
  get features() {
    return frameFeatures;
  }
  get uiEvents() {
    return frameUi;
  }
  get uiElements() {
    return { progress: ".CheckoutPage-progress" };
  }
  override get markup() {
    return `<section class="CheckoutPage"><h1 class="CheckoutPage-title">Commande</h1>` +
      `<p class="CheckoutPage-progress"></p><div class="CheckoutPage-step"></div></section>`;
  }
  override get composers() {
    return { step: { slot: ".CheckoutPage-step", composer: CheckoutStepsComposer } } as const;
  }
  // L'étape : écrite à la création, puis à chaque changement (ADR-47).
  onCreated(context: TCreatedContext<TFrameContract>): void {
    this.#showStep(context);
  }
  onCheckoutStepChangedEvent(_payload: unknown, context: TEventContext<TFrameContract>): void {
    this.#showStep(context);
  }
  #showStep(context: TEventContext<TFrameContract>): void {
    this.getUI("progress").text(STEP_LABELS[context.query("checkout:step", null)]);
  }
}
