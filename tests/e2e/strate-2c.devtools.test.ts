/**
 * TEST GATE — Strate 2c-2 : DevTools (ADR-40)
 *
 * Through Application, in a real DOM (jsdom), no mock:
 *
 *   - `app.devTools` exists only with the option `devTools`;
 *   - the registry lists the Commands, Queries and Events of the cart, with the
 *     subscribers of each Event in the order of delivery;
 *   - from the context of a click, the causal chain gives the Command, the
 *     Event and its deliveries; a refused item is found by `getErrors(code)`;
 *   - a snapshot taken, the cart changed, then restored: the Entity is back,
 *     its handlers by key ran (I96, I97), and the View projected it again
 *     through a domain Event;
 *   - an invalid snapshot is refused whole, and changes nothing;
 *   - the trace keeps `traceLimit` entries; the listeners receive them all.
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
import { Entity, type TEntityEvent, type TEntitySchema } from "@bonsai/entity";
import {
  Feature,
  type TFeatureCallbacks,
  type TFeatureContext,
  type TFeatureContract
} from "@bonsai/feature";
import { Foundation } from "@bonsai/foundation";
import type { TChannelToken, TTraceEntry } from "@bonsai/kernel";
import { Valibot as v } from "@bonsai/valibot";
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

type TCartState = { items: string[]; coupon: string | null };
/** The schema of the state of the cart: an empty item name is refused. */
const cartSchema = v.object({
  items: v.array(v.pipe(v.string(), v.minLength(1))),
  coupon: v.nullable(v.string())
});

/** The state of the cart. */
class CartEntity extends Entity<TCartState, "cart:addItem"> {
  protected defineInitialState(): TCartState {
    return { items: [], coupon: null };
  }
  override get schema(): TEntitySchema<TCartState> {
    return cartSchema;
  }
}
/** The Channel: add an item; `itemAdded`, `itemsChanged`; the count. */
type TCartChannel = {
  commands: { addItem: { name: string } };
  events: { itemAdded: { name: string }; itemsChanged: { count: number } };
  queries: { count: { params: null; result: number } };
};
/** What a handler of the Feature receives. */
type TCartContext = TFeatureContext<TCartChannel, CartEntity>;
/** Observations of the tests, outside the Entity. */
const seen = { changes: [] as Array<{ intent: string; keys: readonly string[] }> };

/** The cart: adds an item; says when the items change (I96); records each change for the tests. */
class CartFeature extends Feature<CartEntity, TCartChannel, "cart">
  implements TFeatureCallbacks<TCartChannel, CartEntity>
{
  static readonly channel: TChannelToken<TCartChannel, "cart"> = {
    namespace: "cart",
    events: ["itemAdded", "itemsChanged"]
  };
  get dependencies() {
    return {};
  }
  protected get Entity() {
    return CartEntity;
  }
  onAddItemCommand({ name }: { name: string }, context: TCartContext): void {
    context.mutate("cart:addItem", (draft) => {
      draft.items.push(name);
    });
    context.emit("itemAdded", { name });
  }
  /** I96: after any change of the items — a command, or a restoration — the domain says so. */
  onItemsEntityUpdated(
    _previous: unknown,
    next: string[],
    _patches: unknown,
    context: TCartContext
  ): void {
    context.emit("itemsChanged", { count: next.length });
  }
  onAnyEntityUpdated(event: TEntityEvent<TCartState>): void {
    seen.changes.push({ intent: event.intent, keys: event.changedKeys });
  }
  onCountQuery(): number {
    return this.entity.state.items.length;
  }
}

// ─── Interface ───────────────────────────────────────────────────────────────

const features = {
  cart: {
    feature: CartFeature,
    listens: ["itemAdded", "itemsChanged"] as const,
    triggers: ["addItem"] as const,
    queries: ["count"] as const
  }
} satisfies TFeatureContract;
type TFeatures = typeof features;
/** The count, the button that adds, and the one that adds an invalid item. */
const uiEvents = {
  count: ui<HTMLElement>()([]),
  add: ui<HTMLButtonElement>()(["click"]),
  bad: ui<HTMLButtonElement>()(["click"])
};
type TUiEvents = typeof uiEvents;
/** The selector of each key. */
const uiElements = { count: "[data-ui='count']", add: "[data-ui='add']", bad: "[data-ui='bad']" };
/** The contract of the View. */
type TCartContract = TViewContract<TFeatures, TUiEvents>;
/** The count, as a text. */
const countText: TProjectionTemplate<number, HTMLElement> = {
  create: (count) => document.createTextNode(String(count)),
  setup: (container) => container,
  project: (container, count) => {
    container.textContent = String(count);
  }
};
/** The count, projected from the Query. */
const cartTemplates = {
  count: bind<TCartContract>()({
    template: countText,
    query: "cart:count",
    params: null,
    on: ["cart:itemsChanged"]
  })
} as const;
type TCartTemplates = typeof cartTemplates;

/** The cart: shows the count, adds items. */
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
    return `<b data-ui="count"></b><button data-ui="add">Add</button><button data-ui="bad">Bad</button>`;
  }
  override get templates(): TViewTemplates<TCartContract> {
    return cartTemplates;
  }
  onAddClick(_fact: unknown, context: TFactContext<TCartContract>): void {
    context.trigger("cart:addItem", { name: "socks" });
  }
  onBadClick(_fact: unknown, context: TFactContext<TCartContract>): void {
    context.trigger("cart:addItem", { name: "" }); // the schema refuses an empty name
  }
  onCartItemAddedEvent(): void {}
}

/** The only View of the slot. */
const views = { cart: CartView };
type TViews = typeof views;
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
type TSlot = TComposerContract<{}, TViews>;
/** Always composes the cart. */
class ShopComposer extends Composer<TSlot> {
  get features() {
    return {};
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
// ─── Test harness ───────────────────────────────────────────────────────────
const start = (
  options: { devTools?: boolean; traceLimit?: number } = { devTools: true }
): Application<any> => {
  application = new Application({
    features: { cart: CartFeature },
    document,
    foundation: ShopFoundation,
    onTrace: null,
    ...options
  });
  application.start();
  return application;
};
const click = (key: string): void =>
  document.querySelector<HTMLElement>(`[data-ui='${key}']`)!.click();
const count = (): string => document.querySelector("[data-ui='count']")!.textContent ?? "";
const refusal = (run: () => unknown): string => {
  try {
    run();
  } catch (error) {
    return String(error);
  }
  return "";
};

describe("Gate strate 2c-2 — DevTools", () => {
  beforeEach(() => {
    resetDOM();
    document.body.innerHTML = `<div id="main"></div>`;
    seen.changes.length = 0;
  });
  afterEach(() => {
    application?.stop();
    application = null;
  });

  it("app.devTools exists only with the option devTools", () => {
    expect(start({}).devTools).toBeNull();
    application!.stop();
    expect(start().devTools).not.toBeNull();
  });

  it("the registry lists what the cart declares, and who listens to each Event in order", () => {
    const cart = start().devTools!.getChannelRegistry().find((channel) =>
      channel.namespace === "cart"
    );
    expect(cart).toEqual({
      namespace: "cart",
      owner: "cart",
      commands: ["addItem"],
      queries: ["count"],
      events: { itemAdded: ["CartView"], itemsChanged: ["CartView"] }
    });
  });

  it("the causal chain of a click gives its Command, its Events and their deliveries", () => {
    const devTools = start().devTools!;
    click("add");
    const command = application!.root!.trace.find((entry) =>
      entry.type === "delivered" && entry.kind === "command" && entry.name === "addItem"
    ) as Extract<TTraceEntry, { type: "delivered" }>;
    const chain = devTools.getCausalChain(command.context.parentId!);
    expect(
      chain.filter((entry) => entry.type === "delivered").map((entry) =>
        `${entry.kind} ${entry.name} → ${entry.to}`
      )
    )
      .toEqual(
        expect.arrayContaining([
          "command addItem → cart",
          "event itemAdded → CartView",
          "event itemsChanged → CartView"
        ])
      );
  });

  it("a refused item is found among the errors, by code", () => {
    const devTools = start().devTools!;
    click("bad");
    expect(devTools.getErrors("INVARIANT_VIOLATED")).toHaveLength(1);
    expect(devTools.getErrors("INVARIANT_VIOLATED")[0]!.owner).toBe("cart");
    expect(devTools.getErrors("UNKNOWN_TARGET")).toEqual([]);
    expect(count()).toBe("0");
  });

  it("a restored snapshot brings the Entity back, as a change the domain notifies (I96, I97)", () => {
    const devTools = start().devTools!;
    click("add");
    const snapshot = devTools.getSnapshot();
    expect(snapshot.entities["cart"]).toEqual({ items: ["socks"], coupon: null });
    click("add");
    click("add");
    expect(count()).toBe("3");
    seen.changes.length = 0;
    devTools.restoreSnapshot(snapshot);
    expect(devTools.getSnapshot().entities["cart"]).toEqual({ items: ["socks"], coupon: null });
    expect(seen.changes).toEqual([{ intent: "devtools:restore", keys: ["items"] }]);
    expect(count()).toBe("1");
  });

  it("an invalid snapshot is refused whole, and changes nothing", () => {
    const devTools = start().devTools!;
    click("add");
    expect(
      refusal(() => devTools.restoreSnapshot({ entities: { cart: { items: [""], coupon: null } } }))
    ).toMatch(
      /the snapshot cannot be restored: the state of "cart" breaks its Entity/
    );
    expect(refusal(() => devTools.restoreSnapshot({ entities: { kart: {} } }))).toMatch(
      /"kart" names no Entity of this root/
    );
    expect(devTools.getSnapshot().entities["cart"]).toEqual({ items: ["socks"], coupon: null });
    expect(seen.changes.map(({ intent }) => intent)).toEqual(["cart:addItem"]);
  });

  it("the trace keeps traceLimit entries; a listener receives them all until it leaves", () => {
    const app = start({ devTools: true, traceLimit: 3 });
    const received: TTraceEntry[] = [];
    const leave = app.devTools!.onTrace((entry) => received.push(entry));
    click("add");
    click("add");
    expect(app.root!.trace).toHaveLength(3);
    expect(received.length).toBeGreaterThan(3);
    leave();
    const before = received.length;
    click("add");
    expect(received).toHaveLength(before);
  });
});
