/**
 * Discriminating tests of the kernel prototype (migration lot M1).
 *
 * Each block targets one guarantee of docs/theorie.md (§13, annex C).
 * A delivered Channel/Radio would fail most of them: that is the point.
 */

import { type TCausalContext, type TComponentHandle, TransportError } from "@bonsai/kernel";
import { describe, expect, it } from "@jest/globals";
import { boot, click, failures } from "./root.fixtures";

// ── G7 ───────────────────────────────────────────────────────────────────────

describe("G7, I55 — a failing unit is rolled back", () => {
  it("restores journaled state and drops its deferred messages", () => {
    let lines = 0;
    let notified = false;
    const { root, handles } = boot((context) => {
      context.create({
        name: "view",
        listens: [{
          namespace: "cart",
          event: "linesChanged",
          handler: () => {
            notified = true;
          }
        }]
      });
      return context.create({
        name: "cart",
        channel: { namespace: "cart", events: ["linesChanged"] },
        locals: {
          add: (_payload, context) => {
            lines++;
            context.journal(() => {
              lines--;
            });
            context.emit("linesChanged");
            throw new Error("total computation failed");
          }
        }
      });
    });
    root.admit(handles, { local: "add", payload: {}, admission: click });
    expect(lines).toBe(0);
    expect(notified).toBe(false);
    const failure = root.trace.find((entry) => entry.type === "unit-failed");
    expect(failure && failure.type === "unit-failed" && failure.context.originKind).toBe(
      "spontaneous"
    );
  });

  it("forbids local recovery of a Query error", () => {
    let state = 0;
    const { root, handles } = boot((context) => {
      context.create({
        name: "broken",
        channel: {
          namespace: "broken",
          queries: {
            q: () => {
              throw new Error("boom");
            }
          }
        }
      });
      return context.create({
        name: "author",
        queriedNamespaces: ["broken"],
        locals: {
          go: (_payload, context) => {
            state = 1;
            context.journal(() => {
              state = 0;
            });
            try {
              context.query("broken", "q");
            } catch { /* attempted recovery */ }
          }
        }
      });
    });
    root.admit(handles, { local: "go", payload: {}, admission: click });
    expect(state).toBe(0);
    const [error] = failures(root) as TransportError[];
    expect(failures(root)).toHaveLength(1);
    expect(error!.code).toBe("UNRECOVERABLE");
    expect(error!.message).toContain("ne peut pas reprendre localement");
    expect((error!.cause as Error).message).toBe("boom");
  });

  it("I65 — reports a Query error in the trace with the author's causal context, outside the transport; the unit still fails", () => {
    let author!: TCausalContext;
    const delivered: string[] = [];
    const { root, handles } = boot((context) => {
      context.create({
        name: "broken",
        channel: {
          namespace: "broken",
          queries: {
            q: () => {
              throw new Error("boom");
            }
          }
        }
      });
      context.create({
        name: "spy",
        listens: [{
          namespace: "author",
          event: "done",
          handler: () => {
            delivered.push("done");
          }
        }]
      });
      return context.create({
        name: "author",
        queriedNamespaces: ["broken"],
        channel: { namespace: "author", events: ["done"] },
        locals: {
          go: (_payload, context) => {
            author = context.cause;
            context.emit("done");
            context.query("broken", "q");
          }
        }
      });
    });
    const before = root.trace.length;
    root.admit(handles, { local: "go", payload: {}, admission: click });
    const entries = root.trace.slice(before);
    const failure = entries.find((entry) => entry.type === "unit-failed") as Extract<
      (typeof entries)[number],
      { type: "unit-failed" }
    >;
    expect(failure.context).toBe(author);
    expect((failure.error as Error).message).toBe("boom");
    expect(delivered).toEqual([]); // the report is not a message
    expect(
      entries.filter((entry) => entry.type === "delivered").map((context) =>
        context.type === "delivered" && context.name
      )
    ).toEqual(["go"]);
  });

  it("I27 — a Command is refused by the failure of its handler; an Event is a fact a subscriber cannot refuse", () => {
    let total = 0;
    const heard: string[] = [];
    const { root } = boot((context) => {
      context.create({
        name: "cart",
        channel: {
          namespace: "cart",
          events: ["added"],
          commands: {
            add: (payload, context) => {
              const quantity = (payload as { quantity: number }).quantity;
              if (quantity <= 0) throw new Error("refused: quantity must be positive");
              total += quantity;
              context.journal(() => {
                total -= quantity;
              });
              context.emit("added");
            }
          }
        }
      });
      for (const name of ["failing", "other"]) {
        context.create({
          name,
          listens: [{
            namespace: "cart",
            event: "added",
            handler: () => {
              heard.push(name);
              if (name === "failing") throw new Error("cannot refuse a fact");
            }
          }]
        });
      }
      context.trigger(
        "cart",
        "add",
        { quantity: 0 }
      );
      context.trigger(
        "cart",
        "add",
        { quantity: 2 }
      );
    });
    expect(total).toBe(2); // the refused Command left nothing
    expect(heard).toEqual(["failing", "other"]); // only the accepted one produced the Event
    expect(failures(root).map((error) => (error as Error).message)).toEqual([
      "refused: quantity must be positive",
      "cannot refuse a fact"
    ]);
  });

  it("does not publish a component created by a failing unit", () => {
    const { root, handles } = boot((context) =>
      context.create({
        name: "parent",
        queriedNamespaces: ["child"],
        locals: {
          spawn: (_payload, context) => {
            context.create({
              name: "child",
              channel: { namespace: "child", queries: { ping: () => "pong" } }
            });
            throw new Error("abort");
          },
          probe: (_payload, context) => {
            context.query("child", "ping");
          }
        }
      })
    );
    root.admit(handles, { local: "spawn", payload: {}, admission: click });
    root.admit(handles, { local: "probe", payload: {}, admission: click });
    expect((failures(root)[1] as TransportError).code).toBe("UNKNOWN_TARGET");
  });
});

// ── G3, C.2, C.6 ─────────────────────────────────────────────────────────────

describe("G3 and C.6 — reservations bound to a determined subscription", () => {
  function setup() {
    const received: string[] = [];
    let subscriber!: TComponentHandle;
    const { root, handles } = boot((context) =>
      context.create({
        name: "source",
        channel: { namespace: "source", events: ["signalSent"] },
        init: (sourceContext) => {
          subscriber = sourceContext.create({
            name: "sub",
            listens: [{
              namespace: "source",
              event: "signalSent",
              handler: () => received.push("sub")
            }]
          });
        },
        locals: {
          emitThenSpawn: (_payload, context) => {
            context.emit("signalSent");
            context.create({
              name: "late",
              listens: [{
                namespace: "source",
                event: "signalSent",
                handler: () => received.push("late")
              }]
            });
          },
          emitThenKill: (_payload, context) => {
            context.emit("signalSent");
            context.destroy(subscriber);
          },
          killThenFail: (_payload, context) => {
            context.destroy(subscriber);
            throw new Error("cancel");
          },
          failedKillBeforeDelivery: (_payload, context) => {
            context.local("killThenFail");
            context.emit("signalSent");
          }
        }
      })
    );
    return { root, source: handles, received };
  }

  it("does not deliver an Event to a subscription created after the emission", () => {
    const { root, source, received } = setup();
    root.admit(source, { local: "emitThenSpawn", payload: {}, admission: click });
    expect(received).toEqual(["sub"]);
  });

  it("abandons a reservation whose subscriber was destroyed before delivery", () => {
    const { root, source, received } = setup();
    root.admit(source, { local: "emitThenKill", payload: {}, admission: click });
    expect(received).toEqual([]);
    expect(root.trace.some((entry) => entry.type === "delivery-abandoned")).toBe(true);
  });

  it("keeps the reservation when the destruction is cancelled", () => {
    const { root, source, received } = setup();
    root.admit(source, { local: "failedKillBeforeDelivery", payload: {}, admission: click });
    expect(failures(root)).toHaveLength(1);
    expect(received).toEqual(["sub"]);
  });

  it("a cancelled destruction restores every subscription of the subscriber, in subscription order", () => {
    const received: string[] = [];
    let twice!: TComponentHandle;
    const { root, handles } = boot((context) =>
      context.create({
        name: "source",
        channel: { namespace: "source", events: ["signalSent"] },
        init: (sourceContext) => {
          twice = sourceContext.create({
            name: "twice",
            listens: [
              { namespace: "source", event: "signalSent", handler: () => received.push("first") },
              { namespace: "source", event: "signalSent", handler: () => received.push("second") }
            ]
          });
          sourceContext.create({
            name: "once",
            listens: [{
              namespace: "source",
              event: "signalSent",
              handler: () => received.push("third")
            }]
          });
        },
        locals: {
          killThenFail: (_payload, context) => {
            context.destroy(twice);
            throw new Error("cancel");
          },
          emit: (_payload, context) => context.emit("signalSent")
        }
      })
    );
    root.admit(handles, { local: "killThenFail", payload: {}, admission: click });
    root.admit(handles, { local: "emit", payload: {}, admission: click });
    expect(failures(root)).toHaveLength(1);
    expect(received).toEqual(["first", "second", "third"]);
  });

  it("I19 — refuses a destruction by a component that is not the parent (A1.b)", () => {
    let victim!: TComponentHandle;
    const { root, handles } = boot((context) => {
      victim = context.create({ name: "victim" });
      return context.create({
        name: "intruder",
        locals: { kill: (_payload, context) => context.destroy(victim) }
      });
    });
    root.admit(handles, { local: "kill", payload: {}, admission: click });
    expect((failures(root)[0] as TransportError).code).toBe("NOT_OWNER");
  });
});
