/**
 * Tests — Entity state owned by the kernel (lot M6.1)
 *
 * Invariants proved:
 *   I6   — the state is reachable only inside a handler of the owning Feature
 *   I46  — the state is JSON-serialisable (compile-time, see tests/types)
 *   I97  — patches, inverse patches and changedKeys derive from the recipe
 *   I54  — the event carries the kernel's causal context, not one chosen by the code (ADR-04)
 */

import { bindEntityState, Entity } from "@bonsai/entity";
import { beforeEach, describe, expect, it } from "@jest/globals";
import { drive } from "../../../helpers/drive";
import { behaviour, causes, CounterEntity, events, features, log, TState } from "./entity.fixtures";

beforeEach(() => {
  log.length = 0;
  events.length = 0;
  causes.length = 0;
  behaviour.handler = "ok";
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
});
