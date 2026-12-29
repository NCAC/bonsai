/**
 * @jest-environment jsdom
 */

/**
 * Discriminating tests of the kernel prototype, lot M4: materialization of
 * parts in a host document after validation, projection effects, physical
 * cleanup, results of effects routed to their own occurrence.
 */

import { Root, type TComponentHandle, type TResourceHandle } from "@bonsai/kernel";
import { beforeEach, describe, expect, it } from "@jest/globals";
import { click, outcomes, parts } from "./host.fixtures";

beforeEach(() => {
  document.body.innerHTML = `<div id="app"></div>`;
});

describe("C.3 — a synchronous failure closes the resource it aims at, not the rest of the list", () => {
  it("a failing part does not deprive its sibling, whatever the declaration order", () => {
    for (const order of [["lost", "main"], ["main", "lost"]] as const) {
      document.body.innerHTML = `<div id="app"><section data-slot="main"></section></div>`;
      const root = new Root({ causalBound: 10, document });
      root.start((context) => {
        context.create({
          name: "foundation",
          init: (foundationContext) => {
            const app = foundationContext.admitDistributable("#app");
            for (const name of order) {
              foundationContext.create(
                {
                  name,
                  init: (context) => {
                    context.project(
                      context.resolve(context.designation()!),
                      "fill",
                      (element) => {
                        element.append(name);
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
      expect(document.querySelector("section")!.textContent).toBe("main");
      expect(outcomes(root)).toContain("materialize #app/main:engaged");
      expect(outcomes(root)).toContain("materialize #app/lost:failed");
    }
  });

  it("closes the parts below a failing part: their materialization and writes are not attempted", () => {
    document.body.innerHTML = `<div id="app"></div>`;
    const root = new Root({ causalBound: 10, document });
    root.start((context) => {
      context.create({
        name: "foundation",
        init: (foundationContext) => {
          const app = foundationContext.admitDistributable("#app");
          foundationContext.create({
            name: "composer",
            init: (composerContext) => {
              const slot = composerContext.resolve(composerContext.designation()!);
              composerContext.create(
                {
                  name: "view",
                  init: (viewContext) => {
                    viewContext.project(
                      viewContext.resolve(viewContext.designation()!),
                      "render",
                      (element) => {
                        element.append("view");
                      }
                    );
                  }
                },
                { part: { resource: slot, portion: "v" } }
              );
            }
          }, { part: { resource: app, portion: "lost", host: "[data-slot='absent']" } });
          foundationContext.create(
            {
              name: "other",
              init: (otherContext) => {
                otherContext.project(
                  otherContext.resolve(otherContext.designation()!),
                  "render",
                  (element) => {
                    element.append("other");
                  }
                );
              }
            },
            { part: { resource: app, portion: "other" } }
          );
        }
      });
    });
    expect(outcomes(root)).toEqual(expect.arrayContaining([
      "materialize #app/lost:failed",
      "materialize #app/lost/v:not-attempted",
      "render:not-attempted",
      "materialize #app/other:engaged",
      "render:engaged"
    ]));
    expect(document.querySelector("#app")!.textContent).toBe("other");
  });

  it("any failed effect closes its part: a later write into the same part is not attempted, a sibling's is", () => {
    document.body.innerHTML = `<div id="app"></div>`;
    const root = new Root({ causalBound: 10, document });
    root.start((context) => {
      context.create({
        name: "foundation",
        init: (foundationContext) => {
          const app = foundationContext.admitDistributable("#app");
          foundationContext.create({
            name: "broken",
            init: (brokenContext) => {
              const part = brokenContext.resolve(brokenContext.designation()!);
              brokenContext.project(
                part,
                "first",
                () => {
                  throw new Error("half-written");
                }
              );
              brokenContext.project(
                part,
                "second",
                (element) => {
                  element.append("never");
                }
              );
            }
          }, { part: { resource: app, portion: "broken" } });
          foundationContext.create(
            {
              name: "sound",
              init: (soundContext) => {
                soundContext.project(
                  soundContext.resolve(soundContext.designation()!),
                  "third",
                  (element) => {
                    element.append("sound");
                  }
                );
              }
            },
            { part: { resource: app, portion: "sound" } }
          );
        }
      });
    });
    expect(outcomes(root)).toEqual(
      expect.arrayContaining(["first:failed", "second:not-attempted", "third:engaged"])
    );
    expect(document.querySelector("#app")!.textContent).toBe("sound");
  });

  it("an effect on a resource of the host that fails at startup does not prevent the user interface", () => {
    document.body.innerHTML = `<div id="app"></div>`;
    const root = new Root({ causalBound: 10, document });
    root.start((context) => {
      context.create({
        name: "adapter",
        init: (adapterContext) => {
          adapterContext.prepareEffect("history.observe", () => {
            throw new Error("no history");
          });
        }
      });
      context.create({
        name: "foundation",
        init: (foundationContext) => {
          const app = foundationContext.admitDistributable("#app");
          foundationContext.create(
            {
              name: "view",
              init: (viewContext) => {
                viewContext.project(
                  viewContext.resolve(viewContext.designation()!),
                  "render",
                  (element) => {
                    element.append("shown");
                  }
                );
              }
            },
            { part: { resource: app, portion: "main" } }
          );
        }
      });
    });
    expect(outcomes(root)).toEqual([
      "history.observe:failed",
      "materialize #app/main:engaged",
      "render:engaged"
    ]);
    expect(document.querySelector("#app")!.textContent).toBe("shown");
  });

  it("a part placed before an unmaterialized sibling goes to the end of its container, without failing", () => {
    document.body.innerHTML = `<div id="app"><p id="first"></p></div>`;
    const root = new Root({ causalBound: 10, document });
    root.start((context) => {
      context.create({
        name: "foundation",
        init: (foundationContext) => {
          const app = foundationContext.admitDistributable("#app");
          foundationContext.create({ name: "lost" }, {
            part: { resource: app, portion: "lost", host: "[data-slot='absent']" }
          });
          foundationContext.create({ name: "placed" }, {
            part: { resource: app, portion: "placed", before: "lost" }
          });
        }
      });
    });
    expect(outcomes(root)).toEqual([
      "materialize #app/lost:failed",
      "materialize #app/placed:engaged"
    ]);
    expect(document.querySelector("#app")!.lastElementChild!.getAttribute("data-bonsai-part")).toBe(
      "placed"
    );
  });
});

describe("9.10 — an effect aiming at a resource without element fails, the unit stays validated", () => {
  function failedLines(root: Root): Array<{ label: string; error?: unknown }> {
    return root.trace.flatMap((entry) =>
      entry.type === "effects" ? entry.report.filter((line) => line.outcome === "failed") : []
    );
  }

  it("a projection and a simulation on a resource of a root without host document", () => {
    const root = new Root({ causalBound: 10 });
    let app!: TComponentHandle;
    let resource!: TResourceHandle;
    root.start((context) => {
      app = context.create({
        name: "app",
        init: (appContext) => {
          resource = appContext.admitDistributable("#app");
          appContext.project(
            resource,
            "write",
            (element) => {
              element.textContent = "never";
            }
          );
        },
        locals: {
          press: (_payload, context) => {
            context.simulate(resource, "click");
          }
        }
      });
    });
    root.admit(app, { local: "press", payload: {}, admission: click });
    const failed = failedLines(root);
    expect(failed.map((line) => line.label)).toEqual(["write", "simulate click"]);
    expect(failed.every((line) => String(line.error).includes("is not materialized"))).toBe(true);
    expect(root.trace.some((entry) => entry.type === "unit-failed")).toBe(false);
  });

  it("the materialization of a part whose container has no element", () => {
    document.body.innerHTML = `<div id="app"></div>`;
    const root = new Root({ causalBound: 10, document });
    let lost!: TComponentHandle;
    root.start((context) => {
      context.create({
        name: "foundation",
        init: (foundationContext) => {
          const app = foundationContext.admitDistributable("#app");
          lost = foundationContext.create({
            name: "lost",
            locals: {
              spawn: (_payload, lostContext) => {
                const part = lostContext.resolve(lostContext.designation()!);
                lostContext.create({ name: "inner" }, {
                  part: { resource: part, portion: "inner" }
                });
              }
            }
          }, { part: { resource: app, portion: "lost", host: "[data-slot='absent']" } });
        }
      });
    });
    root.admit(lost, { local: "spawn", payload: {}, admission: click });
    expect(outcomes(root)).toEqual([
      "materialize #app/lost:failed",
      "materialize #app/lost/inner:failed"
    ]);
    expect(String(failedLines(root)[1]!.error)).toMatch(/is not materialized/);
  });
});

describe("C.7 — a component created then destroyed in the same unit leaves nothing behind", () => {
  it("never materializes its part and does not check the invariants of its destroyed Entity", () => {
    const root = new Root({ causalBound: 10, document });
    let composer!: TComponentHandle;
    root.start((context) => {
      context.create({
        name: "foundation",
        init: (foundationContext) => {
          const app = foundationContext.admitDistributable("#app");
          composer = foundationContext.create({
            name: "composer",
            locals: {
              spawnAndDrop: (_payload, composerContext) => {
                const slot = composerContext.resolve(composerContext.designation()!);
                const transient = composerContext.create({
                  name: "transient",
                  entity: {
                    name: "transient",
                    initial: { valid: false },
                    invariants: [{ name: "never valid", check: () => false }]
                  }
                }, { part: { resource: slot, portion: "transient" } });
                composerContext.destroy(transient);
              }
            }
          }, { part: { resource: app, portion: "main" } });
        }
      });
    });
    root.admit(composer, { local: "spawnAndDrop", payload: {}, admission: click });
    expect(root.trace.some((entry) => entry.type === "unit-failed")).toBe(false);
    expect(parts()).toBe("<app><main>");
    expect(document.querySelector("[data-bonsai-part='transient']")).toBeNull();
  });

  it("never engages a write prepared on its part: the part is gone before the effects run", () => {
    const root = new Root({ causalBound: 10, document });
    let composer!: TComponentHandle;
    root.start((context) => {
      context.create({
        name: "foundation",
        init: (foundationContext) => {
          const app = foundationContext.admitDistributable("#app");
          composer = foundationContext.create({
            name: "composer",
            locals: {
              spawnAndDrop: (_payload, composerContext) => {
                const slot = composerContext.resolve(composerContext.designation()!);
                const transient = composerContext.create({
                  name: "transient",
                  init: (transientContext) => {
                    transientContext.project(
                      transientContext.resolve(transientContext.designation()!),
                      "write",
                      (element) => {
                        element.textContent = "never";
                      }
                    );
                  }
                }, { part: { resource: slot, portion: "transient" } });
                composerContext.destroy(transient);
              }
            }
          }, { part: { resource: app, portion: "main" } });
        }
      });
    });
    root.admit(composer, { local: "spawnAndDrop", payload: {}, admission: click });
    expect(outcomes(root).some((outcome) => outcome.endsWith(":failed"))).toBe(false);
    expect(document.body.textContent).not.toContain("never");
  });
});

describe("A5.d — a fact designated by its target's data-ui, the declaration giving no keys", () => {
  it("a simulated non-click event is admitted with the ui its target carries, correlated", () => {
    const root = new Root({ causalBound: 10, document });
    const seen: unknown[] = [];
    let field!: TComponentHandle;
    root.start((context) => {
      context.create({
        name: "foundation",
        init: (foundationContext) => {
          const app = foundationContext.admitDistributable("#app");
          field = foundationContext.create({
            name: "field",
            ui: true,
            dom: { focus: "focused" },
            init: (fieldContext) => {
              fieldContext.project(
                fieldContext.resolve(fieldContext.designation()!),
                "label",
                (element) => element.setAttribute("data-ui", "box")
              );
            },
            locals: {
              press: (_payload, fieldContext) => {
                fieldContext.simulate(fieldContext.resolve(fieldContext.designation()!), "focus");
              },
              focused: (payload) => {
                seen.push(payload);
              }
            }
          }, { part: { resource: app, portion: "field" } });
        }
      });
    });
    root.admit(field, { local: "press", payload: {}, admission: click });
    expect(seen).toEqual([{ type: "focus", ui: "box" }]);
  });

  it("ADR-44 — the values of an element that is not a form control are empty: an empty value, not checked", () => {
    const root = new Root({ causalBound: 10, document });
    const seen: unknown[] = [];
    let box!: TComponentHandle;
    root.start((context) => {
      context.create({
        name: "foundation",
        init: (foundationContext) => {
          const app = foundationContext.admitDistributable("#app");
          box = foundationContext.create({
            name: "box",
            ui: true,
            dom: {
              input: {
                local: "typed",
                keys: { box: ".box" },
                values: { box: ["value", "checked"] }
              }
            },
            init: (boxContext) => {
              boxContext.project(
                boxContext.resolve(boxContext.designation()!),
                "class",
                (element) => element.classList.add("box")
              );
            },
            locals: {
              press: (_payload, boxContext) => {
                boxContext.simulate(boxContext.resolve(boxContext.designation()!), "input");
              },
              typed: (payload) => {
                seen.push(payload);
              }
            }
          }, { part: { resource: app, portion: "box" } });
        }
      });
    });
    root.admit(box, { local: "press", payload: {}, admission: click });
    expect(seen).toEqual([{ type: "input", ui: "box", value: "", checked: false }]);
  });
});
