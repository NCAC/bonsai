/**
 * Test — template bindings of a View (strate 1c, lot 2, ADR-26)
 *
 * A binding declares the Query that feeds a zone and the Events that re-run
 * it. The framework projects it when the View is created, then after each
 * Event of its `on`, in one pass, skipping a shallow-equal output.
 *
 * @jest-environment jsdom
 */

import { bind, type TViewTemplates, ui, View } from "@bonsai/view";
import { beforeEach, describe, expect, it } from "@jest/globals";
import { resetDOM } from "../../../helpers/dom-setup";
import {
  calls,
  counts,
  HandledView,
  ListView,
  mount,
  seen,
  TContract,
  templates,
  text,
  TextTemplate
} from "./view-templates.fixtures";

describe("View template bindings (ADR-26)", () => {
  beforeEach(() => {
    resetDOM();
    document.body.innerHTML = `<div id="main"></div>`;
    calls.length = 0;
    counts.items = 0;
    counts.label = 0;
    seen.handled = [];
  });

  it("creation: each binding is created from its Query and select, static ones without data", () => {
    const driver = mount(ListView);
    expect(text("items")).toBe("a");
    expect(text("title")).toBe("START"); // params from the View's creation parameters
    expect(text("footer")).toBe("static");
    expect(calls).toEqual(["items.create:a", "items.setup", "title.create:START", "footer.create"]);
    expect(driver.failures()).toEqual([]);
  });

  it("an Event of `on` re-runs its bindings after the handler, and only them (L1)", () => {
    const driver = mount(ListView);
    calls.length = 0;
    (document.querySelector("[data-ui='add']") as HTMLElement).click();
    expect(calls).toEqual(["handler.added", "items.project:a,b"]);
    expect(text("items")).toBe("a,b");
    expect(text("flash")).toBe("b added");
    expect(driver.failures()).toEqual([]);
  });

  it("I82 amended — an Event cited in an `on` needs no handler", () => {
    const driver = mount(ListView);
    calls.length = 0;
    driver.send(
      "list",
      "rename",
      "next"
    );
    expect(calls).toEqual(["title.project:NEXT"]);
    expect(text("title")).toBe("NEXT");
    expect(driver.failures()).toEqual([]);
  });

  it("L2 — a shallow-equal output is not projected", () => {
    const driver = mount(ListView);
    calls.length = 0;
    driver.send(
      "list",
      "touch",
      null
    ); // re-runs items and title, nothing changed
    expect(calls).toEqual([]);
    expect(counts).toEqual({ items: 2, label: 2 }); // asked at creation, then once in the pass
  });

  it("one pass asks a Query once per parameters, even for several bindings", () => {
    class Twice extends HandledView {
      override get templates() {
        return {
          items: templates.items,
          footer: bind<TContract>()({
            template: TextTemplate("count"),
            query: "list:items",
            params: null,
            on: ["list:added"],
            select: (items) => String(items.length)
          })
        };
      }
    }
    const driver = mount(Twice);
    expect(counts.items).toBe(1);
    (document.querySelector("[data-ui='add']") as HTMLElement).click();
    expect(counts.items).toBe(2);
    expect([text("items"), text("footer")]).toEqual(["a,b", "2"]);
    expect(driver.failures()).toEqual([]);
  });

  it("G7 / C.3 — in a failed unit nothing is engaged and the last output is restored", () => {
    let fail = false;
    class Failing extends HandledView {
      override get templates(): TViewTemplates<TContract> {
        return {
          items: templates.items, // remembered first in the pass…
          footer: bind<TContract>()({
            template: TextTemplate("footer"),
            query: "list:items",
            params: null,
            on: ["list:added"],
            select: (items) => {
              if (fail) throw new Error("boom"); // …then the pass fails
              return String(items.length);
            }
          })
        };
      }
    }
    const driver = mount(Failing);
    fail = true;
    driver.send(
      "list",
      "add",
      { id: "b", quantity: 1 }
    );
    expect(driver.failures()).toHaveLength(1);
    expect(text("items")).toBe("a");
    // The memory of items was restored to "a": the output "a,b" is projected, not skipped.
    fail = false;
    calls.length = 0;
    driver.send(
      "list",
      "touch",
      null
    );
    expect(calls).toEqual(["items.project:a,b"]);
    expect(text("items")).toBe("a,b");
  });
});
