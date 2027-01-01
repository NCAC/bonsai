/**
 * TEST GATE — Strate 2c-1 : hydration (ADR-24, ADR-39)
 *
 * The page arrives rendered by the server, with the state it was rendered
 * from. Through Application, in a real DOM (jsdom), no mock:
 *
 *   - H5: `start({ serverState })` gives the cart its items, without any Event;
 *   - H1: the part the server rendered under the key `cart` is adopted, not
 *     recreated; a second View, not rendered by the server, is created (SPA
 *     and SSR in the same slot);
 *   - H2, H4: the adopted part keeps its template and its nodes; the first
 *     projection writes the same values — nothing visible changes;
 *   - H3: the list keeps the elements of its items;
 *   - ADR-39: a part the server rendered under a key no longer composed is
 *     removed; a click on the adopted DOM goes through as usual;
 *   - a state that the schema of the Entity refuses fails the startup (G7).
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
import { Entity, type TEntitySchema } from "@bonsai/entity";
import {
  Feature,
  type TFeatureCallbacks,
  type TFeatureContext,
  type TFeatureContract
} from "@bonsai/feature";
import { Foundation } from "@bonsai/foundation";
import type { TChannelToken } from "@bonsai/kernel";
import { Valibot as v } from "@bonsai/valibot";
import {
  bind,
  ProjectionList,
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

type TCartState = { items: string[] };
/** The schema of the state of the cart, also checked on the state of the server. */
const cartSchema = v.object({ items: v.array(v.pipe(v.string(), v.minLength(1))) });

/** The state of the cart. */
class CartEntity extends Entity<TCartState, "cart:addItem"> {
  protected defineInitialState(): TCartState {
    return { items: [] };
  }
  override get schema(): TEntitySchema<TCartState> {
    return cartSchema;
  }
}
/** The Channel: add an item; `itemAdded`; the items. */
type TCartChannel = {
  commands: { addItem: { name: string } };
  events: { itemAdded: { name: string } };
  queries: { items: { params: null; result: readonly string[] } };
};
/** Observations of the tests, outside the Entity. */
const seen = { initialItems: [] as string[][] };

/** The cart: adds an item. */
class CartFeature extends Feature<CartEntity, TCartChannel, "cart">
  implements TFeatureCallbacks<TCartChannel, CartEntity>
{
  static readonly channel: TChannelToken<TCartChannel, "cart"> = {
    namespace: "cart",
    events: ["itemAdded"]
  };
  get dependencies() {
    return {};
  }
  protected get Entity() {
    return CartEntity;
  }
  override onInit(): void {
    seen.initialItems.push([...this.entity.state.items]);
  }
  onAddItemCommand(
    { name }: { name: string },
    context: TFeatureContext<TCartChannel, CartEntity>
  ): void {
    context.mutate("cart:addItem", (draft) => {
      draft.items.push(name);
    });
    context.emit("itemAdded", { name });
  }
  onItemsQuery(): readonly string[] {
    return this.entity.state.items;
  }
}

// ─── Interface ───────────────────────────────────────────────────────────────

const features = {
  cart: {
    feature: CartFeature,
    listens: ["itemAdded"] as const,
    triggers: ["addItem"] as const,
    queries: ["items"] as const
  }
} satisfies TFeatureContract;
type TFeatures = typeof features;
/** The list of the items, and the button that adds one. */
const uiEvents = { list: ui<HTMLElement>()([]), add: ui<HTMLButtonElement>()(["click"]) };
type TUiEvents = typeof uiEvents;
/** The selector of each key. */
const uiElements = { list: "[data-ui='list']", add: "[data-ui='add']" };
/** The contract of the View. */
type TCartContract = TViewContract<TFeatures, TUiEvents>;

/** The list of the items: `<li data-item="socks">socks</li>`, kept by key (ADR-23). */
const itemList: TProjectionTemplate<readonly string[], ProjectionList<string, Text>> = {
  create: (items) => {
    const fragment = document.createDocumentFragment();
    for (const item of items) {
      const li = document.createElement("li");
      li.setAttribute("data-item", item);
      li.textContent = item;
      fragment.append(li);
    }
    return fragment;
  },
  setup: (container) =>
    new ProjectionList<string, Text>(container, {
      keyAttribute: "data-item",
      key: (item) => item,
      create: () => document.createElement("li"),
      setup: (element) => {
        if (element.firstChild === null) element.append(document.createTextNode(""));
        return element.firstChild as Text;
      },
      update: (text, item) => {
        if (text.data !== item) text.data = item;
      }
    }),
  project: (list, items) => list.reconcile(items)
};
/** The list, projected from the Query. */
const cartTemplates = {
  list: bind<TCartContract>()({
    template: itemList,
    query: "cart:items",
    params: null,
    on: ["cart:itemAdded"]
  })
} as const;
type TCartTemplates = typeof cartTemplates;

/** The cart: lists the items, adds one. */
class CartView extends View<TCartContract>
  implements TViewCallbacks<TCartContract, TCartTemplates>
{
  get features() {
    return features;
  }
  get uiEvents() {
    return uiEvents;
  }
  get uiElements() {
    return uiElements;
  }
  get markup() {
    return `<ul data-ui="list"></ul><button data-ui="add">Add</button>`;
  }
  override get templates(): TViewTemplates<TCartContract> {
    return cartTemplates;
  }
  onAddClick(_fact: unknown, context: TFactContext<TCartContract>): void {
    context.trigger("cart:addItem", { name: "boots" });
  }
}
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
class NoteView extends View<TViewContract<{}, {}>> {
  get features() {
    return {};
  }
  get uiEvents() {
    return {};
  }
  get uiElements() {
    return {};
  }
  get markup() {
    return `<p>Free delivery</p>`;
  }
}

/** The Views of the slot. */
const views = { cart: CartView, note: NoteView };
type TViews = typeof views;
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
type TSlot = TComposerContract<{}, TViews>;
/** Composes the cart and the note. */
class ShopComposer extends Composer<TSlot> {
  get features() {
    return {};
  }
  get views() {
    return views;
  }
  resolve(_context: TComposeContext<TSlot>): TComposition<TSlot> {
    return [{ view: "cart", key: "cart" }, { view: "note", key: "note" }];
  }
}
/** The page: one slot for the shop. */
class ShopFoundation extends Foundation {
  get composers() {
    return { main: { slot: "#main", composer: ShopComposer } } as const;
  }
}

// ─── The page, as the server rendered it ─────────────────────────────────────

const serverPage = `
  <div id="main"><div data-bonsai-part="cart"><ul data-ui="list"><li data-item="socks">socks</li><li data-item="hat">hat</li></ul><button data-ui="add">Add</button><!--server--></div><div data-bonsai-part="promo"><p>Old promotion</p></div></div>
`;

// ─── Test harness ───────────────────────────────────────────────────────────
let application: Application<any> | null = null;
const start = (serverState?: Record<string, unknown>): Application<any> => {
  application = new Application({
    features: { cart: CartFeature },
    document,
    foundation: ShopFoundation,
    onTrace: null
  });
  application.start(serverState === undefined ? {} : { serverState });
  return application;
};
const part = (key: string): Element | null => document.querySelector(`[data-bonsai-part='${key}']`);
const items = (): string[] =>
  Array.from(document.querySelectorAll("li"), (li) => li.textContent ?? "");

describe("Gate strate 2c-1 — hydration", () => {
  beforeEach(() => {
    resetDOM();
    document.body.innerHTML = serverPage;
    seen.initialItems.length = 0;
  });
  afterEach(() => {
    application?.stop();
    application = null;
  });

  it("the cart starts from the server state, before onInit, without any Event (H5)", () => {
    const app = start({ cart: { items: ["socks", "hat"] } });
    expect(seen.initialItems).toEqual([["socks", "hat"]]);
    expect(app.root!.trace.filter((entry) => entry.type === "delivered" && entry.kind === "event"))
      .toEqual([]);
  });

  it("the part rendered by the server is adopted, with its nodes; nothing visible changes (H1, H2, H4)", () => {
    const element = part("cart")!;
    const socks = element.querySelector("li")!;
    const text = socks.firstChild;
    const marker = element.lastChild;
    start({ cart: { items: ["socks", "hat"] } });
    expect(part("cart")).toBe(element);
    expect(element.querySelector("li")).toBe(socks);
    expect(socks.firstChild).toBe(text);
    expect(element.lastChild).toBe(marker); // the template was not written again
    expect(items()).toEqual(["socks", "hat"]);
  });

  it("a View the server did not render is created next to the adopted one (H1)", () => {
    start({ cart: { items: ["socks", "hat"] } });
    expect(part("note")!.textContent).toBe("Free delivery");
    expect(
      Array.from(
        document.querySelectorAll("#main > [data-bonsai-part]"),
        (each) => each.getAttribute("data-bonsai-part")
      )
    )
      .toEqual(["cart", "note"]);
  });

  it("a part rendered under a key no longer composed is removed (ADR-39)", () => {
    start({ cart: { items: ["socks", "hat"] } });
    expect(part("promo")).toBeNull();
  });

  it("the adopted DOM reacts as usual: a click adds an item, the others keep their element (H3)", () => {
    start({ cart: { items: ["socks", "hat"] } });
    const hat = document.querySelector("li[data-item='hat']");
    document.querySelector<HTMLElement>("[data-ui='add']")!.click();
    expect(items()).toEqual(["socks", "hat", "boots"]);
    expect(document.querySelector("li[data-item='hat']")).toBe(hat);
  });

  it("without serverState, the domain starts empty and the projection follows it", () => {
    start();
    expect(seen.initialItems).toEqual([[]]);
    expect(items()).toEqual([]);
  });

  it("a server state that the schema refuses fails the startup (G7)", () => {
    let failure: unknown;
    try {
      start({ cart: { items: [""] } });
    } catch (error) {
      failure = error;
    }
    expect(String((failure as { cause?: unknown }).cause ?? failure)).toMatch(
      /CartEntity — invariant "schema" violated/
    );
  });

  it("a server state for an unknown namespace is refused (ADR-39)", () => {
    expect(() => start({ kart: { items: [] } })).toThrow(/serverState names no Feature: "kart"/);
  });
});
