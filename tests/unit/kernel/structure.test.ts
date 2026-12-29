/**
 * Discriminating tests of the kernel prototype, lot M3: transactional
 * structure — distributable resources, parts, designations, bottom-up
 * restitutions, cancellation keeping the same occurrences and parts.
 * No DOM: parts are modelled abstractly (6.3–6.6).
 */

import {
  Root,
  type TComponentDeclaration,
  type TComponentHandle,
  type TCorrelationToken,
  type TDesignation,
  TransportError,
  type TResourceHandle
} from "@bonsai/kernel";
import { describe, expect, it } from "@jest/globals";

const click = { kind: "independent" } as const;

function failures(root: Root): TransportError[] {
  return root.trace.filter((entry) => entry.type === "unit-failed").map((context) =>
    (context as { error: unknown }).error as TransportError
  );
}

/**
 * Foundation (admits "body") → Composer (part "main") → view-a, view-b
 * (parts "a", "b" of the slot). view-b has its own sub-Composer on a part
 * "slot" of view-b's part. Everything a test needs is recorded in `state`.
 */
function setup() {
  const log: string[] = [];
  const designations: Record<string, TDesignation> = {};
  const tokens: Record<string, TCorrelationToken> = {};
  const handles: {
    foundation?: TComponentHandle;
    composer?: TComponentHandle;
    viewA?: TComponentHandle;
    viewB?: TComponentHandle;
  } = {};
  let slot!: TResourceHandle;

  const view = (name: string, withSubComposer = false): TComponentDeclaration => ({
    name,
    init: (viewContext) => {
      designations[name] = viewContext.designation()!;
      const part = viewContext.resolve(viewContext.designation()!);
      log.push(`${name} resolves ${part.label}`);
      if (withSubComposer) {
        viewContext.create({
          name: `${name}-sub`,
          init: (subComposerContext) => {
            subComposerContext.resolve(subComposerContext.designation()!);
          }
        }, { part: { resource: part, portion: "slot" } });
      }
    },
    locals: {
      probe: (_payload, context) => {
        log.push(`${name} probe ${context.resolve(context.designation()!).label}`);
      },
      steal: (payload, context) => {
        context.resolve(payload as TDesignation);
      },
      arm: (_payload, context) => {
        tokens[name] = context.correlate();
      },
      result: () => {
        log.push(`${name} result`);
      }
    }
  });

  const composer: TComponentDeclaration = {
    name: "composer",
    init: (composerContext) => {
      slot = composerContext.resolve(composerContext.designation()!);
      handles.viewA = composerContext.create(view("view-a"), {
        part: { resource: slot, portion: "a" }
      });
      handles.viewB = composerContext.create(view("view-b", true), {
        part: { resource: slot, portion: "b" }
      });
    },
    locals: {
      overlap: (_payload, context) => {
        context.create(view("intruder"), { part: { resource: slot, portion: "a" } });
      },
      swap: (_payload, context) => {
        context.destroy(handles.viewA!);
        handles.viewA = context.create(view("view-a2"), { part: { resource: slot, portion: "a" } });
      },
      destroyThenFail: (_payload, context) => {
        context.destroy(handles.viewA!);
        throw new Error("cancel");
      },
      list: (_payload, context) => {
        log.push(`attributed ${context.attributed(slot).join(",")}`);
      }
    }
  };

  const root = new Root({ causalBound: 20 });
  root.start((context) => {
    handles.foundation = context.create({
      name: "foundation",
      init: (foundationContext) => {
        const body = foundationContext.admitDistributable("body");
        handles.composer = foundationContext.create(composer, {
          part: { resource: body, portion: "main" }
        });
      },
      locals: {
        drop: (_payload, context) => {
          context.destroy(handles.composer!);
        }
      }
    });
  });
  return { root, log, designations, tokens, handles };
}

describe("M3, I37 — parts and attribution (6.5, T7, A1.b)", () => {
  it("attributes disjoint parts; each View resolves its own designation", () => {
    const { log } = setup();
    expect(log).toEqual(["view-a resolves body/main/a", "view-b resolves body/main/b"]);
  });

  it("refuses to attribute a portion already attributed (T7)", () => {
    const { root, log, handles } = setup();
    root.admit(handles.composer!, { local: "overlap", payload: {}, admission: click });
    expect(failures(root)[0]!.code).toBe("PORTION_TAKEN");
    root.admit(handles.composer!, { local: "list", payload: {}, admission: click });
    expect(log.at(-1)).toBe("attributed a,b");
  });

  it("refuses to attribute a portion of a resource the creator does not own (A1.b)", () => {
    const root = new Root({ causalBound: 10 });
    let stolen!: TResourceHandle;
    let thief!: TComponentHandle;
    root.start((context) => {
      context.create({
        name: "owner",
        init: (ownerContext) => {
          stolen = ownerContext.admitDistributable("body");
        }
      });
      thief = context.create({
        name: "thief",
        locals: {
          go: (_payload, context) => {
            context.create({ name: "x" }, { part: { resource: stolen, portion: "p" } });
          }
        }
      });
    });
    root.admit(thief, { local: "go", payload: {}, admission: click });
    expect(failures(root)[0]!.code).toBe("NOT_OWNER");
  });
});

describe("M3, I31, I58 — designations (8.5, 9.10)", () => {
  it("refuses to resolve another component's designation", () => {
    const { root, designations, handles } = setup();
    root.admit(handles.viewA!, {
      local: "steal",
      payload: designations["view-b"],
      admission: click
    });
    expect(failures(root)[0]!.code).toBe("INVALID_DESIGNATION");
  });

  it("does not reactivate an old designation when the same portion is attributed again", () => {
    const { root, log, designations, handles } = setup();
    const old = designations["view-a"]!;
    root.admit(handles.composer!, { local: "swap", payload: {}, admission: click });
    expect(log.at(-1)).toBe("view-a2 resolves body/main/a");
    expect(designations["view-a2"]!.attribution).not.toBe(old.attribution);
    root.admit(handles.viewA!, { local: "steal", payload: old, admission: click }); // handles.a is now view-a2
    expect(failures(root)[0]!.code).toBe("INVALID_DESIGNATION");
  });
});

describe("M3, I20, I58 — cascade and restitutions (T3, §2.5)", () => {
  it("returns portions bottom-up, each imputed to the container's owner still present", () => {
    const { root, handles } = setup();
    root.admit(handles.foundation!, { local: "drop", payload: {}, admission: click });
    const restitutions = root.trace.filter((entry) => entry.type === "restitution").map((entry) =>
      entry.type === "restitution" && `${entry.endedOwner} → ${entry.imputedTo}`
    );
    expect(restitutions).toEqual([
      "view-a → composer",
      "view-b-sub → view-b",
      "view-b → composer",
      "composer → foundation"
    ]);
  });
});

describe("M3 — cancellation keeps the same structure (C.2, C.7)", () => {
  it("keeps the same occurrence, part and designation after a cancelled destruction", () => {
    const { root, log, handles } = setup();
    const before = handles.viewA!;
    root.admit(handles.composer!, { local: "destroyThenFail", payload: {}, admission: click });
    expect(failures(root)).toHaveLength(1);
    root.admit(before, { local: "probe", payload: {}, admission: click }); // same occurrence still alive
    expect(log.at(-1)).toBe("view-a probe body/main/a"); // same part, designation still valid
    root.admit(handles.composer!, { local: "list", payload: {}, admission: click });
    expect(log.at(-1)).toBe("attributed a,b");
    expect(root.trace.some((entry) => entry.type === "restitution")).toBe(false); // provisional restitutions never published
  });
});

describe("M3 — late callbacks (C.2)", () => {
  it("neither revives a destroyed View nor redirects its result to the new View at the same portion", () => {
    const { root, log, tokens, handles } = setup();
    const old = handles.viewA!;
    root.admit(old, { local: "arm", payload: {}, admission: click });
    root.admit(handles.composer!, { local: "swap", payload: {}, admission: click });
    root.admit(old, {
      local: "result",
      payload: {},
      admission: { kind: "correlated", token: tokens["view-a"]! }
    });
    root.admit(handles.viewA!, {
      local: "result",
      payload: {},
      admission: { kind: "correlated", token: tokens["view-a"]! }
    });
    expect(log.filter((line) => line.endsWith("result"))).toEqual([]);
    expect(
      root.trace.filter((entry) => entry.type === "admission-abandoned").map((entry) =>
        entry.type === "admission-abandoned" && entry.reason
      )
    ).toEqual([
      "occurrence no longer alive",
      "result routed to another occurrence"
    ]);
  });
});

describe("M3 — creation parameters (6.2, A3.d)", () => {
  it("captures parameters by copy and refuses a reference", () => {
    const root = new Root({ causalBound: 10 });
    let received: unknown;
    let parent!: TComponentHandle;
    root.start((context) => {
      parent = context.create({
        name: "parent",
        init: (parentContext) => {
          parentContext.create({
            name: "child",
            init: (childContext) => {
              received = childContext.params();
            }
          }, { params: { productId: 42 } });
        },
        locals: {
          bad: (_payload, context) => {
            context.create({ name: "child2" }, { params: { onDone: () => 0 } });
          }
        }
      });
    });
    expect(received).toEqual({ productId: 42 });
    expect(Object.isFrozen(received)).toBe(true);
    root.admit(parent, { local: "bad", payload: {}, admission: click });
    expect(failures(root)[0]!.code).toBe("NOT_CAPTURABLE");
  });
});
