/** L'avis d'un panier vide, à la place des étapes : rien à commander. */
import { type TUIContract, type TViewCallbacks, type TViewContract, View } from "@bonsai/core";
import { LinksBehavior } from "../../navigation/navigation.links-behavior.class";
import { href } from "../../navigation/navigation.routes";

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
    return `<div class="EmptyCartNotice">` +
      `<p class="EmptyCartNotice-message">Votre panier est vide.</p>` +
      `<a class="EmptyCartNotice-catalogLink" href="${href.home}" data-link="${href.home}">` +
      `Voir le catalogue</a>` +
      `</div>`;
  }
  override get behaviors() {
    return [LinksBehavior] as const;
  }
}
