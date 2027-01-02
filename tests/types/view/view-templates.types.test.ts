/**
 * Type tests — template bindings of a View (strate 1c, lot 2, ADR-26)
 *
 * These tests do not run anything: a `@ts-expect-error` that no longer fires
 * fails `pnpm tsc:check:tests` ("Unused '@ts-expect-error' directive").
 *
 * Covers:
 *   - `bind<TContract>()`: `query` is a declared Query, `on` a non-empty list of
 *     listened Events, `params` typed by the Query, `select` receives the
 *     result of the Query and the template receives the output of `select`.
 *   - I82 amended: with `TViewCallbacks<TContract, typeof templates>`, the handler
 *     of an Event cited in an `on` is optional; the others stay required.
 *   - `TViewTemplates`: keys are UI keys, or `root` alone.
 *
 * @jest-environment node
 */

import type { TFeatureContract } from "@bonsai/feature";
import { type TChannelToken } from "@bonsai/kernel";
import {
  bind,
  type TProjectionTemplate,
  type TUIContract,
  type TUIElements,
  type TViewCallbacks,
  type TViewContract,
  type TViewTemplates,
  ui,
  View
} from "@bonsai/view";
import { describe, it } from "@jest/globals";

type TItem = { id: string; quantity: number };
type TCartChannel = {
  readonly commands: { addItem: TItem };
  readonly events: { itemAdded: { id: string }; itemRemoved: { id: string }; cleared: null };
  readonly queries: {
    items: { params: null; result: readonly TItem[] };
    price: { params: { id: string }; result: number };
  };
};
class CartFeature {
  static readonly channel: TChannelToken<TCartChannel, "cart"> = { namespace: "cart" };
}

const features = {
  cart: {
    feature: CartFeature,
    listens: ["itemAdded", "itemRemoved", "cleared"] as const,
    triggers: [] as const,
    queries: ["items", "price"] as const
  }
} satisfies TFeatureContract;
type TFeatures = typeof features;
const uiEvents = {
  list: ui<HTMLElement>()([]),
  price: ui<HTMLElement>()([])
} satisfies TUIContract;
type TUiEvents = typeof uiEvents;
const uiElements = { list: "ul", price: "b" } satisfies TUIElements<TUiEvents>;
/** Created with an `id`: a `params` function of a binding reads it, typed. */
type TSlotContract = TViewContract<TFeatures, TUiEvents, { readonly id: string }>;

/** A template typed by its data; never run here. */
const template = <TData>(): TProjectionTemplate<TData> => ({
  create: () => ({}) as Node,
  setup: () => null,
  project: () => {}
});
const IdsTemplate = template<readonly string[]>();
const ItemsTemplate = template<readonly TItem[]>();
const PriceTemplate = template<number>();

// ─── bind<TContract>() ─────────────────────────────────────────────────────────────

const _ok_select = bind<TSlotContract>()({
  template: IdsTemplate,
  query: "cart:items",
  params: null,
  on: ["cart:itemAdded", "cart:itemRemoved"],
  select: (items) => items.map((item) => item.id) // items: readonly TItem[]
});

const _ok_identity = bind<TSlotContract>()({
  template: ItemsTemplate,
  query: "cart:items",
  params: null,
  on: ["cart:itemAdded"]
});

const _ok_params_function = bind<TSlotContract>()({
  template: PriceTemplate,
  query: "cart:price",
  params: (viewParams) => ({ id: viewParams.id }),
  on: ["cart:itemAdded"]
});

const _ko_query = bind<TSlotContract>()({
  template: ItemsTemplate,
  // @ts-expect-error — undeclared Query
  query: "cart:total",
  on: ["cart:itemAdded"]
});

const _ko_on = bind<TSlotContract>()({
  template: ItemsTemplate,
  query: "cart:items",
  // @ts-expect-error — an Event that is not listened to
  on: ["cart:itemMoved"]
});

const _ko_on_empty = bind<TSlotContract>()({
  template: ItemsTemplate,
  query: "cart:items",
  // @ts-expect-error — `on` cannot be empty
  on: []
});

const _ko_params = bind<TSlotContract>()({
  template: PriceTemplate,
  query: "cart:price",
  // @ts-expect-error — params typed by the Query
  params: { sku: "x" },
  on: ["cart:itemAdded"]
});

// @ts-expect-error — the template receives the output of `select`: readonly TItem[] here, not a number
const _ko_template = bind<TSlotContract>()({
  template: ItemsTemplate,
  query: "cart:items",
  on: ["cart:itemAdded"],
  select: (items) => items.length
});

// @ts-expect-error — without select, the template receives the result of the Query: readonly TItem[], not number
const _ko_no_select = bind<TSlotContract>()({
  template: PriceTemplate,
  query: "cart:items",
  on: ["cart:itemAdded"]
});

// ─── TViewTemplates ─────────────────────────────────────────────────────────

const _keys_ok: TViewTemplates<TSlotContract> = { list: _ok_select, price: _ok_params_function };
const _root_ok: TViewTemplates<TSlotContract> = { root: _ok_identity };
// @ts-expect-error — a key that is not a UI key
const _keys_ko: TViewTemplates<TSlotContract> = { header: _ok_identity };

// ─── I82 amended ─────────────────────────────────────────────────────────────

const templates = { list: _ok_select } as const;
type TTemplates = typeof templates; // cites cart:itemAdded and cart:itemRemoved

class TemplatedView extends View<TSlotContract>
  implements TViewCallbacks<TSlotContract, TTemplates>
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
  override get templates() {
    return templates;
  }
  onCartClearedEvent(): void {} // required: cited in no `on`
}

// @ts-expect-error — onCartClearedEvent missing: "cleared" re-runs no binding
class MissingHandlerView extends View<TSlotContract>
  implements TViewCallbacks<TSlotContract, TTemplates>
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
  override get templates() {
    return templates;
  }
}

class OptionalHandlerView extends View<TSlotContract>
  implements TViewCallbacks<TSlotContract, TTemplates>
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
  override get templates() {
    return templates;
  }
  onCartClearedEvent(): void {}
  // Optional, but still typed when present.
  onCartItemAddedEvent(_payload: { id: string }): void {}
}

class BadOptionalHandlerView extends View<TSlotContract>
  implements TViewCallbacks<TSlotContract, TTemplates>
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
  override get templates() {
    return templates;
  }
  onCartClearedEvent(): void {}
  // @ts-expect-error — optional handler with a wrong payload
  onCartItemAddedEvent(_payload: { sku: number }): void {}
}

describe("View template bindings — compile-time (ADR-26)", () => {
  it("bind, TViewTemplates and the amended I82 hold at the type level", () => {
    void [
      _ok_select,
      _ok_identity,
      _ok_params_function,
      _ko_query,
      _ko_on,
      _ko_on_empty,
      _ko_params,
      _ko_template,
      _ko_no_select
    ];
    void [_keys_ok, _root_ok, _keys_ko];
    void [TemplatedView, MissingHandlerView, OptionalHandlerView, BadOptionalHandlerView];
  });
});
