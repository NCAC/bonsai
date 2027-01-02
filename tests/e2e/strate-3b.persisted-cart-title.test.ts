/**
 * TEST GATE — Strate 3b : adapters of the first day (ADR-31, ADR-37)
 *
 * Scenario:
 *
 *   - a `cart` Feature keeps its items in the local storage (`cartStorage`,
 *     typed entries): each addition is written after validation;
 *   - at startup it depends on `cartStorage` (C.1): it reads the saved items in
 *     `onInit` and is published with them — no Event, which would not reach the
 *     Views created afterwards (D8);
 *   - the document projects the cart onto the title, "(2) Mon panier": from
 *     its Query once started, then from its Events (A4.d) — a subclass of
 *     `DocumentAdapter`; the View binds the count to the same Query;
 *   - a View adds an item on a click; the global shortcut `Mod+Enter`, declared
 *     on the document, is relayed by the document to the cart (D10, D18) and
 *     shown by the View, which may not command on an Event;
 *   - "reload": the Application stops, the page is emptied, a new Application
 *     starts on the same storage — the cart and the title are back.
 *
 * No mock, a real DOM (jsdom), through Application.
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
import { DocumentAdapter, documentProjections, LocalStorageAdapter } from "@bonsai/host";
import type { TChannelToken } from "@bonsai/kernel";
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

// ─── Domain ──────────────────────────────────────────────────────────────────

type TCartEntries = { readonly items: readonly string[] };
/** The entries of the cart in the local storage, scoped to the cart. */
const cartStorage = LocalStorageAdapter.entries<TCartEntries>().scope("cartStorage", {
  prefix: "shop.cart:"
});

/** The state of the cart: its items. */
class CartEntity extends Entity<{ items: string[] }, "cart:addItem" | "cart:restore"> {
  protected defineInitialState() {
    return { items: [] };
  }
}
/** The Channel: add an item; `itemAdded` with the count; the count. */
type TCartChannel = {
  commands: { addItem: { name: string } };
  events: { itemAdded: { count: number } };
  queries: { count: { params: null; result: number } };
};
/** The cart reads and writes its storage, which starts before it. */
const cartFeatureDependencies = {
  adapters: { queries: [cartStorage.channel], triggers: [cartStorage.channel] },
  dependsOn: [cartStorage.channel]
} as const satisfies TFeatureDependencies;
type TCartFeatureDependencies = typeof cartFeatureDependencies;
/** What a handler of the Feature receives. */
type TCartContext = TFeatureContext<TCartChannel, CartEntity, TCartFeatureDependencies>;

/** The cart: restored from the storage at startup, saved on each change. */
class CartFeature extends Feature<CartEntity, TCartChannel, "cart", TCartFeatureDependencies>
  implements TFeatureCallbacks<TCartChannel, CartEntity, TCartFeatureDependencies>
{
  static readonly channel: TChannelToken<TCartChannel, "cart"> = {
    namespace: "cart",
    events: ["itemAdded"]
  };
  get dependencies() {
    return cartFeatureDependencies;
  }
  protected get Entity() {
    return CartEntity;
  }
  override onInit(context: TCartContext): void {
    const saved = context.query(
      cartStorage.channel,
      "get",
      { key: "items" }
    );
    if (saved.state !== "present" || saved.value.length === 0) return;
    // Restored before the Feature is published: nobody sees an empty cart (C.1).
    context.mutate("cart:restore", (draft) => {
      draft.items = [...saved.value];
    });
  }
  onAddItemCommand({ name }: { name: string }, context: TCartContext): void {
    context.mutate("cart:addItem", (draft) => {
      draft.items.push(name);
    });
    const items = this.entity.state.items;
    context.emit("itemAdded", { count: items.length });
    context.trigger(
      cartStorage.channel,
      "set",
      { key: "items", value: [...items] }
    );
  }
  onCountQuery(): number {
    return this.entity.state.items.length;
  }
}

// ─── Interface ───────────────────────────────────────────────────────────────

/** The title of the page projects the cart (A4.d). */
class ShopDocument extends DocumentAdapter {
  protected override get projections() {
    const title = (document: { setTitle(title: string): void }, count: number): void =>
      document.setTitle(`(${count}) Mon panier`);
    return documentProjections({
      dependencies: {
        listens: [CartFeature.channel],
        queries: [CartFeature.channel],
        triggers: [CartFeature.channel]
      },
      // The initial projection reads the cart restored at startup (C.1, D8).
      started: (document) => {
        const count = document.query(
          CartFeature.channel,
          "count",
          null
        );
        if (count > 0) title(document, count);
      },
      on: { cart: { itemAdded: ({ count }, document) => title(document, count) } },
      // The press of a declared shortcut is an independent fact: the document relays it (D10, D18).
      shortcuts: {
        add: (document) =>
          document.trigger(
            CartFeature.channel,
            "addItem",
            { name: "boots" }
          )
      }
    });
  }
}

/** The cart: the View adds items and shows the count. */
const features = {
  cart: {
    feature: CartFeature,
    listens: ["itemAdded"] as const,
    triggers: ["addItem"] as const,
    queries: ["count"] as const
  }
} satisfies TFeatureContract;
type TFeatures = typeof features;
/** The document: the View listens to its keyboard shortcut. */
const adapters = {
  document: {
    adapter: ShopDocument,
    listens: ["shortcut"] as const,
    triggers: [] as const,
    queries: [] as const
  }
} satisfies TAdapterContract;
type TAdapters = typeof adapters;
/** The button, the count and the hint. */
const uiEvents = {
  add: ui<HTMLButtonElement>()(["click"]),
  count: ui<HTMLElement>()([]),
  hint: ui<HTMLElement>()([])
};
type TUiEvents = typeof uiEvents;
/** The selector of each key. */
const uiElements = { add: "[data-ui='add']", count: "[data-ui='count']", hint: "[data-ui='hint']" };
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
type TCartViewContract = TViewContract<TFeatures, TUiEvents, {}, {}, TAdapters>;

/** The count, as a text: projected at creation from the Query, then on each addition. */
const countText: TProjectionTemplate<number, HTMLElement> = {
  create: (count) => document.createTextNode(String(count)),
  setup: (container) => container,
  project: (container, count) => {
    container.textContent = String(count);
  }
};
/** The count, projected from the Query. */
const cartTemplates = {
  count: bind<TCartViewContract>()({
    template: countText,
    query: "cart:count",
    params: null,
    on: ["cart:itemAdded"]
  })
} as const;
type TCartTemplates = typeof cartTemplates;

/** The cart: adds items, shows the count. */
class CartView extends View<TCartViewContract>
  implements TViewCallbacks<TCartViewContract, TCartTemplates>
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
  get markup() {
    return `<button data-ui="add">Add</button><span data-ui="count"></span><em data-ui="hint"></em>`;
  }
  override get templates(): TViewTemplates<TCartViewContract> {
    return cartTemplates;
  }
  onAddClick(_fact: unknown, context: TFactContext<TCartViewContract>): void {
    context.trigger("cart:addItem", { name: "socks" });
  }
  onDocumentShortcutEvent(payload: { name: string }): void {
    // An Event grants no right to command (D18): the View only shows it; the document relayed it.
    this.getUI("hint").text(`shortcut: ${payload.name}`);
  }
}

/** The only View of the slot. */
const views = { cart: CartView };
type TViews = typeof views;
/** The cart: the Composer queries it. */
const composerFeatures = {
  cart: { feature: CartFeature, listens: [] as const, queries: [] as const }
};
type TComposerFeatures = typeof composerFeatures;
/** The contract of the Composer. */
type TSlot = TComposerContract<TComposerFeatures, TViews>;
/** Always composes the cart. */
class ShopComposer extends Composer<TSlot> {
  get features() {
    return composerFeatures;
  }
  get views() {
    return views;
  }
  resolve(_context: TComposeContext<TSlot>): TComposition<TSlot> {
    return [{ view: "cart", key: "cart" }];
  }
}
/** The page: one slot for the cart. */
class ShopFoundation extends Foundation {
  get composers() {
    return { main: { slot: "#main", composer: ShopComposer } } as const;
  }
}

// ─── Gate ────────────────────────────────────────────────────────────────────

let application: Application<any> | null = null;
/** Opens the page: an empty document, then a new Application on the same storage. */
const open = (): Application<any> => {
  resetDOM();
  document.head.innerHTML = "";
  document.title = "Shop";
  document.body.innerHTML = `<div id="main"></div>`;
  application = new Application({
    features: { cart: CartFeature },
    document,
    foundation: ShopFoundation,
    adapters: [cartStorage, ShopDocument.with({ shortcuts: { add: "Mod+Enter" } })],
    onTrace: null
  });
  application.start();
  return application;
};
// ─── Test harness ───────────────────────────────────────────────────────────
const reload = (): void => {
  application?.stop();
  open();
};
const click = (key: string): void =>
  document.querySelector<HTMLElement>(`[data-ui='${key}']`)!.click();
const count = (): string => document.querySelector("[data-ui='count']")!.textContent ?? "";

describe("Gate strate 3b — persisted cart and projected title", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });
  afterEach(() => {
    application?.stop();
    application = null;
  });

  it("the title projects the cart; the cart is written to the local storage after validation", () => {
    open();
    expect(document.title).toBe("Shop");
    click("add");
    document.dispatchEvent(
      new window.KeyboardEvent("keydown", { key: "Enter", ctrlKey: true, bubbles: true })
    );
    expect(count()).toBe("2");
    expect(document.querySelector("[data-ui='hint']")!.textContent).toBe("shortcut: add");
    expect(document.title).toBe("(2) Mon panier");
    expect(JSON.parse(window.localStorage.getItem("shop.cart:items")!)).toEqual(["socks", "boots"]);
  });

  it("after a reload, the cart starts restored, and the title with it", () => {
    open();
    click("add");
    click("add");
    reload();
    expect(document.title).toBe("(2) Mon panier");
    expect(count()).toBe("2");
    click("add");
    expect(document.title).toBe("(3) Mon panier");
    expect(JSON.parse(window.localStorage.getItem("shop.cart:items")!)).toEqual([
      "socks",
      "socks",
      "socks"
    ]);
  });

  it("an empty storage gives an empty cart, and leaves the title alone", () => {
    open();
    expect(count()).toBe("0");
    expect(document.title).toBe("Shop");
  });
});
