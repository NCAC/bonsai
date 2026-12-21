/**
 * Test — View on the kernel (lot M6.2)
 *
 * @jest-environment jsdom
 */

import { Composer } from "@bonsai/composer";
import { Foundation } from "@bonsai/foundation";
import { type TEventContext, ui, View } from "@bonsai/view";
import { beforeEach, describe, expect, it } from "@jest/globals";
import { resetDOM } from "../../../helpers/dom-setup";
import { drive } from "../../../helpers/drive";
import {
  CounterFeature,
  CounterView,
  declarationReads,
  features,
  HostComposer,
  page,
  seen,
  TContract,
  uiElements,
  uiEvents
} from "./view.fixtures";

describe("View on the kernel", () => {
  beforeEach(() => {
    resetDOM();
    document.body.innerHTML = `<div id="main"></div>`;
    for (const key of Object.keys(seen)) delete (seen as Record<string, unknown>)[key];
  });

  it("I81 — reads features, uiEvents and uiElements once, when the View is described to the kernel", () => {
    for (const key of Object.keys(declarationReads)) {
      declarationReads[key as keyof typeof declarationReads] = 0;
    }
    page();
    expect(declarationReads).toEqual({ features: 1, uiEvents: 1, uiElements: 1 });
    const button = document.querySelector("[data-ui='button']") as HTMLElement;
    button.click();
    button.click();
    expect(document.querySelector("[data-ui='label']")!.textContent).toBe("2");
    expect(declarationReads).toEqual({ features: 1, uiEvents: 1, uiElements: 1 });
  });

  it("I34 — projects its template into the part attributed by the Composer", () => {
    const driver = page();
    const main = document.getElementById("main")!;
    expect(main.children).toHaveLength(1);
    expect(main.querySelector("[data-ui='label']")!.textContent).toBe("0");
    expect(driver.failures()).toEqual([]);
  });

  it("a click is admitted as a fact { type, ui, data }, and the handler may trigger and query", () => {
    const driver = page();
    (document.querySelector("[data-ui='button']") as HTMLElement).click();
    expect(seen.fact).toEqual({ type: "click", ui: "button", data: {} });
    expect(seen.contextKeys).toEqual(["cause", "query", "trigger"]);
    expect(driver.ask<number>(
      "counter",
      "count",
      null
    )).toBe(1);
    expect(document.querySelector("[data-ui='label']")!.textContent).toBe("1");
    expect(driver.failures()).toEqual([]);
  });

  it("an Event handler can query but has no `trigger` (D18)", () => {
    page();
    (document.querySelector("[data-ui='button']") as HTMLElement).click();
    expect(seen.eventContextKeys).toEqual(["cause", "query"]);
  });

  it("I54 / ADR-04 — context.cause: a click is a spontaneous origin, the Event continues its chain", () => {
    page();
    (document.querySelector("[data-ui='button']") as HTMLElement).click();
    expect([seen.factCause!.originKind, seen.factCause!.parentId, seen.factCause!.depth]).toEqual([
      "spontaneous",
      null,
      0
    ]);
    // click → Command increment (depth 1) → Event countChanged (depth 2)
    expect(seen.eventCause!.originId).toBe(seen.factCause!.id);
    expect(seen.eventCause!.depth).toBe(2);
  });

  it("projections: text, attr, toggleClass, style and visible reach the document after the unit", () => {
    page();
    const button = document.querySelector("[data-ui='button']") as HTMLElement;
    button.click();
    button.click();
    const label = document.querySelector("[data-ui='label']") as HTMLElement;
    expect(label.textContent).toBe("2");
    expect(label.getAttribute("title")).toBe("count=2");
    expect(label.classList.contains("big")).toBe(true);
    expect(label.style.color).toBe("red");
    button.click();
    expect(button.style.display).toBe("none");
  });

  it("a fact on an element that declares no such event, or no UI key, is ignored without failure", () => {
    const driver = page();
    (document.querySelector("[data-ui='label']") as HTMLElement).click(); // key without events
    (document.querySelector("#main > [data-bonsai-part]") as HTMLElement).click(); // part itself: no key
    expect(seen.fact).toBeUndefined();
    expect(driver.failures()).toEqual([]);
  });

  it("a fact outside the View's own part is not admitted to it", () => {
    const driver = page();
    document.body.insertAdjacentHTML("beforeend", `<button data-ui="button" id="stray">x</button>`);
    document.getElementById("stray")!.click();
    expect(driver.ask<number>(
      "counter",
      "count",
      null
    )).toBe(0);
  });

  it("a projection prepared in a unit that fails is never engaged (C.3, G7)", () => {
    class Failing extends CounterView {
      override onCounterCountChangedEvent(
        payload: { count: number },
        context: TEventContext<TContract>
      ): void {
        super.onCounterCountChangedEvent(payload, context);
        throw new Error("boom");
      }
    }
    class FailComposer extends HostComposer {
      override get views() {
        return { counter: Failing };
      }
    }
    class FailPage extends Foundation {
      get composers() {
        return { main: { slot: "#main", composer: FailComposer } } as const;
      }
    }
    const driver = drive({ counter: CounterFeature }, { foundation: FailPage, document });
    (document.querySelector("[data-ui='button']") as HTMLElement).click();
    expect(driver.failures().length).toBeGreaterThan(0);
    expect(document.querySelector("[data-ui='label']")!.textContent).toBe("0");
  });
});
