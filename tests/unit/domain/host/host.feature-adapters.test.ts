/**
 * Test — a Feature reaches the adapters of the domain under the `adapters`
 * key of its dependencies (ADR-36, D17, A4.b).
 *
 * @jest-environment jsdom
 */

import { Entity } from "@bonsai/entity";
import {
  Feature,
  type TFeatureCallbacks,
  type TFeatureContext,
  type TFeatureDependencies
} from "@bonsai/feature";
import { HistoryAdapter } from "@bonsai/host";
import type { TChannelToken } from "@bonsai/kernel";
import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import { drive, type TDrive } from "../../../helpers/drive";
import { PrefixStoreAdapter } from "./host.fixtures";

const cartStore = PrefixStoreAdapter.scope("cartStore", { prefix: "cart:" });
const prefsStore = PrefixStoreAdapter.scope("prefsStore", { prefix: "prefs:" });

class SavedEntity
  extends Entity<{ saved: string | null; heard: number }, "cart:saved" | "cart:heard">
{
  protected defineInitialState() {
    return { saved: null, heard: 0 };
  }
}
type TCartChannel = {
  commands: { save: { value: string }; saveElsewhere: { value: string } };
  events: Record<never, never>;
  queries: {
    saved: { params: null; result: string | null };
    heard: { params: null; result: number };
  };
};
const cartFeatureDependencies = {
  adapters: {
    listens: [cartStore.channel],
    queries: [cartStore.channel],
    triggers: [cartStore.channel]
  }
} as const satisfies TFeatureDependencies;
type TDependencies = typeof cartFeatureDependencies;
type TContext = TFeatureContext<TCartChannel, SavedEntity, TDependencies>;

class CartFeature extends Feature<SavedEntity, TCartChannel, "cart", TDependencies>
  implements TFeatureCallbacks<TCartChannel, SavedEntity, TDependencies>
{
  static readonly channel: TChannelToken<TCartChannel, "cart"> = { namespace: "cart", events: [] };
  get dependencies() {
    return cartFeatureDependencies;
  }
  protected get Entity() {
    return SavedEntity;
  }
  onSaveCommand({ value }: { value: string }, context: TContext): void {
    context.trigger(
      cartStore.channel,
      "set",
      { key: "last", value }
    );
  }
  onSaveElsewhereCommand({ value }: { value: string }, context: TContext): void {
    // Defeats the types, as a cast would: the Feature checks again (I66).
    context.trigger(
      prefsStore.channel as never,
      "set" as never,
      { key: "last", value } as never
    );
  }
  onCartStoreChangedEvent(_payload: { key: string; value: string }, context: TContext): void {
    const saved = context.query(
      cartStore.channel,
      "get",
      { key: "last" }
    );
    context.mutate("cart:saved", (draft) => {
      draft.saved = saved;
    });
  }
  onCartStoreChangedElsewhereEvent(_payload: unknown, context: TContext): void {
    context.mutate("cart:heard", (draft) => {
      draft.heard += 1;
    });
  }
  onCartStoreRefreshedEvent(): void {}
  onCartStoreFailedEvent(): void {}
  onSavedQuery(): string | null {
    return this.entity.state.saved;
  }
  onHeardQuery(): number {
    return this.entity.state.heard;
  }
}

let current: TDrive | null = null;
const start = (features: Record<string, unknown> = { cart: CartFeature }): TDrive => {
  current = drive(features as never, {
    document,
    router: true,
    adapters: [cartStore, prefsStore, HistoryAdapter]
  });
  return current;
};
const refusal = (run: () => unknown): string => {
  try {
    run();
  } catch (error) {
    return String(((error as { cause?: Error }).cause ?? (error as Error)).message);
  }
  return "";
};

describe("A Feature and the adapters of the domain (ADR-36)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });
  afterEach(() => {
    current?.application.stop();
    current = null;
  });

  it("commands the adapter, hears its Event and asks its Query", () => {
    const driver = start();
    driver.send(
      "cart",
      "save",
      { value: "socks" }
    );
    expect(window.localStorage.getItem("cart:last")).toBe("socks");
    expect(driver.ask(
      "cart",
      "saved",
      null
    )).toBe("socks");
  });

  it("restores its state at startup from an adapter it depends on (ADR-37, C.1)", () => {
    window.localStorage.setItem("cart:last", "boots");
    const restoringDependencies = {
      adapters: {
        listens: [cartStore.channel],
        queries: [cartStore.channel],
        triggers: [cartStore.channel]
      },
      dependsOn: [cartStore.channel]
    } as const satisfies TFeatureDependencies;
    class Restoring extends CartFeature {
      override get dependencies() {
        return restoringDependencies as never;
      }
      override onInit(context: TContext): void {
        const saved = context.query(
          cartStore.channel,
          "get",
          { key: "last" }
        );
        context.mutate("cart:saved", (draft) => {
          draft.saved = saved;
        });
      }
    }
    expect(
      start({ cart: Restoring }).ask(
        "cart",
        "saved",
        null
      )
    ).toBe("boots");
  });

  it("without the startup dependency, the adapter is not ready when the Feature starts", () => {
    class Hasty extends CartFeature {
      override onInit(context: TContext): void {
        context.query(
          cartStore.channel,
          "get",
          { key: "last" }
        );
      }
    }
    expect(refusal(() => start({ cart: Hasty }))).toMatch(
      /\[TARGET_NOT_READY\] — PrefixStoreAdapter is not ready \(C.1\)/
    );
  });

  it("commanding an adapter it does not declare fails its unit", () => {
    const driver = start();
    driver.send(
      "cart",
      "saveElsewhere",
      { value: "socks" }
    );
    expect(window.localStorage.getItem("prefs:last")).toBeNull();
    expect(String(driver.failures()[0]?.error)).toMatch(
      /Feature "cart" addresses "prefsStore:set" without declaring it in `adapters.triggers`/
    );
  });

  it("an adapter declared outside `adapters` is refused before startup", () => {
    class Misplaced extends CartFeature {
      override get dependencies() {
        return { listens: [cartStore.channel] } as never;
      }
    }
    expect(refusal(() => start({ cart: Misplaced }))).toMatch(
      /Feature "cart" declares the adapter "cartStore" outside `adapters`/
    );
  });

  it("a Channel that is not an adapter is refused under `adapters`", () => {
    class Confused extends CartFeature {
      override get dependencies() {
        return { adapters: { queries: [{ namespace: "router" }] } } as never;
      }
    }
    expect(refusal(() => start({ cart: Confused }))).toMatch(
      /Feature "cart" declares "router" under `adapters`, which is not an adapter of this application/
    );
  });

  it("an adapter of the user interface is refused under `adapters` (A4.b)", () => {
    class Reaching extends CartFeature {
      override get dependencies() {
        return { adapters: { triggers: [HistoryAdapter.channel] } } as never;
      }
    }
    expect(refusal(() => start({ cart: Reaching }))).toMatch(
      /Feature "cart" declares "history", an adapter of the user interface/
    );
  });
});
