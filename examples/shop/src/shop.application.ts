/**
 * The Application of the shop, the same for the server and the client: only
 * the `document` changes, and the server enables the DevTools to read the state
 * to serialise.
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

// ─── 1. Breakpoints ────────────────────────────────────────────────────────

/** Below 720 px wide, the header folds its menu (breakpoint `sm`). */
export const BREAKPOINTS = { sm: 0, md: 720 } as const;

// ─── 2. Options ────────────────────────────────────────────────────────────

/** The class of the Application, whose constructor gives the type of the options. */
type TApplicationClass = typeof Application;
/** The options of an Application, as its constructor takes them. */
type TApplicationOptions = NonNullable<ConstructorParameters<TApplicationClass>[0]>;
/** The listener of the trace, among those options. */
type TTraceListener = NonNullable<TApplicationOptions["onTrace"]>;
/** An entry of the trace of the kernel: `@bonsai/core` does not export its type. */
export type TTraceEntry = Parameters<TTraceListener>[0];

/** What differs between the server and the client. */
export type TShopOptions = {
  /** Enabled by the server, to read the state of the Entities. */
  readonly devTools?: boolean;
  /** Receives the trace of the kernel; by default, the console in development. */
  readonly onTrace?: (entry: TTraceEntry) => void;
};

// ─── 3. The Application ────────────────────────────────────────────────────

/** The four Features, the router, the Foundation, and the adapters of domain and interface. */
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
