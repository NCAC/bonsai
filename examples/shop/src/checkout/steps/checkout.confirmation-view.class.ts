/** The confirmation: the summary of the placed order, and a new order. */
import {
  type TCreatedContext,
  type TFact,
  type TFactContext,
  type TFeatureContract,
  type TUIContract,
  type TUIElements,
  type TViewCallbacks,
  type TViewContract,
  ui,
  View
} from "@bonsai/core";
import { euros } from "../../catalog/catalog.price";
import { CheckoutFeature } from "../checkout.feature.class";

// ─── 1. Features: what the confirmation queries and triggers ───────────────

/** The checkout, for the placed order, and to start a new one. */
const confirmationFeatures = {
  checkout: {
    feature: CheckoutFeature,
    listens: [] as const,
    triggers: ["restart"] as const,
    queries: ["order"] as const
  }
} satisfies TFeatureContract;
type TConfirmationFeatures = typeof confirmationFeatures;

// ─── 2. UI: the elements the confirmation writes or listens to ─────────────

const confirmationUi = {
  /** The summary of the order, announced as a status. */
  summary: ui<HTMLElement>()([]),
  /** The button that starts a new order. */
  restart: ui<HTMLButtonElement>()(["click"])
} satisfies TUIContract;
type TConfirmationUi = typeof confirmationUi;

// ─── 3. Elements: the ROCS class of each key ───────────────────────────────

const confirmationElements = {
  summary: ".OrderConfirmation-summary",
  restart: ".OrderConfirmation-restart"
} satisfies TUIElements<TConfirmationUi>;

// ─── 4. Contract ───────────────────────────────────────────────────────────

type TConfirmationContract = TViewContract<TConfirmationFeatures, TConfirmationUi>;

// ─── 5. The View ───────────────────────────────────────────────────────────

/** Shown once the order is placed; a new order goes back to the shipping step. */
export class ConfirmationView extends View<TConfirmationContract>
  implements TViewCallbacks<TConfirmationContract>
{
  // Declarations
  get features() {
    return confirmationFeatures;
  }
  get uiEvents() {
    return confirmationUi;
  }
  get uiElements() {
    return confirmationElements;
  }
  override get markup() {
    return `<div class="OrderConfirmation"><p class="OrderConfirmation-summary" role="status">` +
      `</p>` +
      `<button class="OrderConfirmation-restart" type="button">Nouvelle commande</button></div>`;
  }

  // Creation: the order no longer changes while the confirmation is shown, so it is written once
  onCreated(context: TCreatedContext<TConfirmationContract>): void {
    const order = context.query("checkout:order", null);
    if (order === null) return;
    this.getUI("summary").text(
      `Commande ${order.id} confirmée : ${order.items} article(s), ${euros(order.total)}, ` +
        `livraison à ${order.city}.`
    );
  }

  // Facts of the host
  onRestartClick(_fact: TFact, context: TFactContext<TConfirmationContract>): void {
    context.trigger("checkout:restart", null);
  }
}
