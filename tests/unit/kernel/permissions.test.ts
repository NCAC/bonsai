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
  type TCorrelationToken,
  TransportError,
  type TResourceHandle
} from "@bonsai/kernel";
import { beforeEach, describe, expect, it } from "@jest/globals";

beforeEach(() => {
  document.body.innerHTML = `<div id="app"></div>`;
});

function failures(root: Root): TransportError[] {
  return root.trace.filter((entry) => entry.type === "unit-failed").map((context) =>
    (context as { error: unknown }).error as TransportError
  );
}

/**
 * Foundation → Composer → outer View (part "outer") → inner Composer →
 * inner View (part "inner" inside the outer part). A cart Feature counts
 * the Commands it accepts and emits `added`.
 */
function setup() {
  const log: string[] = [];
  let added = 0;
  const tokens: Record<string, TCorrelationToken> = {};
  const handles: Record<string, TComponentHandle> = {};
  const parts: Record<string, TResourceHandle> = {};

  const view = (
    name: string,
    extra: Partial<TComponentDeclaration> = {}
  ): TComponentDeclaration => ({
    name,
    ui: true,
    dom: { click: "click" },
    listens: [{
      namespace: "cart",
      event: "added",
      handler: (_payload, context) => {
        log.push(`${name} sees added`);
        if (name === "outer") context.trigger("cart", "add"); // refused: an Event grants no right (D18)
      }
    }],
    init: (context) => {
      parts[name] = context.resolve(context.designation()!);
    },
    locals: {
      click: (_payload, context) => {
        log.push(`${name} admits click`);
        context.query("cart", "count");
        context.trigger("cart", "add");
      },
      relay: (_payload, context) => {
        context.trigger("cart", "add");
      },
      launder: (_payload, context) => {
        context.simulate(parts[name]!, "click");
      },
      arm: (_payload, context) => {
        tokens[name] = context.correlate();
      },
      result: (_payload, context) => {
        context.trigger("cart", "add");
      }
    },
    ...extra
  });

  const root = new Root({ causalBound: 30, document });
  root.start((context) => {
    context.create({
      name: "cart",
      channel: {
        namespace: "cart",
        events: ["added"],
        queries: { count: () => added },
        commands: {
          add: (_payload, context) => {
            added++;
            context.journal(() => {
              added--;
            });
            context.emit("added");
          }
        }
      }
    });
    context.create({
      name: "foundation",
      init: (foundationContext) => {
        const body = foundationContext.admitDistributable("#app");
        foundationContext.create({
          name: "composer",
          init: (composerContext) => {
            const slot = composerContext.resolve(composerContext.designation()!);
            handles.outer = composerContext.create(
              view("outer", {
                init: (outerContext) => {
                  parts.outer = outerContext.resolve(outerContext.designation()!);
                  outerContext.create({
                    name: "innerComposer",
                    init: (innerComposerContext) => {
                      const innerSlot = innerComposerContext.resolve(
                        innerComposerContext.designation()!
                      );
                      handles.inner = innerComposerContext.create(view("inner"), {
                        part: { resource: innerSlot, portion: "inner" }
                      });
                    }
                  }, { part: { resource: parts.outer, portion: "slot" } });
                }
              }),
              { part: { resource: slot, portion: "outer" } }
            );
          }
        }, { part: { resource: body, portion: "main" } });
      }
    });
  });
  const element = (portion: string) =>
    document.querySelector(`[data-bonsai-part="${portion}"]`) as HTMLElement;
  return { root, log, handles, tokens, element, count: () => added };
}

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
