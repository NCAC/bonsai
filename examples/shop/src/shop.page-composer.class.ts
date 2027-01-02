/**
 * The Composer of the current page: the View derived from the route (D15), and
 * for the account, the sign-in or the profile depending on the user.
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

// ─── 1. Features: what decides the page shown ──────────────────────────────

/** The route, for the page; the account, for choosing between the sign-in and the profile. */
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
type TPageFeatures = typeof pageFeatures;

// ─── 2. Views of the catalogue ─────────────────────────────────────────────

/** One View per page; the account has two, signed in or not. */
const pageViews = {
  catalog: CatalogView,
  product: ProductView,
  cart: CartView,
  checkout: CheckoutView,
  signIn: SignInView,
  profile: ProfileView,
  notFound: NotFoundView
};
type TPageViews = typeof pageViews;

// ─── 3. Contract ───────────────────────────────────────────────────────────

type TPageSlot = TComposerContract<TPageFeatures, TPageViews>;

// ─── 4. The Composer ───────────────────────────────────────────────────────

/** Composes again on each navigation, and when the user signs in or out. */
export class PageComposer extends Composer<TPageSlot> {
  // Declarations
  get features() {
    return pageFeatures;
  }
  get views() {
    return pageViews;
  }
  // Composition
  resolve(context: TComposeContext<TPageSlot>): TComposition<TPageSlot> {
    const page = pageOf(context.query("router:currentRoute", null).path);
    switch (page.kind) {
      case "catalog":
        // One key per category: the creation parameters do not change after the creation (A3.d).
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
