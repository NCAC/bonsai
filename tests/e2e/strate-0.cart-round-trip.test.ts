/**
 * TEST GATE — Strate 0 : Cart round-trip E2E
 *
 * ╔═══════════════════════════════════════════════════════════════════╗
 * ║  This test is the GATE CRITERION of stratum 0 (ADR-31).       ║
 * ║  Stratum 0 is NOT delivered until this test passes.           ║
 * ╚═══════════════════════════════════════════════════════════════════╝
 *
 * Full scenario with a DOM:
 *
 *   1. new Application({ features, foundation, document }).start()
 *   2. MainComposer resolves CartView; the kernel creates its part in AppFoundation's slot
 *   3. Click on @ui.addButton, admitted as a fact of the part
 *      → CartView.onAddButtonClick(fact, context)
 *      → context.trigger("cart:addItem", { productId: "prod", quantity: 1, price: 9.99 })
 *   4. CartFeature.onAddItemCommand(payload, context), in its own validation unit
 *      → context.mutate("cart:addItem", draft => { draft.items.push(...) })
 *      → context.emit("itemAdded", { item })
 *   5. CartView.onCartItemAddedEvent(payload, context) queries the cart
 *      → N1 projection: this.getUI("itemCount").text(count), engaged after validation
 *   6. DOM assertion: the item count is updated, and no unit failed
 *
 * Invariants proved (by transitivity):
 *   I1, I10, I11, I22, I25, I31, I39, I48, I51
 *   I73 — CartFeature declares `static readonly channel: TChannelToken<TChannel, "cart">`
 *         (see tests/fixtures/cart-feature.fixture.ts — without this declaration,
 *         Application.start() cannot wire its own Channel).
 *   I74 — `TChannelDefinition` lives in the `.feature.ts` file of the
 *         domain (CartEntity, CartFeature and CartView in the same file).
 *   I83 — The modular pattern of ADR-14 in 5 steps, applied to CartView: features
 *         (TFeatureContract), uiEvents (TUIContract), uiElements (TUIElements),
 *         the derived TViewContract, View<TContract>, implements TViewCallbacks<TContract>.
 *   I85 — The curried helper `ui<TElement>()(events)` is the only way the
 *         fixture builds a `TUIEntry`.
 *   I86 — The field `events` is always there and always an array (`[]` or
 *         `["click"]`) — the fixture exercises both.
 *   + ADR-15, ADR-09, ADR-19, ADR-02, ADR-14, ADR-18
 *
 * @jest-environment jsdom
 */

import { Application } from "@bonsai/application";
import { beforeEach, describe, expect, it } from "@jest/globals";
import { AppFoundation, CartFeature } from "../fixtures/cart-feature.fixture";
import { resetDOM } from "../helpers/dom-setup";

describe("🚪 GATE Strate 0 — Cart round-trip E2E [ADR-31]", () => {
  beforeEach(() => {
    resetDOM();

    // A DOM rendered beforehand (PDR: the HTML already exists)
    document.body.innerHTML = `
      <header data-region="header">
        <h1>Bonsai Cart</h1>
      </header>
      <main data-region="main">
      </main>
    `;
  });

  it("click addButton → trigger → handle → mutate → emit → N1 projection → DOM updated", () => {
    // ── 1. Bootstrap: the Features, then Foundation → Composer → View ──
    const app = new Application({
      features: { cart: CartFeature },
      foundation: AppFoundation,
      document
    });
    app.start();

    // ── 2. The View exists in the declared slot, with its markup ──────
    const main = document.querySelector("[data-region='main']")!;
    expect(main.children).toHaveLength(1); // la partie de la View, créée par le Composer
    const addButton = document.querySelector("[data-ui='addButton']") as HTMLElement;
    const itemCount = document.querySelector("[data-ui='itemCount']")!;
    const total = document.querySelector("[data-ui='total']")!;
    const emptyMessage = document.querySelector("[data-ui='emptyMessage']") as HTMLElement;
    expect(itemCount.textContent).toBe("0");

    // ── 3. First click: fact → trigger → Command → mutate → Event → projection
    addButton.click();
    expect(itemCount.textContent).toBe("1");
    expect(total.textContent).toBe("9.99");
    expect(emptyMessage.style.display).toBe("none");

    // ── 4. Second click: the state is the Feature's, not the View's
    addButton.click();
    expect(itemCount.textContent).toBe("2");
    expect(total.textContent).toBe("19.98");

    // ── 5. No unit failed ─────────────────────────────────────────────
    expect(app.root!.trace.filter((entry) => entry.type === "unit-failed")).toEqual([]);
  });
});
