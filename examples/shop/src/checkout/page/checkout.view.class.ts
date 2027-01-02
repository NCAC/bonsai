/**
 * The checkout: a frame that shows the step, and in its slot the View of the
 * step, chosen by a Composer from the state of the checkout and of the cart.
 * What is typed lives in the local state of each step; only a validated step
 * crosses the boundary (forms guide, pattern D).
 */
import {
  type TCreatedContext,
  type TEventContext,
  type TFeatureContract,
  type TUIContract,
  type TUIElements,
  type TViewCallbacks,
  type TViewContract,
  ui,
  View
} from "@bonsai/core";
import { CheckoutFeature } from "../checkout.feature.class";
import type { TStep } from "../checkout.types";
import { CheckoutStepsComposer } from "./checkout.steps-composer.class";

// ─── 1. Features: what the frame listens to and queries ────────────────────

/** The checkout, for its step. */
const frameFeatures = {
  checkout: {
    feature: CheckoutFeature,
    listens: ["stepChanged"] as const,
    triggers: [] as const,
    queries: ["step"] as const
  }
} satisfies TFeatureContract;
type TFrameFeatures = typeof frameFeatures;

// ─── 2. UI: the element the frame writes ───────────────────────────────────

const frameUi = {
  /** The label of the step, kept up to date. */
  progress: ui<HTMLElement>()([])
} satisfies TUIContract;
type TFrameUi = typeof frameUi;

// ─── 3. Elements: the ROCS class of each key ───────────────────────────────

const frameElements = { progress: ".CheckoutPage-progress" } satisfies TUIElements<TFrameUi>;

// ─── 4. Contract ───────────────────────────────────────────────────────────

type TFrameContract = TViewContract<TFrameFeatures, TFrameUi>;

// ─── 5. Labels ─────────────────────────────────────────────────────────────

/** The label shown for each step. */
const STEP_LABELS: Record<TStep, string> = {
  shipping: "Étape 1 sur 3 : livraison",
  payment: "Étape 2 sur 3 : paiement",
  done: "Étape 3 sur 3 : confirmation"
};

// ─── 6. The View ───────────────────────────────────────────────────────────

/** The frame of the checkout; the steps are composed in its slot. */
export class CheckoutView extends View<TFrameContract> implements TViewCallbacks<TFrameContract> {
  // Declarations
  get features() {
    return frameFeatures;
  }
  get uiEvents() {
    return frameUi;
  }
  get uiElements() {
    return frameElements;
  }
  override get markup() {
    return `<section class="CheckoutPage"><h1 class="CheckoutPage-title">Commande</h1>` +
      `<p class="CheckoutPage-progress"></p><div class="CheckoutPage-step"></div></section>`;
  }
  override get composers() {
    return { step: { slot: ".CheckoutPage-step", composer: CheckoutStepsComposer } } as const;
  }

  // Creation: the step is written once, then on each change (ADR-47)
  onCreated(context: TCreatedContext<TFrameContract>): void {
    this.#showStep(context);
  }

  // Events of the domain
  onCheckoutStepChangedEvent(_payload: unknown, context: TEventContext<TFrameContract>): void {
    this.#showStep(context);
  }

  // Private
  #showStep(context: TEventContext<TFrameContract>): void {
    this.getUI("progress").text(STEP_LABELS[context.query("checkout:step", null)]);
  }
}
