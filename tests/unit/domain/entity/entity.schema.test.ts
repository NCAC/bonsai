/**
 * Tests — schema of an Entity, a shape invariant (ADR-11)
 *
 * Covers:
 *   A4.a — the schema is verified at the end of the unit, not after each
 *          mutation: a shape broken then repaired in the same unit is accepted
 *   G7   — a violation fails the unit and restores the state
 *   I63  — the schema validates and never transforms (the compile-time part is
 *          in tests/types/strate-0/entity-schema.types.test.ts)
 *
 * The schema is a real Valibot schema: the kernel only sees the Standard
 * Schema interface (`~standard.validate`).
 */

import { Entity, type TEntitySchema } from "@bonsai/entity";
import { Feature, type TFeatureContext, type TFeatureQueryContext } from "@bonsai/feature";
import { InvariantError, StartupError, type TChannelToken } from "@bonsai/kernel";
import { Valibot as v } from "@bonsai/valibot";
import { describe, expect, it } from "@jest/globals";
import { drive } from "../../../helpers/drive";

type TCartState = { items: { id: string; quantity: number }[]; total: number };

const cartSchema = v.object({
  items: v.array(v.object({ id: v.string(), quantity: v.pipe(v.number(), v.minValue(1)) })),
  total: v.pipe(v.number(), v.minValue(0))
});

/** Observations made by the tests, outside the Entity (no mutable field in a component, A0.c). */
const scenario: { initial: TCartState; checked: string[] } = {
  initial: { items: [], total: 0 },
  checked: []
};

class CartEntity
  extends Entity<TCartState, "cart:addItem" | "cart:breakAndRepair" | "cart:breakTotal">
{
  protected defineInitialState(): TCartState {
    return JSON.parse(JSON.stringify(scenario.initial)) as TCartState;
  }
  override get schema(): TEntitySchema<TCartState> {
    return cartSchema;
  }
  override get invariants() {
    return [{
      name: "total-is-sum",
      check: (state: TCartState) => {
        scenario.checked.push("total-is-sum");
        return state.total === state.items.reduce((total, item) => total + item.quantity, 0);
      }
    }];
  }
}

type TCartChannel = {
  commands: { addItem: { id: string; quantity: number }; breakAndRepair: null; breakTotal: null };
  events: Record<string, never>;
  queries: { state: { params: null; result: TCartState } };
};

class CartFeature extends Feature<CartEntity, TCartChannel, "cart"> {
  static readonly channel: TChannelToken<TCartChannel, "cart"> = { namespace: "cart" };
  get listens() {
    return [] as const;
  }
  get queries() {
    return [] as const;
  }
  protected get Entity() {
    return CartEntity;
  }
  onAddItemCommand(
    payload: { id: string; quantity: number },
    context: TFeatureContext<TCartChannel, CartEntity>
  ) {
    context.mutate("cart:addItem", (draft) => {
      draft.items.push(payload);
      draft.total += payload.quantity;
    });
  }
  onBreakAndRepairCommand(_payload: null, context: TFeatureContext<TCartChannel, CartEntity>) {
    context.mutate("cart:breakAndRepair", (draft) => {
      draft.total = -1;
    });
    context.mutate("cart:breakAndRepair", (draft) => {
      draft.total = 0;
    });
  }
  onBreakTotalCommand(_payload: null, context: TFeatureContext<TCartChannel, CartEntity>) {
    context.mutate("cart:breakTotal", (draft) => {
      draft.total = -1;
    });
  }
  onStateQuery(_params: null, _context: TFeatureQueryContext): TCartState {
    return this.entity.state;
  }
}

function start(initial: TCartState = { items: [], total: 0 }) {
  scenario.initial = initial;
  scenario.checked = [];
  return drive({ cart: CartFeature });
}

/** The StartupError thrown by `run`, whose cause is the error of the startup unit. */
function startupFailure(run: () => unknown): StartupError {
  try {
    run();
  } catch (error) {
    expect(error).toBeInstanceOf(StartupError);
    return error as StartupError;
  }
  throw new Error("startup did not fail");
}

describe("Entity schema — a shape invariant (ADR-11)", () => {
  it("A4.a — a state that matches the schema is accepted", () => {
    const driver = start();
    driver.send(
      "cart",
      "addItem",
      { id: "a", quantity: 2 }
    );
    expect(driver.failures()).toEqual([]);
    expect(
      driver.ask<TCartState>(
        "cart",
        "state",
        null
      ).total
    ).toBe(2);
  });

  it("G7 — a violation fails the unit with an InvariantError \"schema\", issues included; the state is restored", () => {
    const driver = start();
    driver.send(
      "cart",
      "addItem",
      { id: "a", quantity: 0 }
    );
    const error = driver.failures()[0]!.error as InvariantError;
    expect(error).toBeInstanceOf(InvariantError);
    expect(error.code).toBe("INVARIANT_VIOLATED");
    expect(error.invariant).toBe("schema");
    expect(error.issues).toEqual([{
      path: "items.0.quantity",
      message: expect.stringMatching(/>=1/)
    }]);
    expect(error.message).toMatch(/items\.0\.quantity/);
    expect(driver.ask<TCartState>(
      "cart",
      "state",
      null
    )).toEqual({ items: [], total: 0 });
  });

  it("A4.a — a shape broken then repaired in the same unit is accepted", () => {
    const driver = start();
    driver.send(
      "cart",
      "breakAndRepair",
      null
    );
    expect(driver.failures()).toEqual([]);
  });

  it("A4.a — the schema is checked before the other invariants", () => {
    const driver = start();
    scenario.checked = [];
    driver.send(
      "cart",
      "breakTotal",
      null
    );
    expect((driver.failures()[0]!.error as InvariantError).invariant).toBe("schema");
    expect(scenario.checked).toEqual([]);
  });

  it("A4.a — an initial state that violates the schema abandons startup", () => {
    const error = startupFailure(() => start({ items: [], total: -5 }));
    expect(error.cause).toBeInstanceOf(InvariantError);
    expect((error.cause as InvariantError).issues).toEqual([{
      path: "total",
      message: expect.stringMatching(/>=0/)
    }]);
  });

  it("G7 — any Standard Schema is read: plain path segments and issues without a path", () => {
    const handWritten: TEntitySchema<TCartState> = {
      "~standard": {
        validate: (value) =>
          (value as TCartState).total < 0
            ? {
              issues: [{ message: "whole state refused" }, { message: "negative", path: ["total"] }]
            }
            : { value }
      }
    };
    class HandEntity extends CartEntity {
      override get schema(): TEntitySchema<TCartState> {
        return handWritten;
      }
    }
    class HandFeature extends CartFeature {
      protected override get Entity() {
        return HandEntity;
      }
    }
    scenario.initial = { items: [], total: 0 };
    const driver = drive({ cart: HandFeature });
    driver.send(
      "cart",
      "breakTotal",
      null
    );
    expect((driver.failures()[0]!.error as InvariantError).issues).toEqual([
      { path: "", message: "whole state refused" },
      { path: "total", message: "negative" }
    ]);
  });

  it("I63 — an asynchronous schema fails the unit: a validation unit is synchronous", () => {
    const asyncSchema: TEntitySchema<TCartState> = {
      "~standard": { validate: async (value) => ({ value }) }
    };
    class AsyncEntity extends CartEntity {
      override get schema(): TEntitySchema<TCartState> {
        return asyncSchema;
      }
    }
    class AsyncFeature extends CartFeature {
      protected override get Entity() {
        return AsyncEntity;
      }
    }
    scenario.initial = { items: [], total: 0 };
    const error = startupFailure(() => drive({ cart: AsyncFeature }));
    expect((error.cause as InvariantError).issues).toEqual([{
      path: "",
      message: expect.stringMatching(/asynchronous schema/)
    }]);
  });
});
