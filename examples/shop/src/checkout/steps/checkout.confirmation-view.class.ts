/** La confirmation : le résumé de la commande passée, et une nouvelle commande. */
import {
  type TCreatedContext,
  type TFact,
  type TFactContext,
  type TFeatureContract,
  type TUIContract,
  type TViewCallbacks,
  type TViewContract,
  ui,
  View
} from "@bonsai/core";
import { euros } from "../../catalog/catalog.price";
import { CheckoutFeature } from "../checkout.feature.class";

const confirmationFeatures = {
  checkout: {
    feature: CheckoutFeature,
    listens: [] as const,
    triggers: ["restart"] as const,
    queries: ["order"] as const
  }
} satisfies TFeatureContract;
const confirmationUi = {
  summary: ui<HTMLElement>()([]),
  restart: ui<HTMLButtonElement>()(["click"])
} satisfies TUIContract;
type TConfirmationContract = TViewContract<typeof confirmationFeatures, typeof confirmationUi>;

export class ConfirmationView extends View<TConfirmationContract>
  implements TViewCallbacks<TConfirmationContract>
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
  override get markup() {
    return `<div class="OrderConfirmation"><p class="OrderConfirmation-summary" role="status">` +
      `</p>` +
      `<button class="OrderConfirmation-restart" type="button">Nouvelle commande</button></div>`;
  }
  // La commande ne change plus tant que la confirmation est affichée : écrite une fois (ADR-47).
  onCreated(context: TCreatedContext<TConfirmationContract>): void {
    const order = context.query("checkout:order", null);
    if (order === null) return;
    this.getUI("summary").text(
      `Commande ${order.id} confirmée : ${order.items} article(s), ${euros(order.total)}, ` +
        `livraison à ${order.city}.`
    );
  }
  onRestartClick(_fact: TFact, context: TFactContext<TConfirmationContract>): void {
    context.trigger("checkout:restart", null);
  }
}
