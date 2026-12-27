/**
 * Test — the reading of a root for the DevTools (ADR-40): living Channels and
 * their subscribers, Entities, candidate states, bounded trace.
 */

import { InvariantError, Root, type TEntityDefinition, type TManifestEntry } from "@bonsai/kernel";
import { describe, expect, it } from "@jest/globals";

type TCounter = { value: number };
const counterEntity: TEntityDefinition<TCounter> = {
  name: "counter",
  initial: { value: 0 },
  invariants: [{ name: "positive", check: (state) => state.value >= 0 }]
};

const counter: TManifestEntry = {
  name: "counter",
  entity: counterEntity,
  locals: { ping: () => undefined },
  channel: {
    namespace: "counter",
    events: ["changed"],
    commands: { add: (_payload, context) => context.emit("changed") },
    queries: { value: (_payload, context) => context.state<TCounter>().value }
  }
};
/** A Channel that declares nothing, and has no Entity. */
const bare: TManifestEntry = { name: "bare", channel: { namespace: "bare" } };
const listener = (name: string): TManifestEntry => ({
  name,
  listens: [{ namespace: "counter", event: "changed", handler: () => undefined }]
});

const started = (options: { traceLimit?: number } = {}): Root => {
  const root = new Root({ causalBound: 50, ...options });
  root.startFromManifest([counter, bare, listener("first"), listener("second")]);
  return root;
};

describe("Inspection of a root (ADR-40)", () => {
  it("lists the living Channels, with the subscribers of each Event in the order of delivery", () => {
    expect(started().inspect().channels()).toEqual([
      {
        namespace: "counter",
        owner: "counter",
        commands: ["add"],
        queries: ["value"],
        events: { changed: ["first", "second"] }
      },
      { namespace: "bare", owner: "bare", commands: [], queries: [], events: {} }
    ]);
  });

  it("reads the Entities, and checks a candidate state without changing anything (A4.a)", () => {
    const inspection = started().inspect();
    expect(inspection.entities()).toEqual({ counter: { value: 0 } });
    expect(inspection.checkEntity("counter", { value: 3 })).toBeNull();
    expect(inspection.checkEntity("counter", { value: -1 })!.error).toBeInstanceOf(InvariantError);
    expect(() => inspection.checkEntity("bare", {})).toThrow(/the Channel "bare" has no Entity/);
    expect(inspection.entities()).toEqual({ counter: { value: 0 } });
  });

  it("gives the owner of a living Channel, to admit an occurrence to it", () => {
    const inspection = started().inspect();
    expect(inspection.ownerOf("counter")?.name).toBe("counter");
    expect(inspection.ownerOf("unknown")).toBeNull();
  });

  it("an invariant that throws is a failure, not a crash of the reading", () => {
    const root = new Root({ causalBound: 50 });
    const fragile: TManifestEntry = {
      name: "fragile",
      entity: {
        name: "fragile",
        initial: {},
        invariants: [{
          name: "boom",
          check: (state) => {
            if ((state as { explode?: boolean }).explode === true) throw new Error("boom");
            return true;
          }
        }]
      },
      channel: { namespace: "fragile" }
    };
    root.startFromManifest([fragile]);
    expect(String(root.inspect().checkEntity("fragile", { explode: true })!.error)).toMatch(/boom/);
  });

  it("keeps the last entries of the trace only; 1 000 by default", () => {
    const sink: unknown[] = [];
    const root = new Root({ causalBound: 50, traceLimit: 2, onTrace: (entry) => sink.push(entry) });
    root.startFromManifest([counter, listener("first")]);
    for (let index = 0; index < 5; index++) {
      root.admit(root.inspect().ownerOf("counter")!, {
        local: "ping",
        payload: null,
        admission: { kind: "independent" }
      });
    }
    expect(root.trace).toHaveLength(2);
    expect(sink.length).toBeGreaterThan(2);
    const unbounded = started();
    for (let index = 0; index < 1100; index++) {
      unbounded.admit(unbounded.inspect().ownerOf("counter")!, {
        local: "ping",
        payload: null,
        admission: { kind: "independent" }
      });
    }
    expect(unbounded.trace).toHaveLength(1000);
  });
});
