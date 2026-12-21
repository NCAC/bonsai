/**
 * @jest-environment jsdom
 */

/**
 * Discriminating tests of the kernel prototype, lot M5: admission of host
 * events in parts (D10, A5.d), qualification by the closed world (C.4), and
 * the right of the user interface to command according to the trigger (D18).
 */

import {
  Root,
  StartupError,
  type TComponentDeclaration,
  type TComponentHandle,
  TransportError,
  type TResourceHandle
} from "@bonsai/kernel";
import { beforeEach, describe, expect, it } from "@jest/globals";
import { failures, setup } from "./permissions.fixtures";

beforeEach(() => {
  document.body.innerHTML = `<div id="app"></div>`;
});

describe("M5 — closed world (C.4, I8): a simulated occurrence is correlated, never independent", () => {
  it("does not launder an Event reaction through a simulated click", () => {
    const root = new Root({ causalBound: 20, document });
    let count = 0;
    let view!: TComponentHandle;
    let part!: TResourceHandle;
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
      context.create({
        name: "foundation",
        init: (foundationContext) => {
          const body = foundationContext.admitDistributable("#app");
          view = foundationContext.create({
            name: "view",
            ui: true,
            dom: { click: "click" },
            init: (viewContext) => {
              part = viewContext.resolve(viewContext.designation()!);
            },
            listens: [{
              namespace: "cart",
              event: "added",
              handler: (_payload, context) => {
                if (count === 1) context.simulate(part, "click");
              }
            }],
            locals: {
              click: (_payload, context) => context.trigger("cart", "add"),
              go: (_payload, context) => context.simulate(part, "click")
            }
          }, { part: { resource: body, portion: "view" } });
        }
      });
    });
    (document.querySelector("[data-bonsai-part=\"view\"]") as HTMLElement).click(); // user click: count 1
    expect(count).toBe(1);
    // the reaction to `added` simulated a click: correlated to an Event reaction → refused
    expect(failures(root)[0]!.code).toBe("NOT_AUTHORIZED");
    const clicks = root.trace.filter((entry) =>
      entry.type === "delivered" && entry.name === "click"
    ).map((entry) => entry.type === "delivered" && entry.context.originKind);
    expect(clicks).toEqual(["spontaneous", "spontaneous"]); // second is a continuation of the first origin, not a new one
    const second = root.trace.filter((entry) =>
      entry.type === "delivered" && entry.name === "click"
    )[1]!;
    expect(second.type === "delivered" && second.context.parentId).not.toBeNull();
    void view;
  });

  it("accepts a simulated click inside an authorized reaction, as its continuation", () => {
    const { root, handles, count } = setup();
    root.admit(handles.inner!, {
      local: "launder",
      payload: {},
      admission: { kind: "independent" }
    }); // an authorized reaction simulates a click
    expect(count()).toBe(1); // the simulated click commanded
    // the only refusal is the outer View's reaction to `added`
    expect(
      root.trace.filter((entry) => entry.type === "unit-failed").map((context) =>
        context.type === "unit-failed" && context.owner
      )
    ).toEqual(["outer"]);
  });

  it("cannot tell an uncoordinated script from a user (documented limit, B.2)", () => {
    const { element, count } = setup();
    element("inner").dispatchEvent(new window.Event("click", { bubbles: true })); // raw call, outside Bonsai
    expect(count()).toBe(1);
  });
});

describe("A4.b — the domain neither addresses nor receives a Channel of the user interface", () => {
  const uiAdapter: TComponentDeclaration = {
    name: "adapter",
    ui: true,
    channel: { namespace: "ui", events: ["inputChanged"] }
  };

  function startupCode(
    build: (context: Parameters<Parameters<Root["start"]>[0]>[0]) => void
  ): string {
    const root = new Root({ causalBound: 10 });
    try {
      root.start(build);
    } catch (error) {
      if (error instanceof StartupError) return (error.cause as TransportError).code;
      throw error;
    }
    return "started";
  }

  it("refuses a domain component that subscribes to a Channel of the interface created before it", () => {
    const code = startupCode((context) => {
      context.create(uiAdapter);
      context.create({
        name: "feature",
        listens: [{ namespace: "ui", event: "inputChanged", handler: () => undefined }]
      });
    });
    expect(code).toBe("NOT_AUTHORIZED");
  });

  it("refuses it as well when the Channel of the interface is created after the subscription", () => {
    const code = startupCode((context) => {
      context.create({
        name: "feature",
        listens: [{ namespace: "ui", event: "inputChanged", handler: () => undefined }]
      });
      context.create(uiAdapter);
    });
    expect(code).toBe("NOT_AUTHORIZED");
  });

  it("accepts a component of the interface that subscribes to a Channel of the interface", () => {
    const code = startupCode((context) => {
      context.create(uiAdapter);
      context.create({
        name: "view",
        ui: true,
        listens: [{ namespace: "ui", event: "inputChanged", handler: () => undefined }]
      });
    });
    expect(code).toBe("started");
  });

  it("accepts a domain component that subscribes to a Channel of the domain, and a View that subscribes to the domain", () => {
    const code = startupCode((context) => {
      context.create({ name: "cart", channel: { namespace: "cart", events: ["added"] } });
      context.create({
        name: "promo",
        listens: [{ namespace: "cart", event: "added", handler: () => undefined }]
      });
      context.create({
        name: "view",
        ui: true,
        listens: [{ namespace: "cart", event: "added", handler: () => undefined }]
      });
    });
    expect(code).toBe("started");
  });
});
