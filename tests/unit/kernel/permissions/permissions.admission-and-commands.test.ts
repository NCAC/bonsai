/**
 * @jest-environment jsdom
 */

/**
 * Discriminating tests of the kernel prototype, lot M5: admission of host
 * events in parts (D10, A5.d), qualification by the closed world (C.4), and
 * the right of the user interface to command according to the trigger (D18).
 */

import { Root, type TComponentHandle, type TCorrelationToken } from "@bonsai/kernel";
import { beforeEach, describe, expect, it } from "@jest/globals";
import { failures, setup } from "./permissions.fixtures";

beforeEach(() => {
  document.body.innerHTML = `<div id="app"></div>`;
});

describe("M5 — admission in the innermost part (D10, A5.d)", () => {
  it("admits a user click once, by the View owning the innermost part; the click may command", () => {
    const { log, element, count } = setup();
    element("inner").click();
    expect(log.filter((line) => line.includes("admits"))).toEqual(["inner admits click"]);
    expect(count()).toBe(1);
  });

  it("admits a click in the outer part, outside the slot, by the outer View only", () => {
    const { log, element, count } = setup();
    element("outer").click();
    expect(log.filter((line) => line.includes("admits"))).toEqual(["outer admits click"]);
    expect(count()).toBe(1);
  });
});

describe("M5 — D18, I13: the right to command follows the trigger", () => {
  it("refuses a Command in reaction to an Event", () => {
    const { root, element, count } = setup();
    element("inner").click(); // inner commands → cart emits added
    const refused = root.trace.find((entry) => entry.type === "unit-failed");
    expect(refused && refused.type === "unit-failed" && refused.owner).toBe("outer");
    expect((failures(root)[0]!).code).toBe("NOT_AUTHORIZED");
    expect(count()).toBe(1); // the refused Command never ran
  });

  it("refuses a Command relayed by a local message produced in an Event reaction", () => {
    const root = new Root({ causalBound: 10 });
    let count = 0;
    let view!: TComponentHandle;
    root.start((context) => {
      context.create({
        name: "cart",
        channel: {
          namespace: "cart",
          events: ["added"],
          commands: {
            add: (_payload, context) => {
              count++;
              context.emit("added");
            }
          }
        }
      });
      view = context.create({
        name: "view",
        ui: true,
        listens: [{
          namespace: "cart",
          event: "added",
          handler: (_payload, context) => {
            if (count === 1) context.local("relay");
          }
        }],
        locals: {
          click: (_payload, context) => context.trigger("cart", "add"),
          relay: (_payload, context) => context.trigger("cart", "add")
        }
      });
    });
    root.admit(view, { local: "click", payload: {}, admission: { kind: "independent" } });
    expect(count).toBe(1);
    expect(failures(root)[0]!.code).toBe("NOT_AUTHORIZED");
  });

  it("refuses a Command on an observation of unknown antecedent", () => {
    const { root, handles, count } = setup();
    root.admit(handles.inner!, { local: "relay", payload: {}, admission: { kind: "unknown" } });
    expect(count()).toBe(0);
    expect(failures(root)[0]!.code).toBe("NOT_AUTHORIZED");
  });

  it("keeps the right of an authorized reaction for its correlated result, not for one armed in an Event reaction", () => {
    const root = new Root({ causalBound: 20 });
    let count = 0;
    let view!: TComponentHandle;
    const tokens: TCorrelationToken[] = [];
    root.start((context) => {
      context.create({
        name: "cart",
        channel: {
          namespace: "cart",
          events: ["added"],
          commands: {
            add: (_payload, context) => {
              count++;
              context.emit("added");
            }
          }
        }
      });
      view = context.create({
        name: "view",
        ui: true,
        listens: [{
          namespace: "cart",
          event: "added",
          handler: (_payload, context) => {
            tokens.push(context.correlate());
          }
        }],
        locals: {
          click: (_payload, context) => {
            tokens.push(context.correlate());
          },
          result: (_payload, context) => context.trigger("cart", "add")
        }
      });
    });
    root.admit(view, { local: "click", payload: {}, admission: { kind: "independent" } });
    root.admit(view, {
      local: "result",
      payload: {},
      admission: { kind: "correlated", token: tokens[0]! }
    }); // continuation of the click
    expect(count).toBe(1);
    root.admit(view, {
      local: "result",
      payload: {},
      admission: { kind: "correlated", token: tokens[1]! }
    }); // armed while reacting to `added`
    expect(count).toBe(1);
    expect(failures(root)[0]!.code).toBe("NOT_AUTHORIZED");
  });

  it("grants no right to a result correlated by a token the root never issued", () => {
    const root = new Root({ causalBound: 20 });
    let count = 0;
    let view!: TComponentHandle;
    let issued!: TCorrelationToken;
    root.start((context) => {
      context.create({
        name: "cart",
        channel: {
          namespace: "cart",
          commands: {
            add: () => {
              count++;
            }
          }
        }
      });
      view = context.create({
        name: "view",
        ui: true,
        locals: {
          click: (_payload, context) => {
            issued = context.correlate();
          },
          result: (_payload, context) => context.trigger("cart", "add")
        }
      });
    });
    root.admit(view, { local: "click", payload: {}, admission: { kind: "independent" } });
    // Same occurrence, but a causal context the root has no right recorded for.
    const forged: TCorrelationToken = Object.freeze({
      ...issued,
      context: Object.freeze({ ...issued.context, id: "forged" })
    });
    root.admit(view, {
      local: "result",
      payload: {},
      admission: { kind: "correlated", token: forged }
    });
    expect(count).toBe(0);
    expect(failures(root)[0]!.code).toBe("NOT_AUTHORIZED");
  });
});
