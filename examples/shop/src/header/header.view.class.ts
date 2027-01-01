/**
 * L'en-tête : la marque, le panier et le compte toujours visibles, et le menu
 * des catégories, replié derrière son bouton sous le premier point de rupture
 * du viewport (ADR-38).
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

const headerAdapters = {
  viewport: {
    adapter: ViewportAdapter,
    listens: ["breakpointChanged"] as const,
    triggers: [] as const,
    queries: ["breakpoint"] as const
  }
} satisfies TAdapterContract;

const headerUi = {
  menu: ui<HTMLElement>()([]),
  menuToggle: ui<HTMLButtonElement>()(["click"]),
  cartCount: ui<HTMLElement>()([]),
  accountLabel: ui<HTMLElement>()([])
} satisfies TUIContract;

// Les éléments sont désignés par leur classe ROCS : le rôle sert aussi de prise au JavaScript.
const headerElements = {
  menu: ".ShopNavigation-categories",
  menuToggle: ".CategoryMenu-toggle",
  cartCount: ".ShopNavigation-cartCount",
  accountLabel: ".ShopNavigation-accountLink"
} satisfies TUIElements<typeof headerUi>;

type THeaderLocal = { menuOpen: boolean };

type THeaderContract = TViewContract<
  typeof headerFeatures,
  typeof headerUi,
  Record<never, never>,
  THeaderLocal,
  typeof headerAdapters
>;

const MENU = [
  { href: href.home, label: "Tout" },
  ...CATEGORIES.map((category) => ({ href: href.category(category.slug), label: category.label }))
];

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

export class HeaderView extends View<THeaderContract>
  implements TViewCallbacks<THeaderContract, typeof headerTemplates>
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

  // Le panier et le compte : écrits à la création, puis à chaque changement (ADR-47).
  onCreated(context: TCreatedContext<THeaderContract>): void {
    this.#showCart(context);
    this.#showAccount(context);
  }
  onCartChangedEvent(_payload: unknown, context: TEventContext<THeaderContract>): void {
    this.#showCart(context);
  }
  onAccountUserChangedEvent(_payload: unknown, context: TEventContext<THeaderContract>): void {
    this.#showAccount(context);
  }

  onMenuToggleClick(_fact: TFact, context: TFactContext<THeaderContract>): void {
    context.updateLocal((draft) => {
      draft.menuOpen = !draft.menuOpen;
    });
  }

  #showCart(context: TEventContext<THeaderContract>): void {
    this.getUI("cartCount").text(String(context.query("cart:summary", null).count));
  }
  #showAccount(context: TEventContext<THeaderContract>): void {
    this.getUI("accountLabel").text(context.query("account:user", null)?.name ?? "Mon compte");
  }
}
