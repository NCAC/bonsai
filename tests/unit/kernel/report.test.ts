/**
 * Test — engagement reports in the trace (C.3) and technical sink of the trace (O2)
 *
 * @jest-environment jsdom
 */

import { reportToConsole, Root, type TComponentHandle, type TTraceEntry } from "@bonsai/kernel";
import { describe, expect, it, jest } from "@jest/globals";

const click = { kind: "independent" } as const;

type TEffectsEntry = Extract<TTraceEntry, { type: "effects" }>;
const lists = (root: Root): TEffectsEntry[] =>
  root.trace.filter((entry): entry is TEffectsEntry => entry.type === "effects");

/** Startup of a Foundation with two slots, each holding a View that renders: `lost` matches no element. */
function twoSlots(
  order: readonly ("lost" | "main")[],
  options: { onTrace?: (entry: TTraceEntry) => void } = {}
): Root {
  document.body.innerHTML = `<div id="app"><section data-slot="main"></section></div>`;
  const root = new Root({ causalBound: 10, document, ...options });
  root.start((context) => {
    context.create({
      name: "foundation",
      init: (foundationContext) => {
        const app = foundationContext.admitDistributable("#app");
        for (const name of order) {
          foundationContext.create(
            {
              name: `${name}Composer`,
              init: (composerContext) => {
                composerContext.create(
                  {
                    name: `${name}View`,
                    init: (viewContext) => {
                      viewContext.project(
                        viewContext.resolve(viewContext.designation()!),
                        "render",
                        (element) => {
                          element.append(name);
                        }
                      );
                    }
                  },
                  {
                    part: {
                      resource: composerContext.resolve(composerContext.designation()!),
                      portion: "v"
                    }
                  }
                );
              }
            },
            { part: { resource: app, portion: name, host: `[data-slot='${name}']` } }
          );
        }
      }
    });
  });
  return root;
}

describe("6.2 — one trace entry per engagement list, in the real order of engagement", () => {
  it("interleaves the owners as the effects were engaged, instead of grouping them by owner", () => {
    const root = twoSlots(["main", "lost"]);
    expect(lists(root)).toHaveLength(1);
    expect(lists(root)[0]!.report.map((line) => `${line.owner}:${line.label}:${line.outcome}`))
      .toEqual([
        "foundation:materialize #app/main:engaged",
        "mainComposer:materialize #app/main/v:engaged",
        "mainView:render:engaged",
        "foundation:materialize #app/lost:failed",
        "lostComposer:materialize #app/lost/v:not-attempted",
        "lostView:render:not-attempted"
      ]);
  });

  it("names, for each line not attempted, the failed line that closed its resource", () => {
    const report = lists(twoSlots(["lost", "main"]))[0]!.report;
    const failed = report.findIndex((line) => line.outcome === "failed");
    expect(report[failed]!.label).toBe("materialize #app/lost");
    expect(
      report.filter((line) => line.outcome === "not-attempted").map((
        line
      ) => [line.label, line.closedBy])
    ).toEqual([
      ["materialize #app/lost/v", failed],
      ["render", failed]
    ]);
    expect(
      report.filter((line) => line.outcome !== "not-attempted").every((line) =>
        line.closedBy === undefined
      )
    ).toBe(true);
    expect(report.every((line) => line.context !== undefined)).toBe(true);
  });

  it("admits to each owner declaring $effects its own lines only, and marks them admitted", () => {
    const received: unknown[] = [];
    let handle!: TComponentHandle;
    const root = new Root({ causalBound: 10 });
    root.start((context) => {
      handle = context.create({
        name: "client",
        locals: {
          go: (_payload, clientContext) => {
            clientContext.prepareEffect(
              "send",
              () => {
                throw new Error("refused");
              },
              { target: "request" }
            );
            clientContext.create({
              name: "silent",
              init: (silentContext) => {
                silentContext.prepareEffect("log", () => undefined);
              }
            });
          },
          $effects: (report) => {
            received.push(report);
          }
        }
      });
    });
    root.admit(
      handle,
      "go",
      {},
      click
    );
    expect(received).toEqual([[{ label: "send", outcome: "failed" }]]);
    const report = lists(root)[0]!.report;
    expect(report.map((line) => [line.owner, line.label, line.admitted])).toEqual([
      ["client", "send", true],
      ["silent", "log", false]
    ]);
  });
});

describe("6.1 — technical sink of the trace (O2)", () => {
  it("receives every trace entry as it is written, in order", () => {
    const seen: TTraceEntry[] = [];
    const root = twoSlots(["lost", "main"], { onTrace: (entry) => seen.push(entry) });
    expect(seen).toEqual([...root.trace]);
    expect(seen.some((entry) => entry.type === "effects")).toBe(true);
  });

  it("a sink that throws changes nothing in the model", () => {
    const root = twoSlots(["lost", "main"], {
      onTrace: () => {
        throw new Error("sink down");
      }
    });
    expect(document.querySelector("section")!.textContent).toBe("main");
    expect(root.trace.filter((entry) => entry.type === "unit-failed")).toEqual([]);
  });

  describe("reportToConsole", () => {
    const output = () => ({ error: jest.fn(), warn: jest.fn() });

    it("warns about a failed effect that no $effects receives, with the effects it left not attempted", () => {
      const out = output();
      for (const entry of twoSlots(["lost", "main"]).trace) reportToConsole(entry, out);
      expect(out.warn).toHaveBeenCalledTimes(1);
      expect(out.warn.mock.calls[0]![0]).toBe(
        `[Bonsai] effect "materialize #app/lost" of "foundation" failed (C.3); not attempted because of it: "materialize #app/lost/v" (lostComposer), "render" (lostView)`
      );
      expect(String(out.warn.mock.calls[0]![1])).toMatch(/matches 0 elements/);
      expect(out.error).not.toHaveBeenCalled();
    });

    it("stays silent about a failed effect admitted in an $effects result", () => {
      const out = output();
      const root = new Root({ causalBound: 10, onTrace: (entry) => reportToConsole(entry, out) });
      let handle!: TComponentHandle;
      root.start((context) => {
        handle = context.create({
          name: "client",
          locals: {
            go: (_payload, context) => {
              context.prepareEffect("send", () => {
                throw new Error("refused");
              });
            },
            $effects: () => undefined
          }
        });
      });
      root.admit(
        handle,
        "go",
        {},
        click
      );
      expect(out.warn).not.toHaveBeenCalled();
    });

    it("reports a failed treatment after startup, not a failed startup, which start() throws", () => {
      const out = output();
      const root = new Root({ causalBound: 10, onTrace: (entry) => reportToConsole(entry, out) });
      let handle!: TComponentHandle;
      root.start((context) => {
        handle = context.create({
          name: "view",
          locals: {
            go: () => {
              throw new Error("boom");
            }
          }
        });
      });
      root.admit(
        handle,
        "go",
        {},
        click
      );
      expect(out.error).toHaveBeenCalledTimes(1);
      expect(out.error.mock.calls[0]![0]).toBe(
        `[Bonsai] a treatment of "view" failed and was rolled back (G7)`
      );

      const failing = new Root({
        causalBound: 10,
        onTrace: (entry) => reportToConsole(entry, out)
      });
      expect(() =>
        failing.start(() => {
          throw new Error("startup");
        })
      ).toThrow();
      expect(out.error).toHaveBeenCalledTimes(1);
    });

    it("names no effect not attempted when the failure closed nothing else", () => {
      const out = output();
      const root = new Root({ causalBound: 10, onTrace: (entry) => reportToConsole(entry, out) });
      let handle!: TComponentHandle;
      root.start((context) => {
        handle = context.create({
          name: "client",
          locals: {
            go: (_payload, context) => {
              context.prepareEffect("send", () => {
                throw new Error("refused");
              });
            }
          }
        });
      });
      root.admit(
        handle,
        "go",
        {},
        click
      );
      expect(out.warn.mock.calls.map((call) => call[0])).toEqual([
        `[Bonsai] effect "send" of "client" failed (C.3)`
      ]);
    });

    it("stays silent about a delivery abandoned because its recipient is gone (C.6)", () => {
      const out = output();
      const root = new Root({ causalBound: 10, onTrace: (entry) => reportToConsole(entry, out) });
      let source!: TComponentHandle;
      let subscriber!: TComponentHandle;
      root.start((context) => {
        source = context.create({
          name: "source",
          channel: { namespace: "source", events: ["signalSent"] },
          init: (srcContext) => {
            subscriber = srcContext.create({
              name: "sub",
              listens: [{ namespace: "source", event: "signalSent", handler: () => undefined }]
            });
          },
          locals: {
            go: (_payload, context) => {
              context.emit("signalSent");
              context.destroy(subscriber);
            }
          }
        });
      });
      root.admit(
        source,
        "go",
        {},
        click
      );
      expect(root.trace.some((entry) => entry.type === "delivery-abandoned")).toBe(true);
      expect(out.warn).not.toHaveBeenCalled();
      expect(out.error).not.toHaveBeenCalled();
    });

    it("warns about a message abandoned at the causal bound (D9)", () => {
      const out = output();
      reportToConsole(
        { type: "admission-abandoned", reason: "causal bound", name: "$effects" },
        out
      );
      reportToConsole({
        type: "admission-abandoned",
        reason: "occurrence no longer alive",
        name: "late"
      }, out);
      expect(out.warn.mock.calls.map((call) => call[0])).toEqual([
        `[Bonsai] "$effects" abandoned: causal bound reached (D9)`
      ]);
    });
  });
});
