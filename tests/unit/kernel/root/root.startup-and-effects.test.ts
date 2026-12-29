/**
 * Discriminating tests of the kernel prototype (migration lot M1).
 *
 * Each block targets one guarantee of docs/theorie.md (§13, annex C).
 * A delivered Channel/Radio would fail most of them: that is the point.
 */

import { Root, StartupError, TransportError } from "@bonsai/kernel";
import { describe, expect, it } from "@jest/globals";
import { boot, click } from "./root.fixtures";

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
          queriedNamespaces: ["a"],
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
