/**
 * Discriminating tests of the kernel prototype (migration lot M1).
 *
 * Each block targets one guarantee of docs/theorie.md (§13, annex C).
 * A delivered Channel/Radio would fail most of them: that is the point.
 */

import { TransportError, type TUnitContext } from "@bonsai/kernel";
import { describe, expect, it } from "@jest/globals";
import { boot, click, failures } from "./root.fixtures";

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
        queriedNamespaces: ["cart"],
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
        queriedNamespaces: ["a"],
        channel: {
          namespace: "b",
          queries: { relayedValue: (_payload, context) => context.query("a", "value") }
        }
      });
      return context.create({
        name: "a",
        queriedNamespaces: ["a", "b"],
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
        queriedNamespaces: ["sneaky"],
        locals: { go: (_payload, context) => context.query("sneaky", "read") }
      });
    });
    root.admit(handles, { local: "go", payload: {}, admission: click });
    expect(delivered).toBe(false);
    expect((failures(root)[0] as TransportError).code).toBe("READ_ONLY");
  });
});
