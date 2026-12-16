/**
 * Test — cart journey, domain side (lot M6.1)
 *
 * The journey the View will complete in lot M6.2, here driven by a probe that
 * admits independent facts: add items, the Entity changes, the Event goes out,
 * a Query reads the result, a violated invariant cancels the whole unit.
 */

import { describe, expect, it } from "@jest/globals";
import { CartFeature, type TCartItem } from "../../fixtures/cart-feature.fixture";
import { drive } from "../../helpers/drive";

const item = (
  productId: string,
  quantity: number,
  price: number
): TCartItem => ({ productId, qty: quantity, price });

describe("Cart journey — domain on the kernel", () => {
  it("adds items: state updated, Events delivered in order, Query reads the result", () => {
    const driver = drive({ cart: CartFeature }, {
      listen: [{ namespace: "cart", event: "itemAdded" }]
    });

    driver.send(
      "cart",
      "addItem",
      item(
        "abc",
        2,
        5
      )
    );
    driver.send(
      "cart",
      "addItem",
      item(
        "def",
        1,
        7.5
      )
    );

    expect(driver.received.map((message) => message.payload)).toEqual([
      {
        item: item(
          "abc",
          2,
          5
        )
      },
      {
        item: item(
          "def",
          1,
          7.5
        )
      }
    ]);
    expect(driver.ask<number>(
      "cart",
      "getItemCount",
      null
    )).toBe(2);
    expect(driver.failures()).toEqual([]);
  });

  it("the Command is delivered after the fact that provoked it is fully admitted, and the Event after the Command's unit (G5)", () => {
    const driver = drive({ cart: CartFeature }, {
      listen: [{ namespace: "cart", event: "itemAdded" }]
    });
    driver.send(
      "cart",
      "addItem",
      item(
        "abc",
        1,
        1
      )
    );
    const delivered = driver.root.trace
      .filter((entry) => entry.type === "delivered")
      .map((
        context
      ) => (context.type === "delivered" ? `${context.kind}:${context.to}:${context.name}` : ""));
    // D8: deferred messages leave in the order they were produced — the Entity
    // notification (from mutate) before the Event (from emit).
    expect(delivered).toEqual([
      "local:probe:send",
      "command:cart:addItem",
      "local:cart:entityUpdated",
      "event:probe:itemAdded"
    ]);
  });

  it("an unknown Command is refused without touching the state", () => {
    const driver = drive({ cart: CartFeature });
    driver.send(
      "cart",
      "removeItem",
      {}
    );
    expect(driver.failures()).toHaveLength(1);
    expect(driver.ask<number>(
      "cart",
      "getItemCount",
      null
    )).toBe(0);
  });

  it("the state is a coherent whole: either the unit applied entirely or not at all", () => {
    class Strict extends CartFeature {
      override onAddItemCommand(
        payload: TCartItem,
        context: Parameters<CartFeature["onAddItemCommand"]>[1]
      ): void {
        super.onAddItemCommand(payload, context);
        if (payload.qty < 0) throw new Error("negative quantity");
      }
    }
    const driver = drive({ cart: Strict }, { listen: [{ namespace: "cart", event: "itemAdded" }] });
    driver.send(
      "cart",
      "addItem",
      item(
        "abc",
        -1,
        5
      )
    );
    expect(driver.failures()).toHaveLength(1);
    expect(driver.received).toEqual([]); // no Event from a failed unit
    expect(driver.ask<number>(
      "cart",
      "getItemCount",
      null
    )).toBe(0); // no trace of the mutation
    driver.send(
      "cart",
      "addItem",
      item(
        "abc",
        1,
        5
      )
    );
    expect(driver.ask<number>(
      "cart",
      "getItemCount",
      null
    )).toBe(1); // the model keeps working
  });
});
