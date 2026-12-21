/**
 * TEST GATE — Strate 1 : catalog / cart / stock, causal context across Features
 *
 * Scenario (ADR-31, strate 1d):
 *
 *   - three Features: `catalog` (products), `cart` (reads the price in `catalog`),
 *     `stock` (listens to `cart`);
 *   - one `ProductView` per product, under its key, rendered by a **compiled Pug
 *     template** (mode C, zone `card`); each hosts a nested `StockBadgeView`
 *     (slot declared by `View.composers`) projected **without template**, in N1;
 *   - a `CartSummaryView`, also without template, in a second slot.
 *
 *   click on a card → fact → `cart:addProduct` → `cart.productAdded` →
 *   `stock.levelChanged` → views. One click is one origin: every delivery of the
 *   chain carries the same `originId`, the `parentId` of each is the previous
 *   link, and `depth` grows by one. Handlers read it through `context.cause`.
 *   Discontinuing a product destroys its card only, and the nested View with it.
 *
 * @jest-environment jsdom
 */

import { ui, View } from "@bonsai/view";
import { beforeEach, describe, expect, it } from "@jest/globals";
import { resetDOM } from "../helpers/dom-setup";
import { seen } from "./strate-1.catalog-cart-stock.domain";
import { badges, card, cards, mount, select } from "./strate-1.catalog-cart-stock.interface";

describe("🚪 GATE Strate 1 — catalog / cart / stock, causal context [ADR-31]", () => {
  beforeEach(() => {
    resetDOM();
    document.body.innerHTML = `<div id="summary"></div><div id="catalog"></div>`;
    seen.length = 0;
  });

  it("one card per product, rendered by the compiled Pug template; nested View and summary without template", () => {
    const driver = mount();
    expect(cards()).toEqual(["p1", "p2", "p3"]);
    expect(card("p2").querySelector(".name")!.textContent).toBe("Pot");
    expect(card("p2").querySelector(".price")!.textContent).toBe("12.5");
    expect(badges()).toEqual(["…", "…", "…"]);
    expect(select("[data-ui='count']").textContent).toBe("0");
    expect(driver.failures()).toEqual([]);
  });

  it("a click crosses three Features under one origin; handlers read the chain through context.cause", () => {
    const driver = mount();
    seen.length = 0;
    (card("p2").querySelector(".add") as HTMLElement).click();

    // Views, without template: summary and every nested badge are projected in N1
    expect(select("[data-ui='count']").textContent).toBe("1");
    expect(select("[data-ui='total']").textContent).toBe("12.50");
    expect(badges()).toEqual(["8", "8", "8"]); // stock total: 3 + 5 + 1, minus the unit added

    const [command, event] = seen.map((context) => context.cause);
    expect(seen.map((context) => context.step)).toEqual(["cart.addProduct", "stock.productAdded"]);
    expect(command.originKind).toBe(event.originKind);
    expect(event.originId).toBe(command.originId); // same origin
    expect(event.parentId).toBe(command.id); // the Event comes from the Command's unit
    expect(event.depth).toBe(command.depth + 1);

    // Trace: every delivery of the chain carries the origin of the click
    const origin = command.originId;
    const chain = driver.root.trace.flatMap((entry) =>
      entry.type === "delivered" && entry.context.originId === origin
        ? [`${entry.kind}:${entry.to}:${entry.name}`]
        : []
    );
    expect(chain).toEqual(
      expect.arrayContaining(["command:cart:addProduct", "event:stock:productAdded"])
    );
    expect(driver.failures()).toEqual([]);
  });

  it("discontinuing a product destroys its card and its nested View, and only those", () => {
    const driver = mount();
    const [firstCard, thirdCard] = [card("p1"), card("p3")];
    driver.send(
      "catalog",
      "discontinue",
      { productId: "p2" }
    );

    expect(cards()).toEqual(["p1", "p3"]);
    expect(card("p1")).toBe(firstCard); // untouched cards keep their nodes
    expect(card("p3")).toBe(thirdCard);
    expect(badges()).toHaveLength(2); // the nested View went with its parent (cascade)
    expect(document.querySelectorAll("[data-product-id='p2']")).toHaveLength(0);

    // the remaining chain still works end to end
    (card("p3").querySelector(".add") as HTMLElement).click();
    expect(select("[data-ui='count']").textContent).toBe("1");
    expect(driver.failures()).toEqual([]);
  });
});
