/**
 * Discriminating tests of the kernel prototype, lot M2: Entity on the unit
 * journal, business invariants at the end of each validation unit, startup
 * from a Manifest with initial dependencies.
 */

import {
  InvariantError,
  ManifestError,
  Root,
  StartupError,
  type TComponentHandle,
  type TEntityDefinition,
  type TManifestEntry,
  TransportError
} from "@bonsai/kernel";
import { describe, expect, it } from "@jest/globals";

type TCart = { lines: number[]; total: number };

const cartEntity: TEntityDefinition<TCart> = {
  name: "cart",
  initial: { lines: [], total: 0 },
  invariants: [{
    name: "total = somme des lignes",
    check: (state) => state.total === state.lines.reduce((total, line) => total + line, 0)
  }]
};

const click = { kind: "independent" } as const;

function failures(root: Root): unknown[] {
  return root.trace.filter((entry) => entry.type === "unit-failed").map((context) =>
    (context as { error: unknown }).error
  );
}

/** A cart Feature whose commands exercise the Entity. */
function cartDeclaration(log: string[] = []): TManifestEntry {
  return {
    name: "cart",
    queriedNamespaces: ["tax"],
    entity: cartEntity,
    channel: {
      namespace: "cart",
      events: ["linesChanged"],
      queries: { total: (_payload, context) => context.state<TCart>().total },
      commands: {
        // correct: keeps the invariant
        add: (payload, context) => {
          context.mutate<TCart>((draft) => {
            draft.lines.push(payload as number);
            draft.total += payload as number;
          });
          context.emit("linesChanged");
        },
        // mutation then exception
        addThenCrash: (payload, context) => {
          context.mutate<TCart>((draft) => {
            draft.lines.push(payload as number);
            draft.total += payload as number;
          });
          context.emit("linesChanged");
          throw new Error("crash after mutation");
        },
        // forgets to update the total: invariant violated at the end
        addBroken: (payload, context) => {
          context.mutate<TCart>((draft) => {
            draft.lines.push(payload as number);
          });
          context.emit("linesChanged");
        },
        // breaks the invariant temporarily, consults another Feature, then restores it
        addInTwoSteps: (payload, context) => {
          context.mutate<TCart>((draft) => {
            draft.lines.push(payload as number);
          });
          const rate = context.query<number>("tax", "rate");
          log.push(`rate ${rate}`);
          context.mutate<TCart>((draft) => {
            draft.total += payload as number;
          });
        },
        // writes the frozen state directly: refused (garde A0.c / G7)
        hack: (_payload, context) => {
          (context.state<TCart>() as { total: number }).total = 99;
        }
      }
    }
  };
}

/** Starts tax, cart and a view; returns helpers to drive the view. */
function start(log: string[] = []) {
  const root = new Root({ causalBound: 20 });
  const seen: number[] = [];
  let view!: TComponentHandle;
  root.start((context) => {
    context.create({ name: "tax", channel: { namespace: "tax", queries: { rate: () => 20 } } });
    context.create(cartDeclaration(log));
    view = context.create({
      name: "cartView",
      queriedNamespaces: ["cart"],
      listens: [{
        namespace: "cart",
        event: "linesChanged",
        handler: (_payload, context) => {
          seen.push(context.query<number>("cart", "total"));
        }
      }],
      locals: {
        send: (payload, context) => {
          const [cmd, value] = payload as [string, number];
          context.trigger(
            "cart",
            cmd,
            value
          );
        },
        read: (_payload, context) => {
          seen.push(context.query<number>("cart", "total"));
        }
      }
    });
  });
  const send = (command: string, value = 0) =>
    root.admit(view, { local: "send", payload: [command, value], admission: click });
  const read = () => root.admit(view, { local: "read", payload: {}, admission: click });
  return { root, seen, send, read };
}

describe("M2 — Entity journaled in the validation unit (G7)", () => {
  it("restores the state when the unit fails after a successful mutation", () => {
    const { root, seen, send, read } = start();
    send("add", 10);
    send("addThenCrash", 5);
    read();
    expect(seen).toEqual([10, 10]); // changed after add; then read: still 10
    expect((failures(root)[0] as Error).message).toBe("crash after mutation");
  });

  it("refuses a direct write to the frozen state", () => {
    const { root, seen, send, read } = start();
    send("hack");
    read();
    expect(seen).toEqual([0]);
    expect(failures(root)[0]).toBeInstanceOf(TypeError);
  });

  it("forbids mutating an Entity while answering a Query (A3.g)", () => {
    const root = new Root({ causalBound: 10 });
    let view!: TComponentHandle;
    root.start((context) => {
      context.create({
        name: "counter",
        entity: { name: "counter", initial: { n: 0 } },
        channel: {
          namespace: "counter",
          queries: {
            peek: (_payload, context) => {
              (context as unknown as { mutate: (recipe: (draft: { n: number }) => void) => void })
                .mutate((draft) => {
                  draft.n++;
                });
              return 0;
            }
          }
        }
      });
      view = context.create({
        name: "view",
        queriedNamespaces: ["counter"],
        locals: { go: (_payload, context) => context.query("counter", "peek") }
      });
    });
    root.admit(view, { local: "go", payload: {}, admission: click });
    expect((failures(root)[0] as TransportError).code).toBe("READ_ONLY");
  });
});

describe("M2 — business invariants at the end of each unit (A4.a)", () => {
  it("fails and rolls back a unit that leaves an invariant violated; its Event is dropped", () => {
    const { root, seen, send, read } = start();
    send("addBroken", 7);
    read();
    expect(seen).toEqual([0]); // no "linesChanged" delivered; state restored
    const error = failures(root)[0] as InvariantError;
    expect(error).toBeInstanceOf(InvariantError);
    expect(error.invariant).toBe("total = somme des lignes");
    // ADR-04: the kernel attaches the context of the failing unit
    const entry = root.trace.find((entry) => entry.type === "unit-failed");
    expect(error.context).toBe(entry && entry.type === "unit-failed" ? entry.context : undefined);
  });

  it("an invariant check that throws fails the unit with its own error; the state is restored", () => {
    const fragile: TEntityDefinition<TCart> = {
      ...cartEntity,
      invariants: [{
        name: "short cart",
        check: (state) => {
          if (state.lines.length > 1) throw new Error("check crashed");
          return true;
        }
      }]
    };
    let total = -1;
    const root = new Root({ causalBound: 10 });
    let cart!: TComponentHandle;
    root.start((context) => {
      cart = context.create({
        name: "cart",
        entity: fragile,
        locals: {
          add: (payload, context) => {
            context.mutate<TCart>((draft) => {
              draft.lines.push(payload as number);
              draft.total += payload as number;
            });
          },
          read: (_payload, context) => {
            total = context.state<TCart>().total;
          }
        }
      });
    });
    root.admit(cart, { local: "add", payload: 2, admission: click });
    root.admit(cart, { local: "add", payload: 3, admission: click });
    root.admit(cart, { local: "read", payload: {}, admission: click });
    expect(failures(root).map((error) => (error as Error).message)).toEqual(["check crashed"]);
    expect(total).toBe(2);
  });

  it("an invariant may report its problems: a non-empty list fails the unit and goes into the error (ADR-11)", () => {
    const listed: TEntityDefinition<TCart> = {
      ...cartEntity,
      invariants: [{
        name: "shape",
        check: (state) =>
          state.lines.filter((line) => line < 0).map((line) => ({
            path: `lines.${state.lines.indexOf(line)}`,
            message: "negative line"
          }))
      }]
    };
    const root = new Root({ causalBound: 10 });
    let cart!: TComponentHandle;
    root.start((context) => {
      cart = context.create({
        name: "cart",
        entity: listed,
        locals: {
          add: (payload, context) => {
            context.mutate<TCart>((draft) => {
              draft.lines.push(payload as number);
              draft.total += payload as number;
            });
          }
        }
      });
    });
    root.admit(cart, { local: "add", payload: 2, admission: click }); // empty list: satisfied
    root.admit(cart, { local: "add", payload: -1, admission: click });
    const errors = failures(root) as InvariantError[];
    expect(errors).toHaveLength(1);
    expect(errors[0]!.invariant).toBe("shape");
    expect(errors[0]!.issues).toEqual([{ path: "lines.1", message: "negative line" }]);
    expect(errors[0]!.message).toMatch(/lines\.1 — negative line/);
  });

  it("allows an intermediate state inside the unit: a nested Query does not validate its author", () => {
    const log: string[] = [];
    const { root, seen, send } = start(log);
    send("addInTwoSteps", 4);
    expect(log).toEqual(["rate 20"]);
    expect(failures(root)).toHaveLength(0);
    expect(seen).toEqual([]); // addInTwoSteps emits nothing
  });
});

describe("M2 — startup and publication (§2.5, C.1)", () => {
  it("abandons startup when an initial state violates an invariant", () => {
    const root = new Root({ causalBound: 10 });
    expect(() =>
      root.start((context) => {
        context.create({
          name: "bad",
          entity: { ...cartEntity, initial: { lines: [1], total: 0 } }
        });
      })
    ).toThrow(StartupError);
  });

  it("publishes nothing when startup fails late, after other children were created", () => {
    const root = new Root({ causalBound: 10 });
    let first!: TComponentHandle;
    let delivered = false;
    expect(() =>
      root.start((context) => {
        first = context.create({
          name: "first",
          locals: {
            ping: () => {
              delivered = true;
            }
          }
        });
        context.create({
          name: "second",
          init: () => {
            throw new Error("late failure");
          }
        });
      })
    ).toThrow(StartupError);
    root.admit(first, { local: "ping", payload: {}, admission: click });
    expect(delivered).toBe(false);
    expect(root.trace.some((entry) => entry.type === "admission-abandoned")).toBe(true);
  });

  it("orders creation by declared initial dependencies, then by declaration", () => {
    const order: string[] = [];
    const root = new Root({ causalBound: 10 });
    root.startFromManifest([
      {
        name: "cart",
        queriedNamespaces: ["catalog"],
        dependsOn: ["catalog"],
        channel: { namespace: "cart" },
        init: (cartContext) => {
          order.push(`cart sees ${cartContext.query<number>("catalog", "size")}`);
        }
      },
      {
        name: "analytics",
        channel: { namespace: "analytics" },
        init: () => {
          order.push("analytics");
        }
      },
      {
        name: "catalog",
        channel: { namespace: "catalog", queries: { size: () => 3 } },
        init: () => {
          order.push("catalog");
        }
      }
    ]);
    expect(order).toEqual(["analytics", "catalog", "cart sees 3"]);
  });

  it("refuses a cycle or an unknown dependency before starting", () => {
    expect(() =>
      new Root({ causalBound: 10 }).startFromManifest([
        { name: "a", dependsOn: ["b"], channel: { namespace: "a" } },
        { name: "b", dependsOn: ["a"], channel: { namespace: "b" } }
      ])
    ).toThrow(ManifestError);
    expect(() =>
      new Root({ causalBound: 10 }).startFromManifest([{
        name: "a",
        dependsOn: ["ghost"],
        channel: { namespace: "a" }
      }])
    ).toThrow(ManifestError);
  });
});
