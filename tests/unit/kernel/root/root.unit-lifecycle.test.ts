/**
 * Discriminating tests of the kernel prototype (migration lot M1).
 *
 * Each block targets one guarantee of docs/theorie.md (§13, annex C).
 * A delivered Channel/Radio would fail most of them: that is the point.
 */

import { Root, type TComponentHandle, TransportError, type TUnitContext } from "@bonsai/kernel";
import { describe, expect, it } from "@jest/globals";
import { boot, click, failures } from "./root.fixtures";

describe("C.6 — a delivery whose target is gone is abandoned, not run", () => {
  it("a Command whose Channel was destroyed before its delivery", () => {
    let hits = 0;
    let child!: TComponentHandle;
    const { root, handles } = boot((context) =>
      context.create({
        name: "parent",
        init: (parentContext) => {
          child = parentContext.create({
            name: "child",
            channel: {
              namespace: "child",
              commands: {
                hit: () => {
                  hits++;
                }
              }
            }
          });
        },
        locals: {
          go: (_payload, context) => {
            context.trigger("child", "hit");
            context.destroy(child);
          }
        }
      })
    );
    root.admit(handles, { local: "go", payload: {}, admission: click });
    expect(hits).toBe(0);
    expect(
      root.trace.filter((entry) => entry.type === "delivery-abandoned").map((context) =>
        (context as { reason: string }).reason
      )
    ).toEqual(["channel destroyed"]);
    expect(failures(root)).toEqual([]);
  });

  it("a local message whose recipient was destroyed by a delivery that came before it", () => {
    let next = 0;
    let child!: TComponentHandle;
    const { root } = boot((context) =>
      context.create({
        name: "parent",
        channel: {
          namespace: "parent",
          commands: { kill: (_payload, context) => context.destroy(child) }
        },
        init: (parentContext) => {
          child = parentContext.create({
            name: "child",
            locals: {
              go: (_payload, context) => {
                context.trigger("parent", "kill");
                context.local("next");
              },
              next: () => {
                next++;
              }
            }
          });
        }
      })
    );
    root.admit(child, { local: "go", payload: {}, admission: click });
    expect(next).toBe(0);
    expect(
      root.trace.filter((entry) => entry.type === "delivery-abandoned").map((context) =>
        (context as { reason: string }).reason
      )
    ).toEqual(["recipient destroyed"]);
  });
});

describe("A5.a, I66 — no operation outside a validation unit", () => {
  it("refuses a context kept and used after its unit (e.g. in a .then())", () => {
    let kept!: TUnitContext;
    const { root, handles } = boot((context) => {
      context.create({
        name: "cart",
        channel: { namespace: "cart", commands: { add: () => undefined } }
      });
      return context.create({
        name: "view",
        locals: {
          go: (_payload, context) => {
            kept = context;
          }
        }
      });
    });
    root.admit(handles, { local: "go", payload: {}, admission: click });
    expect(() => kept.trigger("cart", "add")).toThrow(TransportError);
  });

  it("a local message whose handler left the declaration after its admission", () => {
    let later = 0;
    const locals: Record<string, (payload: unknown, context: TUnitContext) => void> = {
      go: (_payload, context) => {
        context.local("later");
        delete locals.later;
      },
      later: () => {
        later++;
      }
    };
    const { root, handles } = boot((context) => context.create({ name: "owner", locals }));
    root.admit(handles, { local: "go", payload: {}, admission: click });
    expect(later).toBe(0);
    expect(
      root.trace.filter((entry) => entry.type === "delivery-abandoned").map((context) =>
        (context as { reason: string }).reason
      )
    ).toEqual(["no declared handler"]);
    expect(failures(root)).toEqual([]);
  });
});

// ── ADR-35 ───────────────────────────────────────────────────────────────────

describe("ADR-35 — synchronous drain, long units reported", () => {
  it("finishes the whole chain before admit returns", () => {
    const log: string[] = [];
    const { root, handles } = boot((context) => {
      context.create({
        name: "b",
        channel: {
          namespace: "b",
          events: ["done"],
          commands: {
            step: (_payload, context) => {
              log.push("b");
              context.emit("done");
            }
          }
        }
      });
      context.create({
        name: "c",
        listens: [{ namespace: "b", event: "done", handler: () => log.push("c") }]
      });
      return context.create({
        name: "a",
        locals: {
          go: (_payload, context) => {
            log.push("a");
            context.trigger("b", "step");
          }
        }
      });
    });
    root.admit(handles, { local: "go", payload: {}, admission: click });
    expect(log).toEqual(["a", "b", "c"]);
  });

  it("reports a unit and a drain beyond the threshold, without changing behaviour", () => {
    let clock = 0;
    const root = new Root({ causalBound: 10, longUnitMs: 50, now: () => clock });
    let view!: TComponentHandle;
    root.start((context) => {
      context.create({
        name: "fast",
        channel: {
          namespace: "fast",
          commands: {
            go: () => {
              clock += 10;
            }
          }
        }
      });
      view = context.create({
        name: "slowView",
        locals: {
          render: (_payload, context) => {
            clock += 80;
            context.trigger("fast", "go");
          }
        }
      });
    });
    root.admit(view, { local: "render", payload: {}, admission: click });
    const longUnits = root.trace.filter((entry) => entry.type === "long-unit");
    const longDrains = root.trace.filter((entry) => entry.type === "long-drain");
    expect(longUnits).toHaveLength(1);
    expect(longUnits[0]).toMatchObject({ owner: "slowView", durationMs: 80 });
    expect(longDrains).toHaveLength(1);
    expect(longDrains[0]).toMatchObject({ units: 2, durationMs: 90 });
  });
});
