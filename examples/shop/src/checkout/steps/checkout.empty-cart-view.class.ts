/** The notice of an empty cart, instead of the steps: there is nothing to order. */
import { type TUIContract, type TViewCallbacks, type TViewContract, View } from "@bonsai/core";
import { LinksBehavior } from "../../navigation/navigation.links-behavior.class";
import { href } from "../../navigation/navigation.routes";

// ─── 1. Features and UI: none, the notice is static ────────────────────────

/** The notice consumes no Feature. */
type TEmptyFeatures = Record<never, never>;
/** The notice writes nothing and listens to nothing; its link is handled by `LinksBehavior`. */
const emptyUi = {} satisfies TUIContract;
type TEmptyUi = typeof emptyUi;

// ─── 2. Contract ───────────────────────────────────────────────────────────

type TEmptyContract = TViewContract<TEmptyFeatures, TEmptyUi>;

// ─── 3. The View ───────────────────────────────────────────────────────────

/** A message and a link back to the catalogue. */
export class EmptyCartView extends View<TEmptyContract> implements TViewCallbacks<TEmptyContract> {
  // Declarations
  get features() {
    return {};
  }
  get uiEvents() {
    return emptyUi;
  }
  get uiElements() {
    return {};
  }
  override get markup() {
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
