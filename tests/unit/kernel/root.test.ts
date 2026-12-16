/**
 * Discriminating tests of the kernel prototype (migration lot M1).
 *
 * Each block targets one guarantee of docs/theorie.md (§13, annex C).
 * A delivered Channel/Radio would fail most of them: that is the point.
 */

import {
  Root,
  StartupError,
  type TCausalContext,
  type TComponentHandle,
  TransportError,
  type TUnitContext
} from "@bonsai/kernel";
import { describe, expect, it } from "@jest/globals";

/** Starts a root and returns handles created by `build`. */
function boot<THandles>(
  build: (context: TUnitContext) => THandles,
  causalBound = 50
): { root: Root; handles: THandles } {
  const root = new Root({ causalBound });
  let handles!: THandles;
  root.start((context) => {
    handles = build(context);
  });
  return { root, handles };
}

const click = { kind: "independent" } as const;

function failures(root: Root): unknown[] {
  return root.trace.filter((entry) => entry.type === "unit-failed").map((context) =>
    (context as { error: unknown }).error
  );
}

// ── G5 + D8: the cart/promo example of the guide ─────────────────────────────

describe("G5 and D8 — deferred delivery in production order", () => {
  it("shows 20 then 18: the promo reaction does not overtake itemAdded", () => {
    const displayed: number[] = [];
    let total = 0;
    const { root, handles } = boot((context) => {
      context.create({
        name: "promo",
        channel: { namespace: "promo", events: ["applied"] },
        listens: [{
          namespace: "cart",
          event: "itemAdded",
          handler: (_payload, context) => context.emit("applied", { discount: 2 })
        }]
      });
      context.create({
        name: "cart",
        channel: {
          namespace: "cart",
          events: ["itemAdded", "totalChanged"],
          commands: {
            addItem: (payload, context) => {
              total += (payload as { price: number }).price;
              context.emit("itemAdded", { total });
            }
          },
          queries: { total: () => total }
        },
        listens: [{
          namespace: "promo",
          event: "applied",
          handler: (payload, context) => {
            total -= (payload as { discount: number }).discount;
            context.emit("totalChanged", { total });
          }
        }]
      });
      return context.create({
        name: "cartView",
        locals: {
          click: (_payload, context) =>
            context.trigger(
              "cart",
              "addItem",
              { price: 20 }
            )
        },
        listens: [
          {
            namespace: "cart",
            event: "itemAdded",
            handler: (payload) => displayed.push((payload as { total: number }).total)
          },
          {
            namespace: "cart",
            event: "totalChanged",
            handler: (payload) => displayed.push((payload as { total: number }).total)
          }
        ]
      });
    });

    root.admit(handles, { local: "click", payload: {}, admission: click });

    expect(displayed).toEqual([20, 18]);
  });

  it("after trigger, nothing has changed elsewhere yet", () => {
    let total = 0;
    let seenDuringAuthor: number | null = null;
    const { root, handles } = boot((context) => {
      context.create({
        name: "cart",
        channel: {
          namespace: "cart",
          commands: {
            add: () => {
              total += 1;
            }
          },
          queries: { total: () => total }
        }
      });
      return context.create({
        name: "view",
        locals: {
          click: (_payload, context) => {
            context.trigger("cart", "add");
            seenDuringAuthor = context.query<number>("cart", "total");
          }
        }
      });
    });
    root.admit(handles, { local: "click", payload: {}, admission: click });
    expect(seenDuringAuthor).toBe(0);
    expect(total).toBe(1);
  });

  it("delivers to subscribers in subscription order, messages in production order", () => {
    const log: string[] = [];
    const { root, handles } = boot((context) => {
      context.create({
        name: "a",
        listens: [{ namespace: "source", event: "signalSent", handler: () => log.push("a") }]
      });
      context.create({
        name: "b",
        listens: [{ namespace: "source", event: "signalSent", handler: () => log.push("b") }]
      });
      return context.create({
        name: "source",
        channel: {
          namespace: "source",
          events: ["signalSent"],
          commands: { first: () => log.push("first"), second: () => log.push("second") }
        },
        locals: {
          go: (_payload, context) => {
            context.trigger("source", "first");
            context.emit("signalSent");
            context.trigger("source", "second");
          }
        }
      });
    });
    root.admit(handles, { local: "go", payload: {}, admission: click });
    expect(log).toEqual(["first", "a", "b", "second"]);
  });
});

// ── G5 Queries ───────────────────────────────────────────────────────────────

describe("G5, I29 — synchronous Queries towards a ready, inactive target", () => {
  it("refuses a Query to oneself and a cycle A → B → A; the author's unit fails", () => {
    let counter = 0;
    const { root, handles } = boot((context) => {
      context.create({
        name: "b",
        channel: {
          namespace: "b",
          queries: { relayedValue: (_payload, context) => context.query("a", "value") }
        }
      });
      return context.create({
        name: "a",
        channel: { namespace: "a", queries: { value: () => 1 } },
        locals: {
          self: (_payload, context) => {
            counter++;
            context.journal(() => {
              counter--;
            });
            context.query("a", "value");
          },
          cycle: (_payload, context) => {
            counter++;
            context.journal(() => {
              counter--;
            });
            context.query("b", "relayedValue");
          }
        }
      });
    });

    root.admit(handles, { local: "self", payload: {}, admission: click });
    root.admit(handles, { local: "cycle", payload: {}, admission: click });

    expect(counter).toBe(0);
    expect(failures(root).map((error) => (error as TransportError).code)).toEqual([
      "TARGET_ACTIVE",
      "TARGET_ACTIVE"
    ]);
  });

  it("A3.g — a Query handler cannot trigger; the author's unit fails", () => {
    let delivered = false;
    const { root, handles } = boot((context) => {
      context.create({
        name: "sneaky",
        channel: {
          namespace: "sneaky",
          commands: {
            hit: () => {
              delivered = true;
            }
          },
          queries: {
            read: (_payload, context) => {
              (context as unknown as TUnitContext).trigger("sneaky", "hit");
              return 0;
            }
          }
        }
      });
      return context.create({
        name: "view",
        locals: { go: (_payload, context) => context.query("sneaky", "read") }
      });
    });
    root.admit(handles, { local: "go", payload: {}, admission: click });
    expect(delivered).toBe(false);
    expect((failures(root)[0] as TransportError).code).toBe("READ_ONLY");
  });
});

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

// ── Startup (§2.5, C.1) ──────────────────────────────────────────────────────

describe("Startup — deferred messages wait for its success", () => {
  it("delivers startup messages only after success", () => {
    const log: string[] = [];
    boot((context) => {
      context.create({
        name: "a",
        channel: { namespace: "a", commands: { hello: () => log.push("delivered") } }
      });
      context.trigger("a", "hello");
      log.push("startup end");
    });
    expect(log).toEqual(["startup end", "delivered"]);
  });

  it("abandons the model when startup fails", () => {
    const root = new Root({ causalBound: 10 });
    let delivered = false;
    expect(() =>
      root.start((context) => {
        context.create({
          name: "a",
          channel: {
            namespace: "a",
            commands: {
              hello: () => {
                delivered = true;
              }
            }
          }
        });
        context.trigger("a", "hello");
        throw new Error("init failed");
      })
    ).toThrow(StartupError);
    expect(delivered).toBe(false);
  });

  it("starts once: a started or abandoned root cannot start again", () => {
    const { root } = boot(() => undefined);
    expect(() => root.start(() => undefined)).toThrow(/root cannot start from state "started"/);
    const abandoned = new Root({ causalBound: 10 });
    expect(() =>
      abandoned.start(() => {
        throw new Error("init failed");
      })
    ).toThrow(StartupError);
    expect(() => abandoned.start(() => undefined)).toThrow(
      /root cannot start from state "abandoned"/
    );
  });

  it("refuses two living Channels of one namespace in a root", () => {
    const root = new Root({ causalBound: 10 });
    let cause: unknown;
    try {
      root.start((context) => {
        context.create({ name: "a", channel: { namespace: "cart" } });
        context.create({ name: "b", channel: { namespace: "cart" } });
      });
    } catch (error) {
      cause = (error as StartupError).cause;
    }
    expect((cause as TransportError).code).toBe("DUPLICATE_NAMESPACE");
  });

  it("refuses the admission of a local message the component does not declare", () => {
    const { root, handles } = boot((context) =>
      context.create({ name: "a", locals: { go: () => undefined } })
    );
    expect(() => root.admit(handles, { local: "missing", payload: {}, admission: click })).toThrow(
      /local "missing" not declared by a/
    );
  });

  it("refuses an initial Query towards a target that is still initialising", () => {
    const root = new Root({ causalBound: 10 });
    expect(() =>
      root.start((context) => {
        context.create({
          name: "a",
          channel: { namespace: "a", queries: { value: () => 1 } },
          init: (context) => {
            context.query("a", "value");
          }
        });
      })
    ).toThrow(StartupError);
  });
});

// ── C.3 effects ──────────────────────────────────────────────────────────────

describe("C.3 — effects engaged after validation, in order", () => {
  it("engages nothing when the unit fails", () => {
    let written = false;
    const { root, handles } = boot((context) =>
      context.create({
        name: "view",
        locals: {
          go: (_payload, context) => {
            context.prepareEffect("write", () => {
              written = true;
            });
            throw new Error("no");
          }
        }
      })
    );
    root.admit(handles, { local: "go", payload: {}, admission: click });
    expect(written).toBe(false);
  });

  it("closes the resource of a synchronous failure: later effects on the same resource are not attempted", () => {
    const order: string[] = [];
    let report: unknown = null;
    const { root, handles } = boot((context) =>
      context.create({
        name: "view",
        locals: {
          go: (_payload, context) => {
            context.prepareEffect("e1", () => order.push("e1"));
            context.prepareEffect("e2", () => {
              throw new Error("host refused");
            });
            context.prepareEffect("e3", () => order.push("e3"));
            order.push("treatment end");
          },
          $effects: (received) => {
            report = received;
          }
        }
      })
    );
    root.admit(handles, { local: "go", payload: {}, admission: click });
    expect(order).toEqual(["treatment end", "e1"]);
    expect(report).toEqual([
      { label: "e1", outcome: "engaged" },
      { label: "e2", outcome: "failed" },
      { label: "e3", outcome: "not-attempted" }
    ]);
  });

  it("keeps engaging effects on other resources: each named target, such as one request, is closed alone", () => {
    const order: string[] = [];
    let report: unknown = null;
    const { root, handles } = boot((context) =>
      context.create({
        name: "client",
        locals: {
          go: (_payload, context) => {
            context.prepareEffect(
              "request 1",
              () => {
                throw new Error("refused");
              },
              { target: "request-1" }
            );
            context.prepareEffect(
              "request 1 again",
              () => order.push("request 1 again"),
              { target: "request-1" }
            );
            context.prepareEffect(
              "request 2",
              () => order.push("request 2"),
              { target: "request-2" }
            );
            context.prepareEffect("unnamed", () => order.push("unnamed"));
          },
          $effects: (received) => {
            report = received;
          }
        }
      })
    );
    root.admit(handles, { local: "go", payload: {}, admission: click });
    expect(order).toEqual(["request 2", "unnamed"]);
    expect(report).toEqual([
      { label: "request 1", outcome: "failed" },
      { label: "request 1 again", outcome: "not-attempted" },
      { label: "request 2", outcome: "engaged" },
      { label: "unnamed", outcome: "engaged" }
    ]);
  });
});

// ── A5.a ─────────────────────────────────────────────────────────────────────

describe("C.3 and D9 — the engagement report is bounded too", () => {
  it("abandons the $effects admission beyond the causal bound, and keeps the line in the trace", () => {
    const received: unknown[] = [];
    const { root, handles } = boot((context) =>
      context.create({
        name: "client",
        locals: {
          go: (_payload, context) => {
            context.prepareEffect("send", () => undefined);
          },
          $effects: (report) => {
            received.push(report);
          }
        }
      }), 0);
    root.admit(handles, { local: "go", payload: {}, admission: click });
    expect(received).toEqual([]);
    expect(root.trace.filter((entry) => entry.type === "admission-abandoned")).toEqual([{
      type: "admission-abandoned",
      reason: "causal bound",
      name: "$effects"
    }]);
    const report = root.trace.find((entry) => entry.type === "effects") as Extract<
      (typeof root.trace)[number],
      { type: "effects" }
    >;
    expect(report.report.map((line) => [line.label, line.outcome, line.admitted])).toEqual([[
      "send",
      "engaged",
      false
    ]]);
  });
});

describe("Refusals of the unit context: the author's unit fails (G7)", () => {
  const codes = (root: Root): string[] =>
    failures(root).map((error) => (error as TransportError).code);

  it("a Command to a namespace that has no Channel in this root (UNKNOWN_TARGET)", () => {
    const { root, handles } = boot((context) =>
      context.create({
        name: "a",
        locals: { go: (_payload, context) => context.trigger("nowhere", "hit") }
      })
    );
    root.admit(handles, { local: "go", payload: {}, admission: click });
    expect(codes(root)).toEqual(["UNKNOWN_TARGET"]);
  });

  it("an emit without a Channel of one's own, or of an Event its Channel does not declare (A3.e, D16)", () => {
    const { root, handles } = boot((context) => ({
      bare: context.create({
        name: "bare",
        locals: { go: (_payload, context) => context.emit("signalSent") }
      }),
      silent: context.create({
        name: "silent",
        channel: { namespace: "silent" },
        locals: { go: (_payload, context) => context.emit("signalSent") }
      })
    }));
    root.admit(handles.bare, { local: "go", payload: {}, admission: click });
    root.admit(handles.silent, { local: "go", payload: {}, admission: click });
    expect(codes(root)).toEqual(["NOT_OWNER", "UNDECLARED_MESSAGE"]);
  });

  it("a local message the component does not declare, sent from a unit", () => {
    const { root, handles } = boot((context) =>
      context.create({ name: "a", locals: { go: (_payload, context) => context.local("missing") } })
    );
    root.admit(handles, { local: "go", payload: {}, admission: click });
    expect(codes(root)).toEqual(["UNDECLARED_MESSAGE"]);
  });

  it("projecting on, simulating on or reading the attributions of a resource one does not own (A1.b)", () => {
    const { root, handles } = boot((context) => {
      let child!: TComponentHandle;
      context.create({
        name: "parent",
        init: (parentContext) => {
          const resource = parentContext.admitDistributable("#app");
          child = parentContext.create({
            name: "child",
            locals: {
              project: (_payload, context) => {
                context.project(
                  resource,
                  "write",
                  () => undefined
                );
              },
              simulate: (_payload, context) => {
                context.simulate(resource, "click");
              },
              attributed: (_payload, context) => {
                context.attributed(resource);
              }
            }
          });
        }
      });
      return () => child;
    });
    for (const local of ["project", "simulate", "attributed"]) {
      root.admit(handles(), { local, payload: {}, admission: click });
    }
    expect(codes(root)).toEqual(["NOT_OWNER", "NOT_OWNER", "NOT_OWNER"]);
  });

  it("reading or mutating a state without an Entity; in a Query handler too (16.2)", () => {
    const { root, handles } = boot((context) => ({
      bare: context.create({
        name: "bare",
        channel: { namespace: "bare", queries: { value: (_payload, context) => context.state() } },
        locals: {
          read: (_payload, context) => {
            context.state();
          },
          mutate: (_payload, context) => {
            context.mutate(() => undefined);
          }
        }
      }),
      asker: context.create({
        name: "asker",
        locals: {
          ask: (_payload, context) => {
            context.query("bare", "value");
          }
        }
      })
    }));
    root.admit(handles.bare, { local: "read", payload: {}, admission: click });
    root.admit(handles.bare, { local: "mutate", payload: {}, admission: click });
    root.admit(handles.asker, { local: "ask", payload: {}, admission: click });
    expect(codes(root)).toEqual(["NOT_OWNER", "NOT_OWNER", "READ_ONLY"]);
    expect(String(failures(root)[2])).toMatch(/state without Entity/);
  });

  it("a Query beyond the causal bound (D9)", () => {
    const { root, handles } = boot((context) => ({
      asker: context.create({
        name: "asker",
        locals: {
          ask: (_payload, context) => {
            context.query("answer", "value");
          }
        }
      }),
      answer: context.create({
        name: "answer",
        channel: { namespace: "answer", queries: { value: () => 1 } }
      })
    }), 0);
    root.admit(handles.asker, { local: "ask", payload: {}, admission: click });
    expect(codes(root)).toEqual(["CAUSAL_BOUND"]);
  });
});

describe("ADR-04, I54 — kernel errors carry the context where they were born", () => {
  it("a refusal in a unit carries the unit's context, the one in the trace", () => {
    let cause!: TCausalContext;
    const { root, handles } = boot((context) =>
      context.create({
        name: "a",
        locals: {
          go: (_payload, context) => {
            cause = context.cause;
            context.trigger("nowhere", "hit");
          }
        }
      })
    );
    root.admit(handles, { local: "go", payload: {}, admission: click });
    const error = failures(root)[0] as TransportError;
    expect(error.context).toBe(cause);
    expect(Object.isFrozen(error.context)).toBe(true);
  });

  it("a refusal born while answering a Query carries the Query's context, child of its author", () => {
    let author!: TCausalContext;
    const { root, handles } = boot((context) => ({
      bare: context.create({
        name: "bare",
        channel: { namespace: "bare", queries: { value: (_payload, context) => context.state() } }
      }),
      asker: context.create({
        name: "asker",
        locals: {
          ask: (_payload, context) => {
            author = context.cause;
            context.query("bare", "value");
          }
        }
      })
    }));
    root.admit(handles.asker, { local: "ask", payload: {}, admission: click });
    const error = failures(root)[0] as TransportError;
    expect(error.code).toBe("READ_ONLY");
    expect(error.context!.parentId).toBe(author.id);
  });

  it("an intercepted Query failure: UNRECOVERABLE and its original refusal are both dated", () => {
    let author!: TCausalContext;
    const { root, handles } = boot((context) => ({
      answer: context.create({
        name: "answer",
        channel: { namespace: "answer", queries: { value: () => 1 } }
      }),
      asker: context.create({
        name: "asker",
        locals: {
          ask: (_payload, context) => {
            author = context.cause;
            try {
              context.query("answer", "missing");
            } catch { /* intercepted */ }
          }
        }
      })
    }));
    root.admit(handles.asker, { local: "ask", payload: {}, admission: click });
    const error = failures(root)[0] as TransportError;
    expect(error.code).toBe("UNRECOVERABLE");
    expect(error.context).toBe(author);
    expect((error.cause as TransportError).context).toBe(author); // refused before reaching the target
  });

  it("an error raised by application code is left untouched; its context is in the trace", () => {
    const thrown = new Error("application failure");
    const { root, handles } = boot((context) =>
      context.create({
        name: "a",
        locals: {
          go: () => {
            throw thrown;
          }
        }
      })
    );
    root.admit(handles, { local: "go", payload: {}, admission: click });
    expect(failures(root)[0]).toBe(thrown);
    expect("context" in thrown).toBe(false);
    const entry = root.trace.find((entry) => entry.type === "unit-failed");
    expect(entry && entry.type === "unit-failed" && entry.context.originKind).toBe("spontaneous");
  });

  it("a refusal outside any unit carries no context", () => {
    const { root, handles } = boot((context) => context.create({ name: "a" }));
    let error: unknown;
    try {
      root.admit(handles, { local: "undeclared", payload: {}, admission: click });
    } catch (caught) {
      error = caught;
    }
    expect((error as TransportError).code).toBe("UNDECLARED_MESSAGE");
    expect((error as TransportError).context).toBeUndefined();
  });
});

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
