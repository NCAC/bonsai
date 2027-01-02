/** The page of an unknown address. */
import {
  type TFeatureContract,
  type TUIContract,
  type TViewCallbacks,
  type TViewContract,
  View
} from "@bonsai/core";
import { LinksBehavior } from "./navigation.links-behavior.class";
import { href } from "./navigation.routes";

// ─── 1. Features and UI: none, the page is static ──────────────────────────

/** The page consumes no Feature. */
type TNotFoundFeatures = Record<never, never>;
/** The page writes nothing and listens to nothing; its link is handled by `LinksBehavior`. */
const emptyUi = {} satisfies TUIContract;
type TNotFoundUi = typeof emptyUi;

// ─── 2. Contract ───────────────────────────────────────────────────────────

type TNotFoundContract = TViewContract<TNotFoundFeatures, TNotFoundUi>;

// ─── 3. The View ───────────────────────────────────────────────────────────

/** A title and a link back to the catalogue. */
export class NotFoundView extends View<TNotFoundContract>
  implements TViewCallbacks<TNotFoundContract>
{
  // Declarations
  get features() {
    return {} satisfies TFeatureContract;
  }
  get uiEvents() {
    return emptyUi;
  }
  get uiElements() {
    return {};
  }
  override get markup() {
    return `<section class="NotFoundPage"><h1 class="NotFoundPage-title">Page introuvable</h1>` +
      `<a class="NotFoundPage-homeLink" href="${href.home}" data-link="${href.home}">Retour au` +
      ` catalogue</a>` +
      `</section>`;
  }
  override get behaviors() {
    return [LinksBehavior] as const;
  }
}
