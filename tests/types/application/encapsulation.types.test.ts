/**
 * Tests — encapsulation of the application surface
 *
 * Covers:
 *   I6 — `Feature.entity` is `protected`: out of reach outside the Feature
 *            and its subclasses (compile time, `@ts-expect-error`).
 *   I15    — neither `Root` nor the former `Radio` is exposed by `@bonsai/core` (the application surface).
 *   I80    — `Channel` is not exposed by `@bonsai/core`: the Channel stays
 *            private behind its Feature.
 *
 * `Radio` and `Channel` no longer exist (lot M6.3b); the messages go through `Root`, exported by `@bonsai/kernel` for the use
 * between the packages of the framework (ADR-28); an application developer imports
 * from `@bonsai/core` only.
 *
 * @jest-environment node
 */

import * as Core from "@bonsai/core";
import { Entity } from "@bonsai/entity";
import { Feature } from "@bonsai/feature";
import { type TChannelDefinition, type TChannelToken } from "@bonsai/kernel";
import { describe, expect, it } from "@jest/globals";

type TCounterState = { count: number };

class CounterEntity extends Entity<TCounterState, never> {
  protected defineInitialState(): TCounterState {
    return { count: 0 };
  }
}

class CounterFeature extends Feature<
  CounterEntity,
  TChannelDefinition,
  "counter"
> {
  static readonly channel: TChannelToken<TChannelDefinition, "counter"> = {
    namespace: "counter"
  };
  get dependencies() {
    return {} as const;
  }
  protected get Entity() {
    return CounterEntity;
  }
}

describe("Encapsulation Feature → Entity [I6]", () => {
  it("I6 — `entity` is out of reach outside the Feature (compile time)", () => {
    const feature = new CounterFeature("counter");
    // Never run: the getter throws until the Feature is started (I94).
    const read = () =>
      // @ts-expect-error — `entity` is protected (I6)
      feature.entity;
    void read;
  });
});

describe("Application surface @bonsai/core [I15, I80]", () => {
  it("I15 — `Radio` is not exported by @bonsai/core", () => {
    // @ts-expect-error — `Radio` is absent from the application surface (I15)
    void Core.Radio;
    expect("Radio" in Core).toBe(false);
  });

  it("I15 — `Root`, the communication kernel, is not exported by @bonsai/core", () => {
    // @ts-expect-error — `Root` is absent from the application surface (I15)
    void Core.Root;
    expect("Root" in Core).toBe(false);
  });

  it("I80 — `Channel` is not exported by @bonsai/core", () => {
    // @ts-expect-error — `Channel` is absent from the application surface (I80)
    void Core.Channel;
    expect("Channel" in Core).toBe(false);
  });
});
