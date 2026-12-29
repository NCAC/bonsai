/**
 * Discriminating tests of the kernel prototype (migration lot M1).
 *
 * Each block targets one guarantee of docs/theorie.md (§13, annex C).
 * A delivered Channel/Radio would fail most of them: that is the point.
 */

import { type TCausalContext, TransportError, type TUnitContext } from "@bonsai/kernel";
import { describe, expect, it } from "@jest/globals";
import { boot, click, failures } from "./root.fixtures";

// ── G2 ───────────────────────────────────────────────────────────────────────

describe("G2 — values captured by copy, without mutable alias", () => {
  it("isolates the recipient from later mutations and freezes what it receives", () => {
    let received: { items: string[] } | null = null;
    const { root, handles } = boot((context) => {
      context.create({
        name: "view",
        listens: [{
          namespace: "cart",
          event: "signalSent",
          handler: (payload) => {
            received = payload as { items: string[] };
          }
        }]
      });
      return context.create({
        name: "cart",
        channel: { namespace: "cart", events: ["signalSent"] },
        locals: {
          go: (_payload, context) => {
            const value = { items: ["a"] };
            context.emit("signalSent", value);
            value.items.push("b");
          }
        }
      });
    });
    root.admit(handles, { local: "go", payload: {}, admission: click });
    expect(received).toEqual({ items: ["a"] });
    expect(Object.isFrozen(received)).toBe(true);
  });

  it("refuses a payload carrying a function (A3.d)", () => {
    const { root, handles } = boot((context) =>
      context.create({
        name: "cart",
        channel: { namespace: "cart", events: ["signalSent"] },
        locals: { go: (_payload, context) => context.emit("signalSent", { callback: () => 0 }) }
      })
    );
    root.admit(handles, { local: "go", payload: {}, admission: click });
    expect((failures(root)[0] as TransportError).code).toBe("NOT_CAPTURABLE");
  });
});

// ── G6 ───────────────────────────────────────────────────────────────────────

describe("G6 — two roots never exchange messages", () => {
  it("keeps two `cart` Channels apart", () => {
    const counts = { one: 0, two: 0 };
    const make = (key: "one" | "two") =>
      boot((context) => {
        context.create({
          name: "cart",
          channel: {
            namespace: "cart",
            commands: {
              add: () => {
                counts[key]++;
              }
            }
          }
        });
        return context.create({
          name: "view",
          locals: { click: (_payload, context) => context.trigger("cart", "add") }
        });
      });
    const one = make("one");
    make("two");
    one.root.admit(one.handles, { local: "click", payload: {}, admission: click });
    expect(counts).toEqual({ one: 1, two: 0 });
  });
});

// ── G8 ───────────────────────────────────────────────────────────────────────

describe("G8, I7, I8 — causal contexts created by the kernel", () => {
  it("qualifies startup as an origin of its own: a startup message is its child", () => {
    let start!: TCausalContext;
    let delivered!: TCausalContext;
    boot((context) => {
      start = context.cause;
      context.create({
        name: "a",
        channel: {
          namespace: "a",
          commands: {
            hello: (_payload, context) => {
              delivered = context.cause;
            }
          }
        }
      });
      context.trigger("a", "hello");
    });
    expect([start.originKind, start.parentId, start.depth]).toEqual(["startup", null, 0]);
    expect([delivered.parentId, delivered.originId, delivered.depth]).toEqual([
      start.id,
      start.id,
      1
    ]);
    expect(Object.isFrozen(delivered)).toBe(true); // the application cannot rewrite it
  });

  it("chains click → Command → Event, keeps the author's context after a Query, continues a correlated result", () => {
    const seen: Record<string, TCausalContext> = {};
    let token!: ReturnType<TUnitContext["correlate"]>;
    const { root, handles } = boot((context) => {
      const cart = context.create({
        name: "cart",
        channel: {
          namespace: "cart",
          events: ["added"],
          commands: {
            add: (_payload, context) => {
              seen.command = context.cause;
              token = context.correlate();
            }
          },
          queries: { total: () => 0 }
        },
        locals: {
          confirmed: (_payload, context) => {
            seen.result = context.cause;
            context.emit("added");
          }
        }
      });
      const view = context.create({
        name: "view",
        queriedNamespaces: ["cart"],
        listens: [{
          namespace: "cart",
          event: "added",
          handler: (_payload, context) => {
            seen.event = context.cause;
          }
        }],
        locals: {
          click: (_payload, context) => {
            seen.click = context.cause;
            context.query("cart", "total");
            context.trigger("cart", "add");
          }
        }
      });
      return { cart, view };
    });

    root.admit(handles.view, { local: "click", payload: {}, admission: click });
    // the network response arrives later: a provoked fact, correlated (G8)
    root.admit(handles.cart, {
      local: "confirmed",
      payload: { ok: true },
      admission: { kind: "correlated", token }
    });

    expect(seen.click!.originKind).toBe("spontaneous");
    expect(seen.click!.depth).toBe(0);
    expect(seen.command!.parentId).toBe(seen.click!.id); // not the Query's context
    expect(seen.result!.parentId).toBe(seen.command!.id); // correlated continuation
    expect(seen.event!.parentId).toBe(seen.result!.id);
    expect(new Set([seen.command!.originId, seen.result!.originId, seen.event!.originId])).toEqual(
      new Set([seen.click!.id])
    );
  });

  it("qualifies an uncorrelatable notification as an unknown origin", () => {
    let cause!: TCausalContext;
    const { root, handles } = boot((context) =>
      context.create({
        name: "viewport",
        locals: {
          resized: (_payload, context) => {
            cause = context.cause;
          }
        }
      })
    );
    root.admit(handles, {
      local: "resized",
      payload: { width: 800 },
      admission: { kind: "unknown" }
    });
    expect(cause.originKind).toBe("unknown");
    expect(cause.parentId).toBeNull();
  });

  it("refuses a result routed to another occurrence", () => {
    let token!: ReturnType<TUnitContext["correlate"]>;
    let reached = false;
    const { root, handles } = boot((context) => ({
      a: context.create({
        name: "a",
        locals: {
          arm: (_payload, context) => {
            token = context.correlate();
          }
        }
      }),
      b: context.create({
        name: "b",
        locals: {
          result: () => {
            reached = true;
          }
        }
      })
    }));
    root.admit(handles.a, { local: "arm", payload: {}, admission: click });
    root.admit(handles.b, {
      local: "result",
      payload: {},
      admission: { kind: "correlated", token }
    });
    expect(reached).toBe(false);
    expect(root.trace.some((entry) => entry.type === "admission-abandoned")).toBe(true);
  });
});

// ── D9 ───────────────────────────────────────────────────────────────────────

describe("D9, I9 — causal depth bound", () => {
  it("refuses an Event beyond the bound before reserving any branch", () => {
    const reached: string[] = [];
    const { root, handles } = boot((context) => {
      const cart = context.create({
        name: "cart",
        channel: { namespace: "cart", events: ["added"] },
        locals: {
          go: (_payload, context) => {
            context.emit("added");
          }
        }
      });
      for (const name of ["s1", "s2"]) {
        context.create({
          name,
          listens: [{
            namespace: "cart",
            event: "added",
            handler: () => {
              reached.push(name);
            }
          }]
        });
      }
      return cart;
    }, 0);
    root.admit(handles, { local: "go", payload: {}, admission: click });
    expect(reached).toEqual([]);
    expect((failures(root)[0] as TransportError).code).toBe("CAUSAL_BOUND");
  });

  it("gives every branch of an Event the same depth: the fan-out does not deepen the chain", () => {
    const depths: number[] = [];
    const { root, handles } = boot((context) => {
      const cart = context.create({
        name: "cart",
        channel: { namespace: "cart", events: ["added"] },
        locals: {
          go: (_payload, context) => {
            context.emit("added");
          }
        }
      });
      for (const name of ["s1", "s2", "s3"]) {
        context.create({
          name,
          listens: [{
            namespace: "cart",
            event: "added",
            handler: (_payload, context) => {
              depths.push(context.cause.depth);
            }
          }]
        });
      }
      return cart;
    }, 1);
    root.admit(handles, { local: "go", payload: {}, admission: click });
    expect(depths).toEqual([1, 1, 1]);
  });

  it("refuses at submission beyond the bound and rolls the refusing unit back", () => {
    let validated = 0;
    let depthReached = -1;
    let token!: ReturnType<TUnitContext["correlate"]>;
    const { root, handles } = boot((context) =>
      context.create({
        name: "loop",
        locals: {
          again: (_payload, context) => {
            validated++;
            context.journal(() => {
              validated--;
            });
            depthReached = context.cause.depth;
            token = context.correlate();
            context.local("again");
          },
          result: () => undefined
        }
      }), 3);

    root.admit(handles, { local: "again", payload: {}, admission: click });

    expect(depthReached).toBe(3); // depths 0, 1, 2, 3 ran
    expect(validated).toBe(3); // the depth-3 unit was rolled back
    expect((failures(root)[0] as TransportError).code).toBe("CAUSAL_BOUND");

    // a correlated result of the depth-3 context would be depth 4: abandoned at the preamble
    root.admit(handles, { local: "result", payload: {}, admission: { kind: "correlated", token } });
    expect(root.trace.filter((entry) => entry.type === "admission-abandoned")).toHaveLength(1);
  });
});
