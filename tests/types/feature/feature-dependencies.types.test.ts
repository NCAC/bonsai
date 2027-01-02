/**
 * Type tests — declared dependencies of a Feature (P2, D16, I14, I16, I17, I79, I93, C.1).
 *
 * Each `@ts-expect-error` locks a rejection. If the typing is loosened, the
 * compiler reports "Unused '@ts-expect-error' directive" and the regression is
 * caught.
 *
 * Covers:
 *   - `context.query` accepts only the tokens declared in `queries` (TS2345);
 *   - a Feature without dependencies queries nothing;
 *   - a handler annotated with a context wider than the declared dependencies
 *     is refused by `implements TFeatureCallbacks` (TS2416), despite the
 *     bivariance of method parameters;
 *   - `get dependencies()` returns exactly the fourth type parameter (TS2416);
 *   - a `dependsOn` token missing from `queries` fails to compile (TS2344);
 *   - `satisfies TFeatureDependencies` refuses an unknown key (TS2353).
 *
 * @jest-environment node
 */

import { Entity } from "@bonsai/entity";
import {
  Feature,
  type TFeatureCallbacks,
  type TFeatureContext,
  type TFeatureDependencies,
  type TFeatureQueryContext
} from "@bonsai/feature";
import type { TChannelToken } from "@bonsai/kernel";
import { describe, it } from "@jest/globals";

// ─── Fixtures ────────────────────────────────────────────────────────────────

type TCounterState = { count: number };

class CounterEntity extends Entity<TCounterState, never> {
  protected defineInitialState(): TCounterState {
    return { count: 0 };
  }
}

type TCatalogChannel = {
  readonly commands: Record<string, never>;
  readonly events: { productsChanged: null };
  readonly queries: { price: { params: { id: string }; result: number } };
};

type TStockChannel = {
  readonly commands: Record<string, never>;
  readonly events: Record<string, never>;
  readonly queries: { level: { params: { id: string }; result: number } };
};

type TCartChannel = {
  readonly commands: { addItem: { id: string } };
  readonly events: Record<string, never>;
  readonly queries: { total: { params: null; result: number } };
};

const catalogToken = { namespace: "catalog" } as TChannelToken<TCatalogChannel, "catalog">;
const stockToken = { namespace: "stock" } as TChannelToken<TStockChannel, "stock">;

const cartFeatureDependencies = {
  listens: [catalogToken],
  queries: [catalogToken],
  dependsOn: [catalogToken]
} as const satisfies TFeatureDependencies;

type TCartFeatureDependencies = typeof cartFeatureDependencies;
type TCartFeatureContext = TFeatureContext<TCartChannel, CounterEntity, TCartFeatureDependencies>;

class CartFeature extends Feature<CounterEntity, TCartChannel, "cart", TCartFeatureDependencies>
  implements TFeatureCallbacks<TCartChannel, CounterEntity, TCartFeatureDependencies>
{
  static readonly channel: TChannelToken<TCartChannel, "cart"> = { namespace: "cart" };
  get dependencies() {
    return cartFeatureDependencies;
  }
  protected get Entity() {
    return CounterEntity;
  }
  onAddItemCommand(payload: { id: string }, context: TCartFeatureContext): void {
    const price: number = context.query(
      catalogToken,
      "price",
      { id: payload.id }
    );
    void price;
  }
  onCatalogProductsChangedEvent(_payload: null, _context: TCartFeatureContext): void {}
  onTotalQuery(_params: null, _context: TFeatureQueryContext<TCartFeatureDependencies>): number {
    return 0;
  }
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe("Declared dependencies of a Feature (P2, I17)", () => {
  it("query accepts a declared token and types its result", () => {
    const query = (context: TCartFeatureContext): number =>
      context.query(
        catalogToken,
        "price",
        { id: "p1" }
      );
    void query;
    void CartFeature;
  });

  it("query refuses a token absent from queries (TS2345)", () => {
    const query = (context: TCartFeatureContext): number =>
      context.query(
        // @ts-expect-error TS2345 — "stock" is not declared in queries
        stockToken,
        "level",
        { id: "p1" }
      );
    void query;
  });

  it("the read context of a Query handler is restricted the same way (TS2345)", () => {
    const query = (context: TFeatureQueryContext<TCartFeatureDependencies>): number =>
      context.query(
        // @ts-expect-error TS2345 — "stock" is not declared in queries
        stockToken,
        "level",
        { id: "p1" }
      );
    void query;
  });

  it("query refuses a name absent from the queried Channel (TS2345)", () => {
    const query = (context: TCartFeatureContext): unknown =>
      context.query(
        catalogToken,
        // @ts-expect-error TS2345 — "level" is not a Query of "catalog"
        "level",
        { id: "p1" }
      );
    void query;
  });

  it("a Feature without dependencies queries nothing (TS2345)", () => {
    const query = (context: TFeatureContext<TCartChannel, CounterEntity>): unknown =>
      context.query(
        // @ts-expect-error TS2345 — no Channel declared
        catalogToken,
        "price",
        { id: "p1" }
      );
    void query;
  });

  it("implements refuses a handler annotated with wider dependencies (TS2416)", () => {
    const widerDependencies = {
      listens: [catalogToken],
      queries: [catalogToken, stockToken]
    } as const satisfies TFeatureDependencies;
    type TWiderDependencies = typeof widerDependencies;
    type TWiderContext = TFeatureContext<TCartChannel, CounterEntity, TWiderDependencies>;

    abstract class LyingFeature
      extends Feature<CounterEntity, TCartChannel, "cart", TCartFeatureDependencies>
      implements TFeatureCallbacks<TCartChannel, CounterEntity, TCartFeatureDependencies>
    {
      // @ts-expect-error TS2416 — the context declares "stock", the Feature does not
      onAddItemCommand(_payload: { id: string }, context: TWiderContext): void {
        context.query(
          stockToken,
          "level",
          { id: "p1" }
        );
      }
      onCatalogProductsChangedEvent(_payload: null, _context: TCartFeatureContext): void {}
      onTotalQuery(
        _params: null,
        _context: TFeatureQueryContext<TCartFeatureDependencies>
      ): number {
        return 0;
      }
    }
    void LyingFeature;
  });

  it("implements refuses a handler annotated without dependencies (TS2416)", () => {
    abstract class UndeclaredFeature
      extends Feature<CounterEntity, TCartChannel, "cart", TCartFeatureDependencies>
      implements TFeatureCallbacks<TCartChannel, CounterEntity, TCartFeatureDependencies>
    {
      // @ts-expect-error TS2416 — the context omits the declared dependencies
      onAddItemCommand(_payload: { id: string }, _context: TFeatureContext<TCartChannel>): void {}
      onCatalogProductsChangedEvent(_payload: null, _context: TCartFeatureContext): void {}
      onTotalQuery(
        _params: null,
        _context: TFeatureQueryContext<TCartFeatureDependencies>
      ): number {
        return 0;
      }
    }
    void UndeclaredFeature;
  });

  it("get dependencies() must return the declared dependencies (TS2416)", () => {
    abstract class DivergentFeature
      extends Feature<CounterEntity, TCartChannel, "cart", TCartFeatureDependencies>
    {
      // @ts-expect-error TS2416 — "stock" is queried but not declared in the type parameter
      get dependencies() {
        return { listens: [catalogToken], queries: [catalogToken, stockToken] } as const;
      }
    }
    void DivergentFeature;
  });

  it("a startup dependency must be queried (TS2344)", () => {
    const dependencies = {
      queries: [catalogToken],
      dependsOn: [stockToken]
    } as const satisfies TFeatureDependencies;
    type TDependencies = typeof dependencies;

    abstract class StartupFeature extends // @ts-expect-error TS2344 — "stock" is in dependsOn but not in queries
    Feature<CounterEntity, TCartChannel, "cart", TDependencies> {}
    void StartupFeature;
  });

  it("satisfies TFeatureDependencies refuses an unknown key (TS2353)", () => {
    const dependencies = {
      // @ts-expect-error TS2353 — misspelt key
      querys: [catalogToken]
    } as const satisfies TFeatureDependencies;
    void dependencies;
  });
});
