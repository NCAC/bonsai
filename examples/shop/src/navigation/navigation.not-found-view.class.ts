/** La page d'une adresse inconnue. */
import {
  type TFeatureContract,
  type TUIContract,
  type TViewCallbacks,
  type TViewContract,
  View
} from "@bonsai/core";
import { LinksBehavior } from "./navigation.links-behavior.class";
import { href } from "./navigation.routes";

const emptyUi = {} satisfies TUIContract;
type TNotFoundContract = TViewContract<Record<never, never>, typeof emptyUi>;

export class NotFoundView extends View<TNotFoundContract>
  implements TViewCallbacks<TNotFoundContract>
{
  get features() {
    return {} satisfies TFeatureContract;
  }
  get uiEvents() {
    return emptyUi;
  }
  get uiElements() {
    return {};
  }
  override get template() {
    return `<section class="NotFoundPage"><h1 class="NotFoundPage-title">Page introuvable</h1>` +
      `<a class="NotFoundPage-homeLink" href="${href.home}" data-link="${href.home}">Retour au` +
      ` catalogue</a>` +
      `</section>`;
  }
  override get behaviors() {
    return [LinksBehavior] as const;
  }
}
