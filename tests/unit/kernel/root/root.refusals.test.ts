/**
 * Discriminating tests of the kernel prototype (migration lot M1).
 *
 * Each block targets one guarantee of docs/theorie.md (§13, annex C).
 * A delivered Channel/Radio would fail most of them: that is the point.
 */

import { Root, type TCausalContext, type TComponentHandle, TransportError } from "@bonsai/kernel";
import { describe, expect, it } from "@jest/globals";
import { boot, click, failures } from "./root.fixtures";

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

  it("projecting on, simulating on, checking or reading the attributions of a resource one does not own (A1.b)", () => {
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
              },
              checkPart: (_payload, context) => {
                context.checkPart(resource, () => undefined);
              }
            }
          });
        }
      });
      return () => child;
    });
    for (const local of ["project", "simulate", "attributed", "checkPart"]) {
      root.admit(handles(), { local, payload: {}, admission: click });
    }
    expect(codes(root)).toEqual(["NOT_OWNER", "NOT_OWNER", "NOT_OWNER", "NOT_OWNER"]);
  });

  it("a Query towards a Channel the author did not declare (P2, D16, I14, I16, I17)", () => {
    let answered = 0;
    const { root, handles } = boot((context) => ({
      answer: context.create({
        name: "answer",
        channel: {
          namespace: "answer",
          queries: {
            value: () => ++answered,
            // A Query handler is bound by its own declaration too (nested Query).
            relayed: (_payload, context) => context.query("other", "value")
          }
        }
      }),
      other: context.create({
        name: "other",
        channel: { namespace: "other", queries: { value: () => 2 } }
      }),
      silent: context.create({
        name: "silent",
        locals: {
          ask: (_payload, context) => {
            context.query("answer", "value");
          }
        }
      }),
      asker: context.create({
        name: "asker",
        queriedNamespaces: ["answer"],
        locals: {
          wrong: (_payload, context) => {
            context.query("other", "value");
          },
          relay: (_payload, context) => {
            context.query("answer", "relayed");
          }
        }
      })
    }));
    root.admit(handles.silent, { local: "ask", payload: {}, admission: click });
    root.admit(handles.asker, { local: "wrong", payload: {}, admission: click });
    root.admit(handles.asker, { local: "relay", payload: {}, admission: click });
    expect(codes(root)).toEqual([
      "UNDECLARED_DEPENDENCY",
      "UNDECLARED_DEPENDENCY",
      "UNDECLARED_DEPENDENCY"
    ]);
    expect(String(failures(root)[0])).toMatch(/silent does not declare the Channel "answer"/);
    expect(String(failures(root)[2])).toMatch(/answer does not declare the Channel "other"/);
    expect(answered).toBe(0); // refused before the target is reached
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
        queriedNamespaces: ["bare"],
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
        queriedNamespaces: ["answer"],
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
        queriedNamespaces: ["bare"],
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
        queriedNamespaces: ["answer"],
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
