/**
 * Test — reactions of a View and its Behaviors (strate 2b, ADR-21)
 *
 * A fact on an element designated by a View key and a Behavior key is
 * admitted once; the View reacts, then the Behavior, in the same treatment.
 * The N1 callbacks of each part, then one pass on the bindings, follow all
 * the reactions. Each part sees its own part of the local state only.
 *
 * @jest-environment jsdom
 */

import { beforeEach, describe, expect, it } from "@jest/globals";
import { resetDOM } from "../../../helpers/dom-setup";
import { click, log, mount, seen, text } from "./behavior.fixtures";

describe("Behavior — reactions (ADR-21)", () => {
  beforeEach(() => {
    resetDOM();
    document.body.innerHTML = `<div id="main"></div>`;
    log.length = 0;
    for (const key of Object.keys(seen)) delete (seen as Record<string, unknown>)[key];
  });

  it("creation: the bindings of the View then of the Behavior are created from their local states", () => {
    const driver = mount();
    expect(log).toEqual(["steps.create:step 0", "badge.create:#0"]);
    expect(driver.failures()).toEqual([]);
  });

  it("16.7, I45 — one admission, the View then the Behavior, each with its own key; N1 per part, then bindings", () => {
    const driver = mount();
    log.length = 0;
    click("next");
    expect(log.slice(0, 6)).toEqual([
      "view:next",
      "tracking:tracked",
      "view:N1:1",
      "tracking:N1:1",
      "steps.project:step 1",
      "badge.project:#1"
    ]);
    expect(text("label")).toBe("step 1");
    expect(text("counter")).toBe("1");
    expect(driver.failures()).toEqual([]);
  });

  it("D18 — the Behavior commands from a fact; the Event is received by both parts, View first", () => {
    const driver = mount();
    log.length = 0;
    click("next");
    expect(log.slice(6)).toEqual(["view:renamed", "tracking:renamed:click 1"]);
    expect(driver.ask<string>(
      "list",
      "label",
      { upper: false }
    )).toBe("click 1");
  });

  it("I44 — each part sees its own part of the local state, even with a key of the same name", () => {
    mount();
    click("next");
    expect(seen.viewLocalKeys).toEqual(["step"]);
    expect(seen.behaviorLocalKeys).toEqual(["clicks", "step"]);
  });

  it("with() — the Behavior reads its parameters by this.params, captured and frozen", () => {
    mount();
    click("next");
    expect(seen.params).toEqual({ prefix: "click " });
    expect(Object.isFrozen(seen.params)).toBe(true);
  });

  it("G7 — a failed unit undoes every part of the local state and engages nothing", () => {
    const driver = mount();
    click("next");
    log.length = 0;
    click("fail");
    expect(driver.failures()).toHaveLength(1);
    expect(log).toEqual([]);
    click("next");
    expect(log).toContain("view:N1:2");
    expect(log).toContain("tracking:N1:2");
  });

  it("T3, I45 — the Behavior's part ends with the View: a View created again starts from both localState", () => {
    const views = { current: 1 };
    mount(undefined, views);
    click("next");
    expect(text("counter")).toBe("1");
    views.current = 2; // the next renamed Event recomposes with a new key
    click("next");
    expect(text("steps")).toBe("step 0");
    expect(text("badge")).toBe("#0");
  });
});
