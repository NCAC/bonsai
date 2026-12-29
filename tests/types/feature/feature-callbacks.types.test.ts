/**
 * Tests de type — TListenCallbacks + UnionToIntersection (ADR-09, I92)
 *
 * Ces tests vérifient que TypeScript enforce correctement la couverture
 * exhaustive des handlers de listen via `TFeatureCallbacks<TChannel, TEntity, TDependencies>`,
 * dont les `listens` sont lus dans les dépendances de la Feature.
 *
 * Origine : POC-Q7-tlisten-callbacks.ts (racine) — supprimé après validation
 * empirique de l'hypothèse Q7 (ADR-09 résolu).
 *
 * Hypothèse validée (I92) :
 *   Avec UnionToIntersection dans TListenCallbacks, on obtient l'INTERSECTION
 *   de tous les objets handler → `implements` impose la couverture complète.
 *   Handler absent → TS2420. Signature incorrecte → TS2416.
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

// ─── ChannelDef concrets ──────────────────────────────────────────────────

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
  it("TListenCallbacks produit une intersection (toutes clés requises)", () => {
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

  it("TCommandCallbacks dérive les handlers Command", () => {
    type TCartCommands = TCommandCallbacks<TCartChannel>;
    type _1 = AssertTrue<
      "onAddItemCommand" extends keyof TCartCommands ? true : false
    >;
    void (null as unknown as _1);
  });

  it("TQueryCallbacks dérive les handlers Request (repliers)", () => {
    type TCartRequests = TQueryCallbacks<TCartChannel>;
    type _1 = AssertTrue<
      "onTotalQuery" extends keyof TCartRequests ? true : false
    >;
    void (null as unknown as _1);
  });

  it("TFeatureCallbacks = Command + Request + Listen (couverture totale)", () => {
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

  it("classe avec handler listen manquant → @ts-expect-error TS2420 (I92)", () => {
    type TFixed = TListenCallbacks<TCartChannel, TAnyEntity, TCartListenerDependencies>;
    // @ts-expect-error TS2420 — manque onWishlistProductSavedEvent
    class IncompleteListenerFeature implements TFixed {
      onCartItemAddedEvent(_payload: { id: string }): void {}
      onCartItemRemovedEvent(_payload: { id: string }): void {}
    }
    void IncompleteListenerFeature;
  });

  it("classe complète implements TListenCallbacks sans erreur (I92)", () => {
    type TFixed = TListenCallbacks<TCartChannel, TAnyEntity, TCartListenerDependencies>;
    class CompleteListenerFeature implements TFixed {
      onCartItemAddedEvent(_payload: { id: string }): void {}
      onCartItemRemovedEvent(_payload: { id: string }): void {}
      onWishlistProductSavedEvent(_payload: { sku: string }): void {}
    }
    void CompleteListenerFeature;
  });

  it("classe avec handler Command manquant → @ts-expect-error TS2420 (I92)", () => {
    type TFull = TFeatureCallbacks<TCartChannel, TAnyEntity, TCartListenerDependencies>;
    // @ts-expect-error TS2420 — manque onAddItemCommand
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
