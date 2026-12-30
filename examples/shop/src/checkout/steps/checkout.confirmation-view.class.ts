/** La confirmation : le résumé de la commande passée, et une nouvelle commande. */
import {
  bind,
  type TFact,
  type TFactContext,
  type TFeatureContract,
  type TUIContract,
  type TViewCallbacks,
  type TViewContract,
  type TViewTemplates,
  ui,
  View
} from "@bonsai/core";
import { euros } from "../../catalog/catalog.price";
import { textTemplate } from "../../shop.text-template";
import { CheckoutFeature } from "../checkout.feature.class";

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
    return `<div class="OrderConfirmation"><p class="OrderConfirmation-summary" role="status">` +
      `</p>` +
      `<button class="OrderConfirmation-restart" type="button">Nouvelle commande</button></div>`;
  }
  override get templates(): TViewTemplates<TConfirmationContract> {
    return confirmationTemplates;
  }
  onRestartClick(_fact: TFact, context: TFactContext<TConfirmationContract>): void {
    context.trigger("checkout:restart", null);
  }
}
