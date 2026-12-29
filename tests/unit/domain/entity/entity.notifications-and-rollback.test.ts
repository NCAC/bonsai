/**
 * Tests — Entity state owned by the kernel (lot M6.1)
 *
 * Invariants proved:
 *   I51  — catch-all notification `onAnyEntityUpdated`
 *   I96  — per-key handlers in alphabetical order, then the catch-all
 *   I53  — unknown key in on<Key>EntityUpdated → startup error (sub-case of I96)
 *   A4.a — business invariants checked at the end of the unit, not before
 *   G5   — a notification is a deferred message, delivered after the unit
 *   G7   — a failed unit leaves the state exactly as it was
 *   D9   — a notification loop is bounded by the causal bound
 *   I98  — a mutation notifies through the kernel's deferred queue (the FIFO
 *          re-entrance queue of the Entity is gone): ordered, bounded by D9
 */

import { Entity } from "@bonsai/entity";
import { beforeEach, describe, expect, it } from "@jest/globals";
import { drive } from "../../../helpers/drive";
import {
  behaviour,
  causes,
  CounterFeature,
  events,
  features,
  log,
  TState
} from "./entity.fixtures";

beforeEach(() => {
  log.length = 0;
  events.length = 0;
  causes.length = 0;
  behaviour.handler = "ok";
});

// ─── Tests ─────────────────────────────────────────────────────────────────

describe("Entity on the kernel — lot M6.1", () => {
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
      behaviour.handler = "throw";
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

    it("an unknown key in on<Key>EntityUpdated is refused before any unit runs (I53)", () => {
      class Bad extends CounterFeature {
        onNothingEntityUpdated(): void {/* no such key */}
      }
      expect(() => drive({ counter: Bad })).toThrow(/UNKNOWN_ENTITY_KEY.*unknown key "nothing"/);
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
