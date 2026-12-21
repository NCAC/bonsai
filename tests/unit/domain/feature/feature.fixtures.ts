/** Fixtures shared by the tests of tests/unit/domain/feature/. */
import { Entity } from "@bonsai/entity";
import {
  Feature,
  type TFeatureCallbacks,
  type TFeatureContext,
  type TFeatureQueryContext
} from "@bonsai/feature";
import type { TChannelToken } from "@bonsai/kernel";

// ─── Fixtures ──────────────────────────────────────────────────────────────

export type TItem = { productId: string; quantity: number; price: number };
export type TCartState = { items: TItem[]; total: number };

export class CartEntity extends Entity<TCartState, "cart:addItem"> {
  protected defineInitialState(): TCartState {
    return { items: [], total: 0 };
  }
  get query() {
    return {
      total: () => this.state.total,
      getItems: () => this.state.items
    };
  }
}

export type TPricingState = { prices: Record<string, number> };

export class PricingEntity extends Entity<TPricingState, never> {
  protected defineInitialState(): TPricingState {
    return { prices: { "prod-1": 9.99, "prod-2": 19.99 } };
  }
  get query() {
    return { getItemPrice: (id: string) => this.state.prices[id] ?? null };
  }
}

export type TCartChannel = {
  commands: {
    addItem: TItem;
    emitUndeclared: null;
    askPricingOnCommand: { productId: string };
  };
  events: { itemAdded: { item: TItem }; priced: { price: number | null } };
  queries: {
    total: { params: null; result: number };
    getItems: { params: null; result: TItem[] };
  };
};

export type TPricingChannel = {
  commands: Record<never, never>;
  events: Record<never, never>;
  queries: { getItemPrice: { params: { productId: string }; result: number | null } };
};

export const PRICING: TChannelToken<TPricingChannel, "pricing"> = { namespace: "pricing" };
export const noListens = [] as const;

export class PricingFeature extends Feature<PricingEntity, TPricingChannel, "pricing">
  implements TFeatureCallbacks<TPricingChannel, typeof noListens, PricingEntity>
{
  static readonly channel: TChannelToken<TPricingChannel, "pricing"> = { namespace: "pricing" };
  get listens() {
    return noListens;
  }
  get queries() {
    return [] as const;
  }
  protected get Entity() {
    return PricingEntity;
  }
  onInit(): void {
    PricingFeature.started.push("pricing");
  }
  static started: string[] = [];

  onGetItemPriceQuery(
    params: { productId: string },
    _context: TFeatureQueryContext
  ): number | null {
    return this.entity.query.getItemPrice(params.productId);
  }
}

export class CartFeature extends Feature<CartEntity, TCartChannel, "cart">
  implements TFeatureCallbacks<TCartChannel, typeof noListens, CartEntity>
{
  static readonly channel: TChannelToken<TCartChannel, "cart"> = {
    namespace: "cart",
    events: ["itemAdded", "priced"]
  };
  get listens() {
    return noListens;
  }
  get queries() {
    return [PRICING] as const;
  }
  get dependsOn(): readonly TChannelToken<TPricingChannel, "pricing">[] {
    return [PRICING];
  }
  protected get Entity() {
    return CartEntity;
  }

  onInit(context: TFeatureContext<TCartChannel, CartEntity>): void {
    // C.1 — the Feature queried at initialisation is already ready.
    PricingFeature.started.push(`cart saw ${
      String(context.query(
        PRICING,
        "getItemPrice",
        { productId: "prod-1" }
      ))
    }`);
  }

  onAddItemCommand(payload: TItem, context: TFeatureContext<TCartChannel, CartEntity>): void {
    context.mutate("cart:addItem", (draft) => {
      draft.items.push(payload);
      draft.total += payload.price * payload.quantity;
    });
    context.emit("itemAdded", { item: payload });
  }

  onEmitUndeclaredCommand(
    _payload: null,
    context: TFeatureContext<TCartChannel, CartEntity>
  ): void {
    // "priced" is declared by the token; this one is not.
    (context as unknown as { emit(event: string, payload: unknown): void }).emit("secret", {});
  }

  onAskPricingOnCommandCommand(
    payload: { productId: string },
    context: TFeatureContext<TCartChannel, CartEntity>
  ): void {
    context.emit("priced", {
      price: context.query(
        PRICING,
        "getItemPrice",
        payload
      )
    });
  }

  onTotalQuery(_params: null, _context: TFeatureQueryContext): number {
    return this.entity.query.total();
  }
  onGetItemsQuery(_params: null, _context: TFeatureQueryContext): TItem[] {
    return this.entity.query.getItems();
  }
}

export type TListenerChannel = {
  commands: Record<never, never>;
  events: Record<never, never>;
  queries: { lastEvent: { params: null; result: string | null } };
};
export type TListenerState = { lastEvent: string | null };

export class ListenerEntity extends Entity<TListenerState, "listener:recordEvent"> {
  protected defineInitialState(): TListenerState {
    return { lastEvent: null };
  }
}

export const listenerListens = [CartFeature.channel] as const;

export class ListenerFeature extends Feature<ListenerEntity, TListenerChannel, "listener"> {
  static readonly channel: TChannelToken<TListenerChannel, "listener"> = { namespace: "listener" };
  get listens() {
    return listenerListens;
  }
  get queries() {
    return [] as const;
  }
  protected get Entity() {
    return ListenerEntity;
  }

  // I48 — on{Channel}{EventName}Event
  onCartItemAddedEvent(
    _payload: { item: unknown },
    context: TFeatureContext<TListenerChannel, ListenerEntity>
  ): void {
    context.mutate("listener:recordEvent", (draft) => {
      draft.lastEvent = "itemAdded";
    });
  }
  onLastEventQuery(): string | null {
    return this.entity.state.lastEvent;
  }
}

export const features = { pricing: PricingFeature, cart: CartFeature, listener: ListenerFeature };
export const item = (index: number): TItem => ({
  productId: `p${index}`,
  quantity: 1,
  price: 10 * index
});

// ─── Tests ─────────────────────────────────────────────────────────────────
