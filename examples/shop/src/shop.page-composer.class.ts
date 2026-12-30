/**
 * Le Composer de la page courante : la View dérivée de la route (D15), et pour
 * le compte, la connexion ou le profil selon l'utilisateur.
 */
import {
  Composer,
  RouterFeature,
  type TComposeContext,
  type TComposerContract,
  type TComposition
} from "@bonsai/core";
import { AccountFeature } from "./account/account.feature.class";
import { ProfileView } from "./account/profile/account.profile-view.class";
import { SignInView } from "./account/sign-in/account.sign-in-view.class";
import { CartView } from "./cart/page/cart.view.class";
import { CatalogView } from "./catalog/listing/catalog.listing-view.class";
import { ProductView } from "./catalog/product/catalog.product-view.class";
import { CheckoutView } from "./checkout/page/checkout.view.class";
import { NotFoundView } from "./navigation/navigation.not-found-view.class";
import { pageOf } from "./navigation/navigation.routes";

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
        // Une clé par catégorie : les paramètres de création ne changent pas après la création
        // (A3.d).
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
