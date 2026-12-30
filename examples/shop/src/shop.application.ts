/**
 * L'Application de la boutique, la même pour le serveur et le client : seul le
 * `document` change, et le serveur active les DevTools pour lire l'état à
 * sérialiser.
 */
import { Application, HistoryAdapter, ViewportAdapter } from "@bonsai/core";
import { AccountFeature } from "./account/account.feature.class";
import { ordersStorage, userStorage } from "./account/account.storage";
import { CartFeature } from "./cart/cart.feature.class";
import { cartStorage } from "./cart/cart.storage";
import { CatalogFeature } from "./catalog/catalog.feature.class";
import { CheckoutFeature } from "./checkout/checkout.feature.class";
import { ShopDocument } from "./navigation/navigation.document-title.class";
import { ShopScroll } from "./navigation/navigation.scroll.class";
import { ShopFoundation } from "./shop.foundation.class";

/** Sous 720 px de large, l'en-tête replie son menu (point de rupture `sm`). */
export const BREAKPOINTS = { sm: 0, md: 720 } as const;

/**
 * Une entrée de la trace du noyau : `@bonsai/core` n'exporte pas son type, il est dérivé de
 * `onTrace`.
 */
export type TTraceEntry = Parameters<
  NonNullable<NonNullable<ConstructorParameters<typeof Application>[0]>["onTrace"]>
>[0];

export type TShopOptions = {
  readonly devTools?: boolean;
  /** Reçoit la trace du noyau ; par défaut, la console en développement. */
  readonly onTrace?: (entry: TTraceEntry) => void;
};

export function createShop(document: Document, options: TShopOptions = {}) {
  return new Application({
    features: {
      catalog: CatalogFeature,
      cart: CartFeature,
      account: AccountFeature,
      checkout: CheckoutFeature
    },
    document,
    router: true,
    foundation: ShopFoundation,
    adapters: [
      HistoryAdapter,
      cartStorage,
      userStorage,
      ordersStorage,
      ShopDocument,
      ShopScroll,
      ViewportAdapter.with({ breakpoints: BREAKPOINTS })
    ],
    devTools: options.devTools ?? false,
    ...(options.onTrace === undefined ? {} : { onTrace: options.onTrace })
  });
}
