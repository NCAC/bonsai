/**
 * Test — local state of a View (strate 2a, ADR-17)
 *
 * The local state is an internal resource of the View: declared by its
 * contract, evaluated at creation, read and changed through the context,
 * undone with a failed unit (G7), ended with the View (T3). At the end of a
 * handler, one N1 callback per changed key, then one pass on the bindings
 * that declare a changed key.
 *
 * @jest-environment jsdom
 */

import { BonsaiError } from "@bonsai/error";
import { beforeEach, describe, expect, it } from "@jest/globals";
import { resetDOM } from "../../../helpers/dom-setup";
import { calls, click, mount, seen, text } from "./view-local.fixtures";
type TMount = typeof mount;

const failedCodes = (driver: ReturnType<TMount>): string[] =>
  driver.failures().map((failure) => (failure.error as BonsaiError).code ?? "error");

describe("View local state (ADR-17)", () => {
  beforeEach(() => {
    resetDOM();
    document.body.innerHTML = `<div id="main"></div>`;
    calls.length = 0;
    seen.updates = [];
    seen.loop = false;
    seen.fail = false;
    delete seen.kept;
    delete seen.factKeys;
    delete seen.eventKeys;
    delete seen.callbackKeys;
  });

  it("§2.5 — localState is evaluated at creation, from the creation params; no N1 callback then", () => {
    const driver = mount(undefined, { start: 3 });
    expect(text("steps")).toBe("3:");
    expect(text("title")).toBe("start");
    expect(seen.updates).toEqual([]);
    expect(driver.failures()).toEqual([]);
  });

  it("I42 — the fact context offers local and updateLocal; the state it reads is frozen", () => {
    mount();
    click("next");
    expect(seen.factKeys).toEqual(["cause", "local", "query", "trigger", "updateLocal"]);
    click("keep");
    expect(seen.frozen).toBe(true);
  });

  it("N1 — one callback per changed key at the end of the handler, previous = start of the handler", () => {
    const driver = mount();
    click("next"); // two updateLocal in one handler
    expect(seen.updates).toEqual([{ key: "step", previous: 0, actual: 2 }]);
    expect(seen.callbackKeys).toEqual(["cause", "local", "query"]);
    expect(text("label")).toBe("step 2 (2)"); // projection engaged after validation (C.3)
    expect(driver.failures()).toEqual([]);
  });

  it("a recipe that changes nothing calls no callback and re-runs no binding", () => {
    mount();
    calls.length = 0;
    click("noop");
    expect(seen.updates).toEqual([]);
    expect(calls).toEqual([]);
  });

  it("N2/N3 — only the bindings declaring a changed key are re-run, the Query with fresh params", () => {
    const driver = mount();
    calls.length = 0;
    click("next");
    expect(calls).toEqual(["steps.project:2:"]);
    calls.length = 0;
    click("upper"); // params read local.upper, select reads it too
    expect(calls).toEqual(["title.project:START!"]);
    expect(text("title")).toBe("START!");
    expect(driver.failures()).toEqual([]);
  });

  it("18.28 — an Event handler may change the local state; its `on` bindings run in the same pass", () => {
    const driver = mount();
    click("next");
    calls.length = 0;
    click("submit"); // list:rename → list:renamed
    expect(seen.eventKeys).toEqual(["cause", "local", "query", "updateLocal"]);
    expect(seen.updates.at(-1)).toEqual({ key: "errors", previous: [], actual: ["renamed"] });
    expect(calls).toEqual(["title.project:step 2", "steps.project:2:renamed"]);
    expect(driver.failures()).toEqual([]);
  });

  it("G7 — a failed unit undoes its updateLocal: no callback, nothing projected, state restored", () => {
    const driver = mount();
    calls.length = 0;
    click("fail");
    expect(driver.failures()).toHaveLength(1);
    expect(seen.updates).toEqual([]);
    expect(calls).toEqual([]);
    expect(text("steps")).toBe("0:");
    click("next");
    expect(seen.updates).toEqual([{ key: "step", previous: 0, actual: 2 }]);
  });

  it("updateLocal is refused in an N1 callback: the unit fails and is undone", () => {
    const driver = mount();
    click("keep");
    seen.loop = true;
    click("next");
    expect(failedCodes(driver)).toEqual(["LOCAL_UPDATE_IN_CALLBACK"]);
    expect(text("steps")).toBe("0:");
    expect(text("label")).toBe("");
  });

  it("A5.a — a context kept after its unit cannot change the local state", () => {
    mount();
    click("keep");
    expect(() =>
      seen.kept!.updateLocal((draft) => {
        draft.step = 7;
      })
    ).toThrow();
    calls.length = 0;
    click("next");
    expect(seen.updates).toEqual([{ key: "step", previous: 0, actual: 2 }]);
  });

  it("T3 — the state ends with the View: a View created again starts from localState", () => {
    const views = { current: 1 };
    const driver = mount(
      undefined,
      {},
      views
    );
    click("next");
    expect(text("steps")).toBe("2:");
    views.current = 2; // the next composition replaces the View (new key)
    click("submit");
    expect(text("steps")).toBe("0:");
    expect(driver.failures()).toEqual([]);
  });
});
