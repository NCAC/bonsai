/**
 * La composition de la page : l'en-tête, et la page courante choisie par un
 * Composer sur la route (et sur le compte, pour la connexion).
 */
import {
  Composer,
  Foundation,
  RouterFeature,
  type TComposeContext,
  type TComposerContract,
  type TComposition,
  type TFeatureContract,
  type TUIContract,
  type TViewCallbacks,
  type TViewContract,
  View
} from "@bonsai/core";
import { AccountFeature } from "../domain/account.feature";
import { ProfileView, SignInView } from "./account.view";
import { CartView } from "./cart.view";
import { CatalogView, ProductView } from "./catalog.view";
import { CheckoutView } from "./checkout.view";
import { HeaderView } from "./header.view";
import { LinksBehavior } from "./links.behavior";
import { href, pageOf } from "./routes";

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
      `<a class="NotFoundPage-homeLink" href="${href.home}" data-link="${href.home}">Retour au catalogue</a>` +
      `</section>`;
  }
  override get behaviors() {
    return [LinksBehavior] as const;
  }
}

const headerViews = { header: HeaderView };
type THeaderSlot = TComposerContract<Record<never, never>, typeof headerViews>;

export class HeaderComposer extends Composer<THeaderSlot> {
  get features() {
    return {};
  }
  get views() {
    return headerViews;
  }
  resolve(): TComposition<THeaderSlot> {
    return [{ view: "header", key: "header" }];
  }
}

const pageFeatures = {
  router: {
    feature: RouterFeature,
    listens: ["routeChanged"] as const,
    queries: ["currentRoute"] as const
  },
  account: {
    feature: AccountFeature,
    listens: ["userChanged"] as const,
    queries: ["user"] as const
  }
};
const pageViews = {
  catalog: CatalogView,
  product: ProductView,
  cart: CartView,
  checkout: CheckoutView,
  signIn: SignInView,
  profile: ProfileView,
  notFound: NotFoundView
};
type TPageSlot = TComposerContract<typeof pageFeatures, typeof pageViews>;

export class PageComposer extends Composer<TPageSlot> {
  get features() {
    return pageFeatures;
  }
  get views() {
    return pageViews;
  }
  resolve(context: TComposeContext<TPageSlot>): TComposition<TPageSlot> {
    const page = pageOf(context.query("router:currentRoute", null).path);
    switch (page.kind) {
      case "catalog":
        // Une clé par catégorie : les paramètres de création ne changent pas après la création (A3.d).
        return [{
          view: "catalog",
          key: `catalog:${page.category ?? "tout"}`,
          params: { category: page.category }
        }];
      case "product":
        return [{ view: "product", key: `product:${page.id}`, params: { id: page.id } }];
      case "cart":
        return [{ view: "cart", key: "cart" }];
      case "checkout":
        return [{ view: "checkout", key: "checkout" }];
      case "account":
        return context.query("account:user", null) === null
          ? [{ view: "signIn", key: "signIn" }]
          : [{ view: "profile", key: "profile" }];
      case "notFound":
        return [{ view: "notFound", key: "notFound" }];
    }
  }
}

export class ShopFoundation extends Foundation {
  get composers() {
    return {
      header: { slot: "#header", composer: HeaderComposer },
      main: { slot: "#main", composer: PageComposer }
    } as const;
  }
}
