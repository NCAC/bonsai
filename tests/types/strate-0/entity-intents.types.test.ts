/**
 * Type tests — closed list of the intents of an Entity (ADR-12)
 *
 * Covers:
 *   I104 — the intent of `context.mutate()` belongs to the list the Entity
 *          declares (`Entity<TStructure, TIntent>`), of the form `ns:verb`,
 *          and its prefix is the namespace of the owning Feature.
 *
 * Each rejected case is a `@ts-expect-error`: `pnpm tsc:check:tests` fails if
 * it compiles (TS2578). The runtime part only keeps Jest from reporting an
 * empty suite.
 *
 * @jest-environment node
 */

import { Entity, type TEntityIntent } from "@bonsai/entity";
import { Feature, type TFeatureContext } from "@bonsai/feature";
import type { TChannelDefinition, TChannelToken } from "@bonsai/kernel";
import { describe, expect, it } from "@jest/globals";

type TCartState = { items: string[] };
type TCartIntent = "cart:addItem" | "cart:removeItem";

class CartEntity extends Entity<TCartState, TCartIntent> {
  protected defineInitialState(): TCartState {
    return { items: [] };
  }
}

class CartFeature extends Feature<CartEntity, TChannelDefinition, "cart"> {
  static readonly channel: TChannelToken<TChannelDefinition, "cart"> = { namespace: "cart" };
  get listens() {
    return [] as const;
  }
  get queries() {
    return [] as const;
  }
  protected get Entity() {
    return CartEntity;
  }
}

/** Never called: only the type checks of its body matter. */
function mutations(context: TFeatureContext<TChannelDefinition, CartEntity>): void {
  context.mutate("cart:addItem", (draft) => {
    draft.items.push("a");
  });
  context.mutate(
    "cart:removeItem",
    { payload: "a" },
    (draft) => {
      draft.items.pop();
    }
  );
  // @ts-expect-error — I104: a typo is not in the list
  context.mutate("cart:addItm", () => {});
  // @ts-expect-error — I104: a free string is refused
  context.mutate("anything" as string, () => {});
}

describe("Entity intents [I104]", () => {
  it("I104 — the intents are the list the Entity declares", () => {
    const intents: TEntityIntent<CartEntity>[] = ["cart:addItem", "cart:removeItem"];
    // @ts-expect-error — I104: outside the list of CartEntity
    const other: TEntityIntent<CartEntity> = "cart:clear";
    void other;
    void mutations;
    expect(intents).toHaveLength(2);
  });

  it("I104 — an Entity must declare its intents, of the form ns:verb", () => {
    // @ts-expect-error — I104: the list is required
    abstract class NoList extends Entity<TCartState> {}
    // @ts-expect-error — I104: an intent without namespace
    abstract class NoNamespace extends Entity<TCartState, "addItem"> {}
    // An Entity that is never mutated declares no intent.
    abstract class ReadOnly extends Entity<TCartState, never> {}
    void NoList;
    void NoNamespace;
    void ReadOnly;
    expect(new CartFeature("cart").namespace).toBe("cart");
  });

  it("I104 — the Feature checks that every intent starts with its namespace", () => {
    // @ts-expect-error — I104: the intents of CartEntity are not "user:…"
    abstract class WrongNamespace extends Feature<CartEntity, TChannelDefinition, "user"> {}
    abstract class MixedEntity extends Entity<TCartState, "cart:addItem" | "user:login"> {}
    // @ts-expect-error — I104: one intent outside the namespace is enough
    abstract class Mixed extends Feature<MixedEntity, TChannelDefinition, "cart"> {}
    void WrongNamespace;
    void Mixed;
    expect(true).toBe(true);
  });
});
