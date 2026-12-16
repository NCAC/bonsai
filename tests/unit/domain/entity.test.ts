/**
 * Tests — Entity state owned by the kernel (lot M6.1)
 *
 * Invariants proved:
 *   I6   — the state is reachable only inside a handler of the owning Feature
 *   I46  — the state is JSON-serialisable (compile-time, see tests/types)
 *   I51  — catch-all notification `onAnyEntityUpdated`
 *   I96  — per-key handlers in alphabetical order, then the catch-all
 *   I53  — unknown key in on<Key>EntityUpdated → startup error (sub-case of I96)
 *   I97  — patches, inverse patches and changedKeys derive from the recipe
 *   I54  — the event carries the kernel's causal context, not one chosen by the code (ADR-04)
 *   A4.a — business invariants checked at the end of the unit, not before
 *   G5   — a notification is a deferred message, delivered after the unit
 *   G7   — a failed unit leaves the state exactly as it was
 *   D9   — a notification loop is bounded by the causal bound
 *   I98  — a mutation notifies through the kernel's deferred queue (the FIFO
 *          re-entrance queue of the Entity is gone): ordered, bounded by D9
 */

import { bindEntityState, Entity, type TEntityEvent } from "@bonsai/entity";
import { Feature, type TFeatureContext, type TFeatureQueryContext } from "@bonsai/feature";
import type { TCausalContext, TChannelToken } from "@bonsai/kernel";
import { beforeEach, describe, expect, it } from "@jest/globals";
import { drive } from "../../helpers/drive";

// ─── Fixtures ──────────────────────────────────────────────────────────────

type TState = { count: number; label: string; tags: string[] };

class CounterEntity extends Entity<TState> {
  protected defineInitialState(): TState {
    return { count: 0, label: "start", tags: [] };
  }
  override get invariants() {
    return [
      { name: "count-never-negative", check: (state: TState) => state.count >= 0 },
      { name: "label-not-empty", check: (state: TState) => state.label !== "" }
    ];
  }
}

type TChannel = {
  commands: {
    increment: { by: number };
    setLabel: { label: string };
    noop: null;
    noopWithPayload: null;
    tagTwice: null;
    explode: null;
    breakAndRepair: null;
    breakCount: null;
    withPayload: { payload: unknown };
    loop: null;
    setBoth: null;
    emitThenFail: null;
  };
  events: { countChanged: { count: number } };
  queries: {
    state: { params: null; result: TState };
    notifications: { params: null; result: string[] };
  };
};

/** Observations made by handlers, outside the Feature (no mutable field in a component, A0.c). */
const log: string[] = [];
const events: TEntityEvent<TState>[] = [];
const causes: TCausalContext[] = [];
let handlerBehaviour: "ok" | "throw" | "loop" = "ok";

type TContext = TFeatureContext<TChannel, CounterEntity>;

class CounterFeature extends Feature<CounterEntity, TChannel, "counter"> {
  static readonly channel: TChannelToken<TChannel, "counter"> = {
    namespace: "counter",
    events: ["countChanged"]
  };
  get listens() {
    return [] as const;
  }
  get queries() {
    return [] as const;
  }
  protected get Entity() {
    return CounterEntity;
  }

  onIncrementCommand(payload: { by: number }, context: TContext): void {
    const event = context.mutate("counter:incrementCount", (draft) => {
      draft.count += payload.by;
    });
    if (event !== null) events.push(event);
  }
  onSetLabelCommand(payload: { label: string }, context: TContext): void {
    events.push(
      context.mutate("counter:setLabel", (draft) => {
        draft.label = payload.label;
      })!
    );
  }
  onNoopCommand(_params: null, context: TContext): void {
    log.push(`noop returned ${
      String(context.mutate("counter:rewriteCount", (draft) => {
        draft.label = draft.label;
      }))
    }`);
  }
  onNoopWithPayloadCommand(_params: null, context: TContext): void {
    context.mutate(
      "counter:rewriteCount",
      { payload: 1 },
      () => undefined
    );
  }
  onTagTwiceCommand(_params: null, context: TContext): void {
    context.mutate("counter:addTag", (draft) => {
      draft.tags.push("a");
    });
    context.mutate("counter:addTag", (draft) => {
      draft.tags.push("b");
    });
  }
  onExplodeCommand(_params: null, context: TContext): void {
    context.mutate("counter:explodeRecipe", (draft) => {
      draft.count = 99;
      throw new Error("recipe failed");
    });
  }
  onBreakAndRepairCommand(_params: null, context: TContext): void {
    // Intermediate violation, repaired before the end of the unit (A4.a).
    context.mutate("counter:breakCount", (draft) => {
      draft.count = -5;
    });
    context.mutate("counter:repairCount", (draft) => {
      draft.count = 5;
    });
  }
  onBreakCountCommand(_params: null, context: TContext): void {
    context.mutate("counter:breakCount", (draft) => {
      draft.count = -1;
    });
  }
  onWithPayloadCommand(payloadValue: { payload: unknown }, context: TContext): void {
    causes.push(context.cause);
    events.push(
      context.mutate(
        "counter:incrementWithPayload",
        { payload: payloadValue.payload },
        (draft) => {
          draft.count += 1;
        }
      )!
    );
  }
  onSetBothCommand(_params: null, context: TContext): void {
    // label is written before count: changedKeys follow the patches, handlers follow the alphabet.
    context.mutate("counter:setLabelAndCount", (draft) => {
      draft.label = "both";
      draft.count = 9;
    });
  }
  onLoopCommand(_params: null, context: TContext): void {
    handlerBehaviour = "loop";
    context.mutate("counter:reenterCount", (draft) => {
      draft.count += 1;
    });
  }
  onEmitThenFailCommand(_params: null, context: TContext): void {
    context.mutate("counter:changeCount", (draft) => {
      draft.count = 7;
    });
    context.emit("countChanged", { count: 7 });
    throw new Error("late failure");
  }

  // I96 — notifications
  onCountEntityUpdated(
    previous: number,
    next: number,
    patches: unknown[],
    _context: TContext
  ): void {
    log.push(`count ${previous}->${next} patches=${patches.length}`);
    if (handlerBehaviour === "throw") throw new Error("handler failed");
  }
  onLabelEntityUpdated(previous: string, next: string): void {
    log.push(`label ${previous}->${next}`);
  }
  onTagsEntityUpdated(previous: string[], next: string[]): void {
    log.push(`tags ${previous.length}->${next.length}`);
  }
  onAnyEntityUpdated(event: TEntityEvent<TState>, context: TContext): void {
    log.push(`any ${event.intent} [${event.changedKeys.join(",")}]`);
    if (handlerBehaviour === "loop") {
      context.mutate("counter:reenterCount", (draft) => {
        draft.count += 1;
      });
    }
  }

  onStateQuery(_params: null, _context: TFeatureQueryContext): TState {
    return this.entity.state;
  }
  onNotificationsQuery(): string[] {
    return [...log];
  }
}

const features = { counter: CounterFeature };

beforeEach(() => {
  log.length = 0;
  events.length = 0;
  causes.length = 0;
  handlerBehaviour = "ok";
});

// ─── Tests ─────────────────────────────────────────────────────────────────

describe("Entity on the kernel — lot M6.1", () => {
  describe("initial state and ownership (I6)", () => {
    it("the kernel creates the state from defineInitialState", () => {
      const driver = drive(features);
      expect(driver.ask<TState>(
        "counter",
        "state",
        null
      )).toEqual({ count: 0, label: "start", tags: [] });
    });

    it("the Entity exposes the initial state, unchanged by mutations", () => {
      const entity = new CounterEntity();
      const driver = drive(features);
      driver.send(
        "counter",
        "increment",
        { by: 3 }
      );
      expect(entity.initialState).toEqual({ count: 0, label: "start", tags: [] });
    });

    it("state bindings nest: restoring the inner one brings back the outer one, then none", () => {
      const entity = new CounterEntity();
      const restoreOuter = bindEntityState(entity, () => ({ count: 1, label: "outer", tags: [] }));
      const restoreInner = bindEntityState(entity, () => ({ count: 2, label: "inner", tags: [] }));
      expect(entity.state.label).toBe("inner");
      restoreInner();
      expect(entity.state.label).toBe("outer");
      restoreOuter();
      expect(() => entity.state).toThrow(/readable only inside a handler/);
    });
  });

  describe("context.mutate — immutable update (ADR-10)", () => {
    it("applies the recipe and returns the notification event", () => {
      const driver = drive(features);
      driver.send(
        "counter",
        "increment",
        { by: 2 }
      );
      expect(
        driver.ask<TState>(
          "counter",
          "state",
          null
        ).count
      ).toBe(2);
      expect(events[0]!.intent).toBe("counter:incrementCount");
    });

    it("produces a new state reference and keeps the previous one intact", () => {
      const driver = drive(features);
      driver.send(
        "counter",
        "increment",
        { by: 1 }
      );
      const [event] = events;
      expect(event!.nextState).not.toBe(event!.previousState);
      expect(event!.previousState.count).toBe(0);
      expect(event!.nextState.count).toBe(1);
      expect(Object.isFrozen(event!.nextState)).toBe(true);
    });

    it("a recipe without effect returns null and notifies nobody", () => {
      const driver = drive(features);
      driver.send(
        "counter",
        "noop",
        null
      );
      expect(log).toEqual(["noop returned null"]);
    });

    it("a no-op carrying a payload is still a no-op", () => {
      const driver = drive(features);
      driver.send(
        "counter",
        "noopWithPayload",
        null
      );
      expect(log).toEqual([]);
    });
  });

  describe("I97 — patches and changedKeys", () => {
    it("the event carries patches, inverse patches and the changed keys", () => {
      const driver = drive(features);
      driver.send(
        "counter",
        "increment",
        { by: 4 }
      );
      const [event] = events;
      expect(event!.patches).toEqual([{ op: "replace", path: ["count"], value: 4 }]);
      expect(event!.inversePatches).toEqual([{ op: "replace", path: ["count"], value: 0 }]);
      expect(event!.changedKeys).toEqual(["count"]);
    });

    it("the event carries the payload and the causal context of the mutating unit (I54, ADR-04)", () => {
      const driver = drive(features);
      driver.send(
        "counter",
        "withPayload",
        { payload: { id: 1 } }
      );
      expect(events[0]!.payload).toEqual({ id: 1 });
      expect(events[0]!.context).toBe(causes[0]); // the kernel's context, as read by context.cause
      expect(events[0]!.context.depth).toBe(1); // continuation of the probe's independent fact
      expect(events[0]!.context.originKind).toBe("spontaneous");
    });
  });

  describe("I96 / I51 — notifications are deferred messages (G5)", () => {
    it("arrive after the unit, per key in alphabetical order, then the catch-all", () => {
      const driver = drive(features);
      driver.send(
        "counter",
        "tagTwice",
        null
      );
      // Two mutations of the same key in one unit → two notifications, in order of the mutations.
      expect(log).toEqual([
        "tags 0->1",
        "any counter:addTag [tags]",
        "tags 1->2",
        "any counter:addTag [tags]"
      ]);
      expect(driver.failures()).toEqual([]);
    });

    it("a single mutation notifies its keys alphabetically, then the catch-all", () => {
      const driver = drive(features);
      driver.send(
        "counter",
        "increment",
        { by: 1 }
      );
      driver.send(
        "counter",
        "setLabel",
        { label: "x" }
      );
      expect(log).toEqual([
        "count 0->1 patches=1",
        "any counter:incrementCount [count]",
        "label start->x",
        "any counter:setLabel [label]"
      ]);
    });

    it("several keys changed by one mutation: per-key handlers in alphabetical order, whatever the patch order", () => {
      const driver = drive(features);
      driver.send(
        "counter",
        "setBoth",
        null
      );
      expect(log).toEqual([
        "count 0->9 patches=1",
        "label start->both",
        "any counter:setLabelAndCount [label,count]"
      ]);
    });

    it("a throwing notification handler fails its own unit; the mutation stays", () => {
      const driver = drive(features);
      handlerBehaviour = "throw";
      driver.send(
        "counter",
        "increment",
        { by: 2 }
      );
      expect(driver.failures()).toHaveLength(1);
      expect(
        driver.ask<TState>(
          "counter",
          "state",
          null
        ).count
      ).toBe(2);
    });

    it("an unknown key in on<Key>EntityUpdated is refused before any unit runs (I53, I96)", () => {
      class Bad extends CounterFeature {
        onNothingEntityUpdated(): void {/* no such key */}
      }
      expect(() => drive({ counter: Bad })).toThrow(/I96.*unknown key "nothing"/);
    });
  });

  describe("G7 — a failed unit leaves the state exactly as it was", () => {
    it("a recipe that throws rolls back the unit", () => {
      const driver = drive(features);
      driver.send(
        "counter",
        "increment",
        { by: 1 }
      );
      driver.send(
        "counter",
        "explode",
        null
      );
      expect(driver.failures()).toHaveLength(1);
      expect(
        driver.ask<TState>(
          "counter",
          "state",
          null
        ).count
      ).toBe(1);
    });

    it("an Event emitted in a failed unit is never delivered", () => {
      const driver = drive(features, { listen: [{ namespace: "counter", event: "countChanged" }] });
      driver.send(
        "counter",
        "emitThenFail",
        null
      );
      expect(driver.received).toEqual([]);
      expect(
        driver.ask<TState>(
          "counter",
          "state",
          null
        ).count
      ).toBe(0);
    });
  });

  describe("A4.a — invariants at the end of the unit", () => {
    it("an invariant violated at the end fails the unit and restores the state", () => {
      const driver = drive(features);
      driver.send(
        "counter",
        "breakCount",
        null
      );
      expect(driver.failures()).toHaveLength(1);
      expect(String(driver.failures()[0]!.error)).toMatch(/count-never-negative/);
      expect(
        driver.ask<TState>(
          "counter",
          "state",
          null
        ).count
      ).toBe(0);
    });

    it("a violation repaired before the end of the unit is accepted", () => {
      const driver = drive(features);
      driver.send(
        "counter",
        "breakAndRepair",
        null
      );
      expect(driver.failures()).toEqual([]);
      expect(
        driver.ask<TState>(
          "counter",
          "state",
          null
        ).count
      ).toBe(5);
    });
  });

  describe("D9, I98 — a notification loop is bounded", () => {
    it("a handler that mutates on every notification stops at the causal bound", () => {
      const driver = drive(features, { causalBound: 5 });
      driver.send(
        "counter",
        "loop",
        null
      );
      // The chain is cut by a single failed unit; everything before it stays applied.
      expect(driver.failures().map((context) => String(context.error))).toEqual([
        expect.stringMatching(/CAUSAL_BOUND.*exceeds bound 5/)
      ]);
      expect(
        driver.ask<TState>(
          "counter",
          "state",
          null
        ).count
      ).toBe(4);
    });
  });
});
