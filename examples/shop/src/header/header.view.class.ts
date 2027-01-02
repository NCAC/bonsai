/**
 * The header: the brand, the cart and the account, always visible, and the
 * menu of the categories, folded behind its button below the first breakpoint
 * of the viewport (ADR-38).
 */
import {
  bind,
  bindLocal,
  type TAdapterContract,
  type TCreatedContext,
  type TEventContext,
  type TFact,
  type TFactContext,
  type TFeatureContract,
  type TUIContract,
  type TUIElements,
  type TViewCallbacks,
  type TViewContract,
  type TViewTemplates,
  ui,
  View,
  ViewportAdapter
} from "@bonsai/core";
import { AccountFeature } from "../account/account.feature.class";
import { CartFeature } from "../cart/cart.feature.class";
import { CATEGORIES } from "../catalog/catalog.constants";
import { LinksBehavior } from "../navigation/navigation.links-behavior.class";
import { href } from "../navigation/navigation.routes";
import { HeaderCategoryMenuTemplate } from "./header.category-menu.template";

// ─── 1. Features: what the header listens to and queries ───────────────────

/** The cart, for its number of items; the account, for the name of the user. */
const headerFeatures = {
  cart: {
    feature: CartFeature,
    listens: ["changed"] as const,
    triggers: [] as const,
    queries: ["summary"] as const
  },
  account: {
    feature: AccountFeature,
    listens: ["userChanged"] as const,
    triggers: [] as const,
    queries: ["user"] as const
  }
} satisfies TFeatureContract;
type THeaderFeatures = typeof headerFeatures;

// ─── 2. Adapters: the viewport ─────────────────────────────────────────────

/** The breakpoint of the viewport, which decides whether the menu folds. */
const headerAdapters = {
  viewport: {
    adapter: ViewportAdapter,
    listens: ["breakpointChanged"] as const,
    triggers: [] as const,
    queries: ["breakpoint"] as const
  }
} satisfies TAdapterContract;
type THeaderAdapters = typeof headerAdapters;

// ─── 3. UI: the elements the header writes or listens to ───────────────────

const headerUi = {
  /** The zone the menu of the categories is projected into. */
  menu: ui<HTMLElement>()([]),
  /** The button that unfolds the menu on a small screen. */
  menuToggle: ui<HTMLButtonElement>()(["click"]),
  /** The number of items in the cart, kept up to date. */
  cartCount: ui<HTMLElement>()([]),
  /** The link to the account: the name of the user, or « Mon compte ». */
  accountLabel: ui<HTMLElement>()([])
} satisfies TUIContract;
type THeaderUi = typeof headerUi;

// ─── 4. Elements: the ROCS class of each key ───────────────────────────────

/** The ROCS role of each element is also its handle for the JavaScript. */
const headerElements = {
  menu: ".ShopNavigation-categories",
  menuToggle: ".CategoryMenu-toggle",
  cartCount: ".ShopNavigation-cartCount",
  accountLabel: ".ShopNavigation-accountLink"
} satisfies TUIElements<THeaderUi>;

// ─── 5. Parameters and local state ─────────────────────────────────────────

/** The header receives nothing from its Composer. */
type THeaderParams = Record<never, never>;
/** Whether the menu is unfolded: a presentation state, not the domain's. */
type THeaderLocal = { menuOpen: boolean };

// ─── 6. Contract ───────────────────────────────────────────────────────────

type THeaderContract = TViewContract<
  THeaderFeatures,
  THeaderUi,
  THeaderParams,
  THeaderLocal,
  THeaderAdapters
>;

// ─── 7. Templates ──────────────────────────────────────────────────────────

/** The entries of the menu: the whole catalogue, then each category. */
const MENU = [
  { href: href.home, label: "Tout" },
  ...CATEGORIES.map((category) => ({ href: href.category(category.slug), label: category.label }))
];

/** The menu, projected again when the breakpoint changes or the button toggles it. */
const headerTemplates = {
  menu: bindLocal<THeaderContract>()({
    template: HeaderCategoryMenuTemplate,
    query: "viewport:breakpoint",
    params: null,
    local: ["menuOpen"],
    on: ["viewport:breakpointChanged"],
    select: (breakpoint, local) => {
      const compact = breakpoint === "sm";
      const listVisible = !compact || local.menuOpen;
      return {
        layout: compact ? "compact" : "wide",
        expanded: listVisible ? "true" : "false",
        toggleHidden: !compact,
        listHidden: !listVisible,
        items: MENU
      } as const;
    }
  })
} as const;
type THeaderTemplates = typeof headerTemplates;

// ─── 8. The View ───────────────────────────────────────────────────────────

/** The header of every page; its links go through the router. */
export class HeaderView extends View<THeaderContract>
  implements TViewCallbacks<THeaderContract, THeaderTemplates>
{
  get features() {
    return headerFeatures;
  }
  override get adapters() {
    return headerAdapters;
  }
  get uiEvents() {
    return headerUi;
  }
  get uiElements() {
    return headerElements;
  }
  override get markup() {
    return `<div class="ShopNavigation">` +
      `<a class="ShopNavigation-brand" href="${href.home}" data-link="${href.home}">Boutique` +
      ` Bonsai</a>` +
      `<div class="ShopNavigation-categories"></div>` +
      `<a class="ShopNavigation-cartLink" href="${href.cart}" data-link="${href.cart}">` +
      `Panier (<span class="ShopNavigation-cartCount"></span>)</a>` +
      `<a class="ShopNavigation-accountLink" href="${href.account}" data-link="${href.account}">` +
      `</a>` +
      `</div>`;
  }
  override get templates(): TViewTemplates<THeaderContract> {
    return headerTemplates;
  }
  override get localState(): THeaderLocal {
    return { menuOpen: false };
  }
  override get behaviors() {
    return [LinksBehavior] as const;
  }

  // Creation: the cart and the account are written once, then on each change (ADR-47)
  onCreated(context: TCreatedContext<THeaderContract>): void {
    this.#showCart(context);
    this.#showAccount(context);
  }

  // Events of the domain
  onCartChangedEvent(_payload: unknown, context: TEventContext<THeaderContract>): void {
    this.#showCart(context);
  }
  onAccountUserChangedEvent(_payload: unknown, context: TEventContext<THeaderContract>): void {
    this.#showAccount(context);
  }

  // Facts of the host
  onMenuToggleClick(_fact: TFact, context: TFactContext<THeaderContract>): void {
    context.updateLocal((draft) => {
      draft.menuOpen = !draft.menuOpen;
    });
  }

  // Private
  #showCart(context: TEventContext<THeaderContract>): void {
    this.getUI("cartCount").text(String(context.query("cart:summary", null).count));
  }
  #showAccount(context: TEventContext<THeaderContract>): void {
    this.getUI("accountLabel").text(context.query("account:user", null)?.name ?? "Mon compte");
  }
}
