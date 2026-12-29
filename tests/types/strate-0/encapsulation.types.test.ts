/**
 * Tests — Encapsulation de la surface applicative
 *
 * Couvre :
 *   I6 — `Feature.entity` est `protected` : inaccessible hors de la Feature
 *            et de ses sous-classes (compile-time, `@ts-expect-error`).
 *   I15    — ni `Root` ni l'ancien `Radio` ne sont exposés par `@bonsai/core` (surface applicative).
 *   I80    — `Channel` n'est pas exposé par `@bonsai/core` : le Channel reste
 *            privé derrière sa Feature.
 *
 * `Radio` et `Channel` n'existent plus (lot M6.3b) ; les messages passent par `Root`, exporté par `@bonsai/kernel` pour l'usage
 * inter-packages du framework (ADR-28) ; le développeur applicatif importe
 * exclusivement depuis `@bonsai/core`.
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
  it("I6 — `entity` est inaccessible hors de la Feature (compile-time)", () => {
    const feature = new CounterFeature("counter");
    // Jamais exécuté : le getter lève tant que la Feature n'est pas démarrée (I94).
    const read = () =>
      // @ts-expect-error — `entity` est protected (I6)
      feature.entity;
    void read;
  });
});

describe("Surface applicative @bonsai/core [I15, I80]", () => {
  it("I15 — `Radio` n'est pas exporté par @bonsai/core", () => {
    // @ts-expect-error — `Radio` absent de la surface applicative (I15)
    void Core.Radio;
    expect("Radio" in Core).toBe(false);
  });

  it("I15 — `Root`, le noyau de communication, n'est pas exporté par @bonsai/core", () => {
    // @ts-expect-error — `Root` absent de la surface applicative (I15)
    void Core.Root;
    expect("Root" in Core).toBe(false);
  });

  it("I80 — `Channel` n'est pas exporté par @bonsai/core", () => {
    // @ts-expect-error — `Channel` absent de la surface applicative (I80)
    void Core.Channel;
    expect("Channel" in Core).toBe(false);
  });
});
