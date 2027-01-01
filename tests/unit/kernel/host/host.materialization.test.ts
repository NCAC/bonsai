/**
 * @jest-environment jsdom
 */

/**
 * Discriminating tests of the kernel prototype, lot M4: materialization of
 * parts in a host document after validation, projection effects, physical
 * cleanup, results of effects routed to their own occurrence.
 */

import { Root, StartupError } from "@bonsai/kernel";
import { beforeEach, describe, expect, it } from "@jest/globals";
import { click, parts, setup } from "./host.fixtures";

beforeEach(() => {
  document.body.innerHTML = `<div id="app"></div>`;
});

describe("M4 — materialization after validation (C.3, 9.10)", () => {
  it("creates no element during the unit, then materializes parts in attribution order", () => {
    const { seenDuringInit } = setup();
    expect(seenDuringInit).toEqual([0, 0]);
    expect(parts()).toBe("<app><main><a:A><b:B>");
  });

  it("refuses to start when the host element does not exist (D3)", () => {
    document.body.innerHTML = "";
    expect(() => setup()).toThrow(StartupError);
  });
});

describe("M4 — destruction and cancellation in the host", () => {
  it("removes the element after a validated destruction and keeps the order on replacement", () => {
    const { root, handles } = setup();
    root.admit(handles.composer!, { local: "swap", payload: {}, admission: click });
    expect(parts()).toBe("<app><main><a:A2><b:B>");
  });

  it("changes nothing in the host when the unit is cancelled", () => {
    const { root, handles } = setup();
    root.admit(handles.composer!, { local: "swapThenFail", payload: {}, admission: click });
    expect(parts()).toBe("<app><main><a:A><b:B>");
  });
});

describe("M4 — results of effects (C.3)", () => {
  it("routes each report to its own occurrence: the child's projection is not reported to its creator", () => {
    const { reports } = setup();
    // startup effects: the Composer materialized two parts, each View projected once
    expect(reports.composer).toEqual([[
      { label: "materialize #app/main/a", outcome: "engaged" },
      { label: "materialize #app/main/b", outcome: "engaged" }
    ]]);
    expect(reports.viewA).toEqual([[{ label: "render", outcome: "engaged" }]]);
    expect(reports.viewB).toEqual([[{ label: "render", outcome: "engaged" }]]);
  });

  it("does not revoke the validated state when the host refuses an effect", () => {
    const { root, reports, handles, reader } = setup();
    root.admit(handles.viewA!, { local: "rename", payload: "new label", admission: click });
    expect(reports.viewA!.at(-1)).toEqual([{ label: "render", outcome: "failed" }]);
    expect(parts()).toBe("<app><main><a:A><b:B>"); // the host still shows the old text
    root.admit(reader, { local: "read", payload: "viewA", admission: click });
    expect(reports.read).toEqual(["new label"]); // the Entity keeps its validated value
  });
});

describe("M6.2 — declared slots and UI keys", () => {
  it("adopts an existing element of the container as the part of a declared slot", () => {
    document.body.innerHTML =
      `<div id="app"><section data-slot="main"></section><aside data-slot="side"></aside></div>`;
    const root = new Root({ causalBound: 10, document });
    root.start((context) => {
      context.create({
        name: "foundation",
        init: (foundationContext) => {
          const app = foundationContext.admitDistributable("#app");
          foundationContext.create({
            name: "main",
            init: (mainContext) => {
              mainContext.project(
                mainContext.resolve(mainContext.designation()!),
                "fill",
                (element) => {
                  element.append("hello");
                }
              );
            }
          }, { part: { resource: app, portion: "main", host: "[data-slot='main']" } });
        }
      });
    });
    const section = document.querySelector("section")!;
    // ADR-46: the slot is recorded by the kernel, no attribute is written on the host's element.
    expect(section.hasAttribute("data-bonsai-part")).toBe(false);
    expect(section.textContent).toBe("hello");
    expect(document.querySelector("aside")!.hasAttribute("data-bonsai-part")).toBe(false);
  });

  it("refuses a slot that does not match exactly one element, and reports it", () => {
    document.body.innerHTML = `<div id="app"><i data-slot="x"></i><i data-slot="x"></i></div>`;
    const root = new Root({ causalBound: 10, document });
    root.start((context) => {
      context.create({
        name: "foundation",
        init: (foundationContext) => {
          const app = foundationContext.admitDistributable("#app");
          foundationContext.create({ name: "main" }, {
            part: { resource: app, portion: "main", host: "[data-slot='x']" }
          });
          foundationContext.create({ name: "other" }, {
            part: { resource: app, portion: "other", host: "[data-slot='absent']" }
          });
        }
      });
    });
    const failed = root.trace.filter((entry) => entry.type === "effects").flatMap((
      entry
    ) => (entry.type === "effects" ? entry.report : []));
    // Sibling parts are disjoint (T7): the first failure does not prevent the second attempt (C.3).
    expect(failed.map((line) => `${line.label}:${line.outcome}`)).toEqual([
      "materialize #app/main:failed",
      "materialize #app/other:failed"
    ]);
    expect(String((failed[0] as { error?: unknown }).error)).toMatch(/matches 2 elements/);
    expect(String((failed[1] as { error?: unknown }).error)).toMatch(/matches 0 elements/);
  });

  it("attributes a host event to the UI key whose selector matches, else null", () => {
    document.body.innerHTML = `<div id="app"></div>`;
    const seen: unknown[] = [];
    const root = new Root({ causalBound: 10, document });
    root.start((context) => {
      context.create({
        name: "foundation",
        init: (foundationContext) => {
          const app = foundationContext.admitDistributable("#app");
          foundationContext.create({
            name: "view",
            ui: true,
            dom: { click: { local: "fact", keys: { add: ".add", row: "li" } } },
            locals: {
              fact: (fact) => {
                seen.push(fact);
              }
            },
            init: (viewContext) => {
              viewContext.project(
                viewContext.resolve(viewContext.designation()!),
                "fill",
                (element) => {
                  element.innerHTML =
                    `<button class="add"><b>+</b></button><ul><li><span>x</span></li></ul><p>none</p>`;
                }
              );
            }
          }, { part: { resource: app, portion: "v" } });
        }
      });
    });
    const part = document.querySelector("[data-bonsai-part='v']")!;
    for (const selector of ["b", "span", "p"]) {
      part.querySelector(selector)!.dispatchEvent(
        new window.MouseEvent("click", { bubbles: true })
      );
    }
    expect(seen).toEqual([{ type: "click", ui: "add" }, { type: "click", ui: "row" }, {
      type: "click",
      ui: null
    }]);
  });

  it("D13 — several keys designating the target: admitted once, with every key and its own values", () => {
    document.body.innerHTML = `<div id="app"></div>`;
    const seen: unknown[] = [];
    const root = new Root({ causalBound: 10, document });
    root.start((context) => {
      context.create({
        name: "foundation",
        init: (foundationContext) => {
          const app = foundationContext.admitDistributable("#app");
          foundationContext.create({
            name: "view",
            ui: true,
            dom: {
              click: {
                local: "fact",
                keys: { add: ".add", tracked: "[data-track]" },
                data: { add: [], tracked: ["track"] }
              }
            },
            locals: {
              fact: (fact) => {
                seen.push(fact);
              }
            },
            init: (viewContext) => {
              viewContext.project(
                viewContext.resolve(viewContext.designation()!),
                "fill",
                (element) => {
                  element.innerHTML =
                    `<button class="add" data-track="cta">+</button><p class="add">only</p>`;
                }
              );
            }
          }, { part: { resource: app, portion: "v" } });
        }
      });
    });
    const part = document.querySelector("[data-bonsai-part='v']")!;
    for (const selector of ["button", "p"]) {
      part.querySelector(selector)!.dispatchEvent(
        new window.MouseEvent("click", { bubbles: true })
      );
    }
    expect(seen).toEqual([
      {
        type: "click",
        ui: "add",
        data: {},
        matches: [{ ui: "add", data: {} }, { ui: "tracked", data: { track: "cta" } }]
      },
      { type: "click", ui: "add", data: {} }
    ]);
  });
});
