/**
 * Fixture — CartFeature, CartEntity, CartView, MainComposer, AppFoundation
 *
 * Minimal "cart" domain on the kernel contract (ADR-09, ADR-14, ADR-20).
 * Used by the E2E gate (see strate-0.cart-round-trip.test.ts).
 *
 * Full flow:
 *   click on @addButton, admitted as a fact of the View's part
 *     => CartView.onAddButtonClick(fact, context) => context.trigger("cart:addItem", payload)
 *     => (deferred, G5) CartFeature.onAddItemCommand(payload, context)
 *     => context.mutate("cart:addItem", recipe) ; context.emit("itemAdded", { item })
 *     => (deferred) CartView.onCartItemAddedEvent(payload, context)
 *     => this.getUI("itemCount").text(...)  // N1 projection, engaged after validation (C.3)
 */

import {
  Composer,
  type TComposeContext,
  type TComposerContract,
  type TComposition
} from "@bonsai/composer";
import { Entity } from "@bonsai/entity";
import {
  Feature,
  type TFeatureCallbacks,
  type TFeatureContext,
  type TFeatureContract,
  type TFeatureDependencies,
  type TFeatureQueryContext
} from "@bonsai/feature";
import { Foundation } from "@bonsai/foundation";
import { type TChannelToken } from "@bonsai/kernel";
import {
  type TEventContext,
  type TFact,
  type TFactContext,
  type TUIContract,
  type TUIElements,
  type TViewCallbacks,
  type TViewContract,
  ui,
  View
} from "@bonsai/view";

// ─── Types ──────────────────────────────────────────────────────────────────

export type TCartItem = {
  productId: string;
  quantity: number;
  price: number;
};

export type TCartState = {
  items: TCartItem[];
  total: number;
};

// ─── Entity ─────────────────────────────────────────────────────────────────

export class CartEntity extends Entity<TCartState, "cart:addItem"> {
  protected defineInitialState(): TCartState {
    return { items: [], total: 0 };
  }

  get query() {
    return {
      total: () => this.state.total,
      itemCount: () => this.state.items.length
    };
  }
}

// ─── Channel definition (ADR-14 — I74: in the same file as the Feature) ────

export type TCartChannel = {
  commands: {
    addItem: TCartItem;
  };
  events: {
    itemAdded: { item: TCartItem };
  };
  queries: {
    itemCount: { params: null; result: number };
    total: { params: null; result: number };
  };
};

const cartFeatureDependencies = {} as const satisfies TFeatureDependencies;

type TCartFeatureDependencies = typeof cartFeatureDependencies;

// ─── Feature ────────────────────────────────────────────────────────────────

/**
 * CartFeature — `TSelfNamespace = "cart"` ties the class to the key of the
 * application manifest (ADR-08 — I72). No `static namespace` any more.
 */
export class CartFeature extends Feature<CartEntity, TCartChannel, "cart", TCartFeatureDependencies>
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

  // C2 — Command handler auto-discovered (I48)
  onAddItemCommand(payload: TCartItem, context: TFeatureContext<TCartChannel, CartEntity>): void {
    context.mutate("cart:addItem", (draft) => {
      draft.items.push(payload);
      draft.total += payload.price * payload.quantity;
    });
    // C1 — emit on own Channel
    context.emit("itemAdded", { item: payload });
  }

  // C4 — Reply auto-discovered
  onItemCountQuery(_params: null, _context: TFeatureQueryContext): number {
    return this.entity.query.itemCount();
  }

  onTotalQuery(_params: null, _context: TFeatureQueryContext): number {
    return this.entity.query.total();
  }
}

// ─── View (ADR-14 — the modular pattern) ──────────────────────────────────

// Step 1 — the Feature contract (grouped by Feature)
const cartViewFeatures = {
  cart: {
    feature: CartFeature,
    listens: ["itemAdded"] as const,
    triggers: ["addItem"] as const,
    queries: ["itemCount", "total"] as const
  }
} satisfies TFeatureContract;
type TCartViewFeatures = typeof cartViewFeatures;

// Step 2 — the UI contract (DOM events and a phantom TElement)
const cartViewUiEvents = {
  itemCount: ui<HTMLElement>()([]),
  total: ui<HTMLElement>()([]),
  addButton: ui<HTMLButtonElement>()(["click"]),
  emptyMessage: ui<HTMLElement>()([])
} satisfies TUIContract;
type TCartViewUiEvents = typeof cartViewUiEvents;

// Step 3 — the CSS selectors (overridable, ADR-21)
const cartViewUiElements = {
  itemCount: "[data-ui='itemCount']",
  total: "[data-ui='total']",
  addButton: "[data-ui='addButton']",
  emptyMessage: "[data-ui='emptyMessage']"
} satisfies TUIElements<TCartViewUiEvents>;

// Step 4 — the composed type
type TCartViewContract = TViewContract<
  TCartViewFeatures,
  TCartViewUiEvents
>;

// Step 5 — the class (one generic, one implements)
export class CartView extends View<TCartViewContract> implements TViewCallbacks<TCartViewContract> {
  get features() {
    return cartViewFeatures;
  }
  get uiEvents() {
    return cartViewUiEvents;
  }
  get uiElements() {
    return cartViewUiElements;
  }

  // The static markup of the part that the Composer attributes.
  get markup() {
    return (
      `<span data-ui="itemCount">0</span>` +
      `<span data-ui="total">0.00</span>` +
      `<button data-ui="addButton">Add Item</button>` +
      `<div data-ui="emptyMessage">Cart is empty</div>`
    );
  }

  // I48 UI — a fact of the host admitted in the part (events: ["click"] on addButton)
  onAddButtonClick(_fact: TFact, context: TFactContext<TCartViewContract>): void {
    context.trigger("cart:addItem", { productId: "prod", quantity: 1, price: 9.99 });
  }

  // I48 channel — the View projects what the Feature decided; it holds no state
  onCartItemAddedEvent(
    _payload: { item: TCartItem },
    context: TEventContext<TCartViewContract>
  ): void {
    this.getUI("itemCount").text(String(context.query("cart:itemCount", null)));
    this.getUI("total").text(context.query("cart:total", null).toFixed(2));
    this.getUI("emptyMessage").visible(false);
  }
}

// ─── Composer ───────────────────────────────────────────────────────────────

const mainComposerFeatures = {
  cart: {
    feature: CartFeature,
    listens: [] as const,
    queries: [] as const
  }
};
type TMainComposerFeatures = typeof mainComposerFeatures;

const mainComposerViews = { cart: CartView };
type TMainComposerViews = typeof mainComposerViews;

type TMainComposerContract = TComposerContract<
  TMainComposerFeatures,
  TMainComposerViews
>;

export class MainComposer extends Composer<TMainComposerContract> {
  get features() {
    return mainComposerFeatures;
  }
  get views() {
    return mainComposerViews;
  }

  resolve(_context: TComposeContext<TMainComposerContract>): TComposition<TMainComposerContract> {
    return [{ view: "cart", key: "cart" }];
  }
}

// ─── Foundation ─────────────────────────────────────────────────────────────

export class AppFoundation extends Foundation {
  // ADR-20 — an existing slot of the anchor, and the Composer that fills it.
  get composers() {
    return {
      main: { slot: "[data-region='main']", composer: MainComposer }
    } as const;
  }
}
