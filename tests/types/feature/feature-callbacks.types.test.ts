/**
 * Type tests — TListenCallbacks and UnionToIntersection (ADR-09, I92)
 *
 * These tests check that TypeScript enforces the exhaustive coverage
 * of the listen handlers through `TFeatureCallbacks<TChannel, TEntity, TDependencies>`,
 * whose `listens` are read in the dependencies of the Feature.
 *
 * Origin: POC-Q7-tlisten-callbacks.ts (at the root) — removed once the hypothesis Q7
 * was validated empirically (ADR-09 settled).
 *
 * Validated hypothesis (I92):
 *   With UnionToIntersection in TListenCallbacks, one gets the INTERSECTION
 *   of every handler object: `implements` requires the full coverage.
 *   A missing handler → TS2420. A wrong signature → TS2416.
 */

import type { TAnyEntity } from "@bonsai/entity";
import type {
  TCommandCallbacks,
  TFeatureCallbacks,
  TFeatureDependencies,
  TListenCallbacks,
  TQueryCallbacks
} from "@bonsai/feature";
import type { TChannelToken } from "@bonsai/kernel";
import { describe, it } from "@jest/globals";

// ─── Concrete Channel definitions ─────────────────────────────────────────

type TCartChannel = {
  commands: { addItem: { id: string } };
  events: { itemAdded: { id: string }; itemRemoved: { id: string } };
  queries: { total: { params: null; result: number } };
};

type TWishlistChannel = {
  commands: { addToWishlist: { sku: string } };
  events: { productSaved: { sku: string } };
  queries: Record<never, never>;
};

const cartListenerDependencies = {
  listens: [
    null as unknown as TChannelToken<TCartChannel, "cart">,
    null as unknown as TChannelToken<TWishlistChannel, "wishlist">
  ]
} as const satisfies TFeatureDependencies;
type TCartListenerDependencies = typeof cartListenerDependencies;

type AssertTrue<TCondition extends true> = TCondition;

// ─── Tests ────────────────────────────────────────────────────────────────

describe("TFeatureCallbacks — I92 (ADR-09)", () => {
  it("TListenCallbacks produces an intersection (every key required)", () => {
    type TFixed = TListenCallbacks<TCartChannel, TAnyEntity, TCartListenerDependencies>;
    type FixedKeys = keyof TFixed;
    type _1 = AssertTrue<
      "onCartItemAddedEvent" extends FixedKeys ? true : false
    >;
    type _2 = AssertTrue<
      "onCartItemRemovedEvent" extends FixedKeys ? true : false
    >;
    type _3 = AssertTrue<
      "onWishlistProductSavedEvent" extends FixedKeys ? true : false
    >;
    void (null as unknown as _1);
    void (null as unknown as _2);
    void (null as unknown as _3);
  });

  it("TCommandCallbacks derives the Command handlers", () => {
    type TCartCommands = TCommandCallbacks<TCartChannel>;
    type _1 = AssertTrue<
      "onAddItemCommand" extends keyof TCartCommands ? true : false
    >;
    void (null as unknown as _1);
  });

  it("TQueryCallbacks derives the Query handlers (repliers)", () => {
    type TCartRequests = TQueryCallbacks<TCartChannel>;
    type _1 = AssertTrue<
      "onTotalQuery" extends keyof TCartRequests ? true : false
    >;
    void (null as unknown as _1);
  });

  it("TFeatureCallbacks = Command + Query + Listen (full coverage)", () => {
    type TFull = TFeatureCallbacks<TCartChannel, TAnyEntity, TCartListenerDependencies>;
    type Keys = keyof TFull;
    type _1 = AssertTrue<"onAddItemCommand" extends Keys ? true : false>;
    type _2 = AssertTrue<"onTotalQuery" extends Keys ? true : false>;
    type _3 = AssertTrue<"onCartItemAddedEvent" extends Keys ? true : false>;
    type _4 = AssertTrue<"onCartItemRemovedEvent" extends Keys ? true : false>;
    type _5 = AssertTrue<
      "onWishlistProductSavedEvent" extends Keys ? true : false
    >;
    void (null as unknown as _1);
    void (null as unknown as _2);
    void (null as unknown as _3);
    void (null as unknown as _4);
    void (null as unknown as _5);
  });

  it("a class missing a listen handler → @ts-expect-error TS2420 (I92)", () => {
    type TFixed = TListenCallbacks<TCartChannel, TAnyEntity, TCartListenerDependencies>;
    // @ts-expect-error TS2420 — onWishlistProductSavedEvent is missing
    class IncompleteListenerFeature implements TFixed {
      onCartItemAddedEvent(_payload: { id: string }): void {}
      onCartItemRemovedEvent(_payload: { id: string }): void {}
    }
    void IncompleteListenerFeature;
  });

  it("a complete class implements TListenCallbacks without an error (I92)", () => {
    type TFixed = TListenCallbacks<TCartChannel, TAnyEntity, TCartListenerDependencies>;
    class CompleteListenerFeature implements TFixed {
      onCartItemAddedEvent(_payload: { id: string }): void {}
      onCartItemRemovedEvent(_payload: { id: string }): void {}
      onWishlistProductSavedEvent(_payload: { sku: string }): void {}
    }
    void CompleteListenerFeature;
  });

  it("a class missing a Command handler → @ts-expect-error TS2420 (I92)", () => {
    type TFull = TFeatureCallbacks<TCartChannel, TAnyEntity, TCartListenerDependencies>;
    // @ts-expect-error TS2420 — onAddItemCommand is missing
    class MissingCommandFeature implements TFull {
      onTotalQuery(_params: null): number {
        return 0;
      }
      onCartItemAddedEvent(_payload: { id: string }): void {}
      onCartItemRemovedEvent(_payload: { id: string }): void {}
      onWishlistProductSavedEvent(_payload: { sku: string }): void {}
    }
    void MissingCommandFeature;
  });
});
