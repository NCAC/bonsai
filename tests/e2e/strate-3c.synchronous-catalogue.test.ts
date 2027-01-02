/**
 * TEST GATE — Strate 3c : synchronous catalogue (ADR-31, ADR-38)
 *
 * Scenario, through Application, in a real DOM (jsdom), no mock of Bonsai:
 *
 *   - the View shows the current breakpoint, bound to the Query of the
 *     viewport and projected again on `viewport:breakpointChanged` — a resize
 *     coalesced to one Event per frame;
 *   - a click navigates; the scrolling projects the change of route into a
 *     return to the top (no Command on an Event, D18);
 *   - an `orders` Feature listens to the connectivity: going offline is an
 *     independent fact of the domain (C.4); the View shows its status;
 *   - the document sets `lang` on the root element, once started, from the
 *     first preferred language of the environment (a Query of the domain).
 *
 * @jest-environment jsdom
 */

import { Application } from "@bonsai/application";
import {
  Composer,
  type TComposeContext,
  type TComposerContract,
  type TComposition
} from "@bonsai/composer";
import { Entity } from "@bonsai/entity";
import {
  Feature,
  type TAdapterContract,
  type TFeatureCallbacks,
  type TFeatureContext,
  type TFeatureContract,
  type TFeatureDependencies
} from "@bonsai/feature";
import { Foundation } from "@bonsai/foundation";
import {
  ConnectivityAdapter,
  DocumentAdapter,
  documentProjections,
  EnvironmentAdapter,
  HistoryAdapter,
  ScrollAdapter,
  scrollProjections,
  ViewportAdapter
} from "@bonsai/host";
import type { TChannelToken } from "@bonsai/kernel";
import { RouterFeature } from "@bonsai/router";
import {
  bind,
  type TFactContext,
  type TProjectionTemplate,
  type TViewCallbacks,
  type TViewContract,
  type TViewTemplates,
  ui,
  View
} from "@bonsai/view";
import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import { resetDOM } from "../helpers/dom-setup";

// ─── Domain: orders that wait for the network ────────────────────────────────

class OrdersEntity extends Entity<{ online: boolean }, "orders:connectivity"> {
  protected defineInitialState() {
    return { online: true };
  }
}
/** The Channel of the orders: `statusChanged` with the connection; the status as a text. */
type TOrdersChannel = {
  commands: Record<never, never>;
  events: { statusChanged: { online: boolean } };
  queries: { status: { params: null; result: string } };
};
/** The orders listen to the connectivity adapter. */
const ordersFeatureDependencies = {
  adapters: { listens: [ConnectivityAdapter.channel] }
} as const satisfies TFeatureDependencies;
type TOrdersFeatureDependencies = typeof ordersFeatureDependencies;
/** What a handler of the Feature receives. */
type TOrdersContext = TFeatureContext<
  TOrdersChannel,
  OrdersEntity,
  TOrdersFeatureDependencies
>;

/** The orders: follow the connection, online or offline. */
class OrdersFeature
  extends Feature<OrdersEntity, TOrdersChannel, "orders", TOrdersFeatureDependencies>
  implements TFeatureCallbacks<TOrdersChannel, OrdersEntity, TOrdersFeatureDependencies>
{
  static readonly channel: TChannelToken<TOrdersChannel, "orders"> = {
    namespace: "orders",
    events: ["statusChanged"]
  };
  get dependencies() {
    return ordersFeatureDependencies;
  }
  protected get Entity() {
    return OrdersEntity;
  }
  #set(online: boolean, context: TOrdersContext): void {
    context.mutate("orders:connectivity", (draft) => {
      draft.online = online;
    });
    context.emit("statusChanged", { online });
  }
  onConnectivityOnlineEvent(_payload: unknown, context: TOrdersContext): void {
    this.#set(true, context);
  }
  onConnectivityOfflineEvent(_payload: unknown, context: TOrdersContext): void {
    this.#set(false, context);
  }
  onConnectivityRefreshedEvent(): void {}
  onConnectivityFailedEvent(): void {}
  onStatusQuery(): string {
    return this.entity.state.online
      ? "orders sent at once"
      : "orders kept until the network is back";
  }
}

// ─── Interface ───────────────────────────────────────────────────────────────

class ShopScroll extends ScrollAdapter {
  protected override get projections() {
    return scrollProjections({
      dependencies: { listens: [RouterFeature.channel] },
      // A new page starts at the top; going back keeps the browser's restoration.
      on: { router: { routeChanged: ({ mode }, scroll) => mode === "push" && scroll.toTop() } }
    });
  }
}
/** The document of the shop: its `lang` attribute follows the first preferred language. */
class ShopDocument extends DocumentAdapter {
  protected override get projections() {
    return documentProjections({
      dependencies: { queries: [EnvironmentAdapter.channel] },
      started: (document) => {
        const [language] = document.query(
          EnvironmentAdapter.channel,
          "languages",
          null
        );
        if (language !== undefined) document.setRootAttribute("lang", language);
      },
      on: {}
    });
  }
}

/** The orders, for their status; the router, to navigate. */
const features = {
  orders: {
    feature: OrdersFeature,
    listens: ["statusChanged"] as const,
    triggers: [] as const,
    queries: ["status"] as const
  },
  router: {
    feature: RouterFeature,
    listens: [] as const,
    triggers: ["navigate"] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;
type TFeatures = typeof features;
/** The viewport: the View shows the current breakpoint. */
const adapters = {
  viewport: {
    adapter: ViewportAdapter,
    listens: ["breakpointChanged"] as const,
    triggers: [] as const,
    queries: ["breakpoint"] as const
  }
} satisfies TAdapterContract;
type TAdapters = typeof adapters;
/** The breakpoint, the status, and the button to the products. */
const uiEvents = {
  breakpoint: ui<HTMLElement>()([]),
  status: ui<HTMLElement>()([]),
  products: ui<HTMLButtonElement>()(["click"])
};
type TUiEvents = typeof uiEvents;
/** The selector of each key. */
const uiElements = {
  breakpoint: "[data-ui='breakpoint']",
  status: "[data-ui='status']",
  products: "[data-ui='products']"
};
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
type TShopContract = TViewContract<TFeatures, TUiEvents, {}, {}, TAdapters>;

/** A text, projected from a string. */
const text: TProjectionTemplate<string | null, HTMLElement> = {
  create: (value) => document.createTextNode(value ?? "none"),
  setup: (container) => container,
  project: (container, value) => {
    container.textContent = value ?? "none";
  }
};
/** The breakpoint and the status, projected from their Queries. */
const shopTemplates = {
  breakpoint: bind<TShopContract>()({
    template: text,
    query: "viewport:breakpoint",
    params: null,
    on: ["viewport:breakpointChanged"]
  }),
  status: bind<TShopContract>()({
    template: text,
    query: "orders:status",
    params: null,
    on: ["orders:statusChanged"]
  })
} as const;
type TShopTemplates = typeof shopTemplates;

/** The shop: shows the breakpoint and the status, navigates to the products. */
class ShopView extends View<TShopContract>
  implements TViewCallbacks<TShopContract, TShopTemplates>
{
  get features() {
    return features;
  }
  override get adapters() {
    return adapters;
  }
  get uiEvents() {
    return uiEvents;
  }
  get uiElements() {
    return uiElements;
  }
  override get templates(): TViewTemplates<TShopContract> {
    return shopTemplates;
  }
  get markup() {
    return `<b data-ui="breakpoint"></b><i data-ui="status"></i><button data-ui="products">Products</button>`;
  }
  onProductsClick(_fact: unknown, context: TFactContext<TShopContract>): void {
    context.trigger("router:navigate", { location: "/products", mode: "push" });
  }
}

/** The only View of the slot. */
const views = { shop: ShopView };
type TViews = typeof views;
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
type TSlot = TComposerContract<{}, TViews>;
/** Always composes the shop. */
class ShopComposer extends Composer<TSlot> {
  get features() {
    return {};
  }
  get views() {
    return views;
  }
  resolve(_context: TComposeContext<TSlot>): TComposition<TSlot> {
    return [{ view: "shop", key: "shop" }];
  }
}
/** The page: one slot for the shop. */
class ShopFoundation extends Foundation {
  get composers() {
    return { main: { slot: "#main", composer: ShopComposer } } as const;
  }
}

// ─── Gate ────────────────────────────────────────────────────────────────────

let application: Application<any> | null = null;
// ─── Test harness: a fake host for the viewport and the scroll ─────────────
const scrollRequests: ScrollToOptions[] = [];
const resizeTo = (width: number): void => {
  Object.defineProperty(
    window,
    "innerWidth",
    { configurable: true, value: width }
  );
  window.dispatchEvent(new window.Event("resize"));
};
const nextFrame = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 50));
const textOf = (key: string): string =>
  document.querySelector(`[data-ui='${key}']`)!.textContent ?? "";

describe("Gate strate 3c — synchronous catalogue", () => {
  beforeEach(() => {
    resetDOM();
    document.body.innerHTML = `<div id="main"></div>`;
    document.documentElement.removeAttribute("lang");
    window.history.replaceState(
      null,
      "",
      "/"
    );
    Object.defineProperty(
      window,
      "innerWidth",
      { configurable: true, value: 1024 }
    );
    Object.defineProperty(
      window,
      "innerHeight",
      { configurable: true, value: 768 }
    );
    Object.defineProperty(
      window.navigator,
      "languages",
      {
        configurable: true,
        get: () => ["fr-fr", "en"]
      }
    );
    scrollRequests.length = 0;
    window.scrollTo = ((options: ScrollToOptions) => {
      scrollRequests.push(options);
    }) as typeof window.scrollTo;
    application = new Application({
      features: { orders: OrdersFeature },
      document,
      router: true,
      foundation: ShopFoundation,
      adapters: [
        HistoryAdapter,
        ShopScroll,
        ShopDocument,
        ViewportAdapter.with({ breakpoints: { sm: 0, md: 768, lg: 1200 } }),
        ConnectivityAdapter,
        EnvironmentAdapter
      ],
      onTrace: null
    });
    application.start();
  });
  afterEach(() => {
    application?.stop();
    application = null;
    delete (window.navigator as unknown as Record<string, unknown>)["languages"];
  });

  it("the View shows the breakpoint of the viewport, again after a resize coalesced per frame", async () => {
    expect(textOf("breakpoint")).toBe("md");
    resizeTo(1000);
    resizeTo(1400);
    await nextFrame();
    expect(textOf("breakpoint")).toBe("lg");
  });

  it("a change of route brings the page back to the top", () => {
    document.querySelector<HTMLElement>("[data-ui='products']")!.click();
    expect(window.location.pathname).toBe("/products");
    expect(scrollRequests).toEqual([{ left: 0, top: 0, behavior: "auto" }]);
  });

  it("going offline is a fact of the domain, which the View shows", () => {
    expect(textOf("status")).toBe("orders sent at once");
    window.dispatchEvent(new window.Event("offline"));
    expect(textOf("status")).toBe("orders kept until the network is back");
    window.dispatchEvent(new window.Event("online"));
    expect(textOf("status")).toBe("orders sent at once");
  });

  it("the document takes the language of the environment once started", () => {
    expect(document.documentElement.getAttribute("lang")).toBe("fr-FR");
  });
});
