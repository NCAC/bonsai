/**
 * @jest-environment jsdom
 */

/**
 * Discriminating tests of the kernel prototype, lot M4: materialization of
 * parts in a host document after validation, projection effects, physical
 * cleanup, results of effects routed to their own occurrence.
 */

import {
  Root,
  StartupError,
  type TComponentDeclaration,
  type TComponentHandle,
  type TResourceHandle
} from "@bonsai/kernel";
import { beforeEach, describe, expect, it } from "@jest/globals";

const click = { kind: "independent" } as const;

function parts(selector = "#app"): string {
  const describe = (element: Element): string => {
    const children = Array.from(element.children).map(describe).join("");
    const text = element.children.length === 0 ? element.textContent ?? "" : "";
    return `<${element.getAttribute("data-bonsai-part") ?? element.id}${
      text ? `:${text}` : ""
    }>${children}`;
  };
  return describe(document.querySelector(selector)!);
}

beforeEach(() => {
  document.body.innerHTML = `<div id="app"></div>`;
});

function setup() {
  const reports: Record<string, unknown[]> = {};
  const seenDuringInit: number[] = [];
  const handles: { composer?: TComponentHandle; viewA?: TComponentHandle } = {};
  let slot!: TResourceHandle;

  const view = (
    name: string,
    text: string,
    failing = false
  ): TComponentDeclaration => ({
    name,
    entity: { name, initial: { label: text } },
    channel: {
      namespace: name,
      queries: { label: (_payload, context) => context.state<{ label: string }>().label }
    },
    init: (context) => {
      seenDuringInit.push(document.querySelectorAll("[data-bonsai-part]").length);
      const part = context.resolve(context.designation()!);
      context.project(
        part,
        "render",
        (element) => {
          element.textContent = text;
        }
      );
    },
    locals: {
      rename: (payload, context) => {
        context.mutate<{ label: string }>((draft) => {
          draft.label = payload as string;
        });
        const part = context.resolve(context.designation()!);
        context.project(
          part,
          "render",
          (element) => {
            if (failing) throw new Error("host refused the write");
            element.textContent = payload as string;
          }
        );
      },
      $effects: (report) => {
        (reports[name] ??= []).push(report);
      }
    }
  });

  const root = new Root({ causalBound: 20, document });
  let reader!: TComponentHandle;
  root.start((context) => {
    context.create({
      name: "foundation",
      init: (foundationContext) => {
        const body = foundationContext.admitDistributable("#app");
        handles.composer = foundationContext.create({
          name: "composer",
          init: (composerContext) => {
            slot = composerContext.resolve(composerContext.designation()!);
            handles.viewA = composerContext.create(
              view(
                "viewA",
                "A",
                true
              ),
              { part: { resource: slot, portion: "a" } }
            );
            composerContext.create(view("viewB", "B"), { part: { resource: slot, portion: "b" } });
          },
          locals: {
            swap: (_payload, context) => {
              context.destroy(handles.viewA!);
              handles.viewA = context.create(view("viewA2", "A2"), {
                part: { resource: slot, portion: "a", before: "b" }
              });
            },
            swapThenFail: (_payload, context) => {
              context.destroy(handles.viewA!);
              context.create(view("viewX", "X"), { part: { resource: slot, portion: "x" } });
              throw new Error("cancel");
            },
            $effects: (report) => {
              (reports.composer ??= []).push(report);
            }
          }
        }, { part: { resource: body, portion: "main" } });
      }
    });
    reader = context.create({
      name: "reader",
      locals: {
        read: (payload, context) => {
          (reports.read ??= []).push(context.query(payload as string, "label"));
        }
      }
    });
  });
  return { root, reports, seenDuringInit, handles, reader };
}

describe("M4 — materialization after validation (C.3, 9.10)", () => {
  it("creates no element during the unit, then materializes parts in attribution order", () => {
    const { seenDuringInit } = setup();
    expect(seenDuringInit).toEqual([0, 0]);
    expect(parts()).toBe("<app><main><a:A><b:B>");
  });

  it("refuses to start when the host element does not exist (D3)", () => {
    document.body.innerHTML = "";
    expect(() => setup()).toThrow(StartupError);
  });
});

describe("M4 — destruction and cancellation in the host", () => {
  it("removes the element after a validated destruction and keeps the order on replacement", () => {
    const { root, handles } = setup();
    root.admit(handles.composer!, { local: "swap", payload: {}, admission: click });
    expect(parts()).toBe("<app><main><a:A2><b:B>");
  });

  it("changes nothing in the host when the unit is cancelled", () => {
    const { root, handles } = setup();
    root.admit(handles.composer!, { local: "swapThenFail", payload: {}, admission: click });
    expect(parts()).toBe("<app><main><a:A><b:B>");
  });
});

describe("M4 — results of effects (C.3)", () => {
  it("routes each report to its own occurrence: the child's projection is not reported to its creator", () => {
    const { reports } = setup();
    // startup effects: the Composer materialized two parts, each View projected once
    expect(reports.composer).toEqual([[
      { label: "materialize #app/main/a", outcome: "engaged" },
      { label: "materialize #app/main/b", outcome: "engaged" }
    ]]);
    expect(reports.viewA).toEqual([[{ label: "render", outcome: "engaged" }]]);
    expect(reports.viewB).toEqual([[{ label: "render", outcome: "engaged" }]]);
  });

  it("does not revoke the validated state when the host refuses an effect", () => {
    const { root, reports, handles, reader } = setup();
    root.admit(handles.viewA!, { local: "rename", payload: "new label", admission: click });
    expect(reports.viewA!.at(-1)).toEqual([{ label: "render", outcome: "failed" }]);
    expect(parts()).toBe("<app><main><a:A><b:B>"); // the host still shows the old text
    root.admit(reader, { local: "read", payload: "viewA", admission: click });
    expect(reports.read).toEqual(["new label"]); // the Entity keeps its validated value
  });
});

describe("M6.2 — declared slots and UI keys", () => {
  it("adopts an existing element of the container as the part of a declared slot", () => {
    document.body.innerHTML =
      `<div id="app"><section data-slot="main"></section><aside data-slot="side"></aside></div>`;
    const root = new Root({ causalBound: 10, document });
    root.start((context) => {
      context.create({
        name: "foundation",
        init: (foundationContext) => {
          const app = foundationContext.admitDistributable("#app");
          foundationContext.create({
            name: "main",
            init: (mainContext) => {
              mainContext.project(
                mainContext.resolve(mainContext.designation()!),
                "fill",
                (element) => {
                  element.append("hello");
                }
              );
            }
          }, { part: { resource: app, portion: "main", host: "[data-slot='main']" } });
        }
      });
    });
    const section = document.querySelector("section")!;
    expect(section.getAttribute("data-bonsai-part")).toBe("main");
    expect(section.textContent).toBe("hello");
    expect(document.querySelector("aside")!.hasAttribute("data-bonsai-part")).toBe(false);
  });

  it("refuses a slot that does not match exactly one element, and reports it", () => {
    document.body.innerHTML = `<div id="app"><i data-slot="x"></i><i data-slot="x"></i></div>`;
    const root = new Root({ causalBound: 10, document });
    root.start((context) => {
      context.create({
        name: "foundation",
        init: (foundationContext) => {
          const app = foundationContext.admitDistributable("#app");
          foundationContext.create({ name: "main" }, {
            part: { resource: app, portion: "main", host: "[data-slot='x']" }
          });
          foundationContext.create({ name: "other" }, {
            part: { resource: app, portion: "other", host: "[data-slot='absent']" }
          });
        }
      });
    });
    const failed = root.trace.filter((entry) => entry.type === "effects").flatMap((
      entry
    ) => (entry.type === "effects" ? entry.report : []));
    // Sibling parts are disjoint (T7): the first failure does not prevent the second attempt (C.3).
    expect(failed.map((line) => `${line.label}:${line.outcome}`)).toEqual([
      "materialize #app/main:failed",
      "materialize #app/other:failed"
    ]);
    expect(String((failed[0] as { error?: unknown }).error)).toMatch(/matches 2 elements/);
    expect(String((failed[1] as { error?: unknown }).error)).toMatch(/matches 0 elements/);
  });

  it("attributes a host event to the UI key whose selector matches, else null", () => {
    document.body.innerHTML = `<div id="app"></div>`;
    const seen: unknown[] = [];
    const root = new Root({ causalBound: 10, document });
    root.start((context) => {
      context.create({
        name: "foundation",
        init: (foundationContext) => {
          const app = foundationContext.admitDistributable("#app");
          foundationContext.create({
            name: "view",
            ui: true,
            dom: { click: { local: "fact", keys: { add: ".add", row: "li" } } },
            locals: {
              fact: (fact) => {
                seen.push(fact);
              }
            },
            init: (viewContext) => {
              viewContext.project(
                viewContext.resolve(viewContext.designation()!),
                "fill",
                (element) => {
                  element.innerHTML =
                    `<button class="add"><b>+</b></button><ul><li><span>x</span></li></ul><p>none</p>`;
                }
              );
            }
          }, { part: { resource: app, portion: "v" } });
        }
      });
    });
    const part = document.querySelector("[data-bonsai-part='v']")!;
    for (const selector of ["b", "span", "p"]) {
      part.querySelector(selector)!.dispatchEvent(
        new window.MouseEvent("click", { bubbles: true })
      );
    }
    expect(seen).toEqual([{ type: "click", ui: "add" }, { type: "click", ui: "row" }, {
      type: "click",
      ui: null
    }]);
  });
});

describe("D20 — the host's default action is cancelled by declaration, at capture", () => {
  /** A View whose part holds two links, `go` declared cancelled; `inner` optionally hosts a nested part. */
  function links(options: { onFact?: () => void; inner?: boolean } = {}): Root {
    document.body.innerHTML = `<div id="app"></div>`;
    const root = new Root({ causalBound: 10, document });
    root.start((context) => {
      context.create({
        name: "foundation",
        init: (foundationContext) => {
          const app = foundationContext.admitDistributable("#app");
          foundationContext.create({
            name: "view",
            ui: true,
            dom: {
              click: {
                local: "fact",
                keys: { go: "a.go", stay: "a.stay", nested: "section a" },
                cancelDefault: ["go", "nested"]
              }
            },
            locals: {
              fact: () => {
                options.onFact?.();
              }
            },
            init: (viewContext) => {
              const part = viewContext.resolve(viewContext.designation()!);
              viewContext.project(
                part,
                "fill",
                (element) => {
                  element.innerHTML =
                    `<a class="go" href="/go"><b>go</b></a><a class="stay" href="/stay">stay</a><section></section>`;
                }
              );
              if (options.inner === true) {
                viewContext.create({
                  name: "inner",
                  ui: true,
                  dom: { click: "fact" },
                  locals: { fact: () => undefined },
                  init: (innerContext) => {
                    innerContext.project(
                      innerContext.resolve(innerContext.designation()!),
                      "fill",
                      (element) => {
                        element.innerHTML = `<a href="/inner">inner</a>`;
                      }
                    );
                  }
                }, { part: { resource: part, portion: "inner", host: "section" } });
              }
            }
          }, { part: { resource: app, portion: "v" } });
        }
      });
    });
    return root;
  }
  /** Dispatches a cancelable click; true when its default action was cancelled. */
  const cancelled = (selector: string): boolean =>
    !document.querySelector(selector)!.dispatchEvent(
      new window.MouseEvent("click", { bubbles: true, cancelable: true })
    );

  it("cancels it for the declared keys only, a target inside the key's element included", () => {
    links();
    expect(cancelled("a.go")).toBe(true);
    expect(cancelled("a.go b")).toBe(true);
    expect(cancelled("a.stay")).toBe(false);
  });

  it("cancels it before the treatment and whatever its outcome (G7)", () => {
    let current: Event | undefined;
    let seenByTreatment: boolean | undefined;
    const root = links({
      onFact: () => {
        seenByTreatment = current?.defaultPrevented;
        throw new Error("boom");
      }
    });
    document.addEventListener(
      "click",
      (event) => {
        current = event;
      },
      { capture: true }
    );
    expect(cancelled("a.go")).toBe(true);
    expect(seenByTreatment).toBe(true);
    expect(root.trace.filter((entry) => entry.type === "unit-failed")).toHaveLength(1);
  });

  it("follows the declaration of the admitter: an occurrence in a nested part is not cancelled by its container (A5.d)", () => {
    links({ inner: true });
    expect(document.querySelector("section a")!.getAttribute("href")).toBe("/inner");
    expect(cancelled("section a")).toBe(false);
  });
});

/** Outcomes of every engagement of the trace, as "label:outcome", in trace order. */
function outcomes(root: Root): string[] {
  return root.trace.flatMap((
    entry
  ) => (entry.type === "effects"
    ? entry.report.map((line) => `${line.label}:${line.outcome}`)
    : [])
  );
}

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
});
