/**
 * Tests — Feature on the kernel (lot M6.1)
 *
 * Invariants proved:
 *   I1   — a Feature emits only on its own Channel (declared Events, D16)
 *   I2   — a Feature listens to the Events of declared external Channels
 *   I6   — the Entity is reachable only from its owning Feature
 *   I22  — namespace ↔ Feature ↔ Entity is a strict 1:1:1 relation
 *   I48  — handlers are auto-discovered by naming convention
 *   I68  — the namespace is carried by the manifest, not by a static
 *   I94  — the constructor is inert
 */

import { Entity } from "@bonsai/entity";
import { BonsaiNamespaceError, Feature } from "@bonsai/feature";
import type { TChannelDefinition, TChannelToken } from "@bonsai/kernel";
import { describe, expect, it } from "@jest/globals";
import { drive } from "../../../helpers/drive";
import {
  CartEntity,
  CartFeature,
  features,
  item,
  ListenerEntity,
  PricingFeature,
  TItem
} from "./feature.fixtures";

describe("Feature on the kernel — lot M6.1", () => {
  describe("I21 / I68 / I94 — namespace and inert constructor", () => {
    it("exposes the namespace passed to the constructor", () => {
      expect(new CartFeature("cart").namespace).toBe("cart");
    });

    it("has no static namespace (I68)", () => {
      expect((CartFeature as unknown as { namespace?: unknown }).namespace).toBeUndefined();
    });

    it("the constructor creates no Entity: it exists only once the Feature is started (I94)", () => {
      const feature = new CartFeature("cart");
      expect(() => (feature as unknown as { entity: unknown }).entity).toThrow(
        /only once the Feature is started/
      );
    });

    it("an invalid or reserved namespace is refused at construction", () => {
      expect(() => new CartFeature("Cart" as "cart")).toThrow(BonsaiNamespaceError);
      expect(() => new CartFeature("router" as "cart")).toThrow(BonsaiNamespaceError);
    });
  });

  describe("I6 / I22 — the Entity", () => {
    it("holds its state in the kernel: the Entity is readable only inside a handler (I6)", () => {
      const driver = drive(features);
      driver.send(
        "cart",
        "addItem",
        item(2)
      );
      expect(driver.ask<number>(
        "cart",
        "total",
        null
      )).toBe(20);
    });

    it("the Entity's state outside a handler is refused", () => {
      const feature = new CartFeature("cart");
      // Created by the Application when started; here we only check the guard on the Entity itself.
      const entity = new CartEntity();
      expect(() => entity.state).toThrow(/readable only inside a handler/);
      expect(entity.initialState).toEqual({ items: [], total: 0 });
      expect(feature.namespace).toBe("cart");
    });
  });

  describe("I48 / C2 — Command handlers", () => {
    it("on{Name}Command receives the payload and a context, and mutates the Entity", () => {
      const driver = drive(features);
      driver.send(
        "cart",
        "addItem",
        { productId: "abc", quantity: 2, price: 5 }
      );
      expect(driver.ask<TItem[]>(
        "cart",
        "getItems",
        null
      )).toEqual([{ productId: "abc", quantity: 2, price: 5 }]);
      expect(driver.ask<number>(
        "cart",
        "total",
        null
      )).toBe(10);
    });
  });

  describe("I1 / C1 — emit on the Feature's own Channel", () => {
    it("an Event is delivered after the unit that emitted it", () => {
      const driver = drive(features, { listen: [{ namespace: "cart", event: "itemAdded" }] });
      driver.send(
        "cart",
        "addItem",
        item(1)
      );
      expect(driver.received).toEqual([{
        namespace: "cart",
        event: "itemAdded",
        payload: { item: item(1) }
      }]);
    });

    it("an Event the token does not declare is refused and the unit rolled back (D16, G7)", () => {
      const driver = drive(features);
      driver.send(
        "cart",
        "emitUndeclared",
        null
      );
      expect(driver.failures()).toHaveLength(1);
      expect(String(driver.failures()[0]!.error)).toMatch(/UNDECLARED_MESSAGE/);
    });
  });

  describe("I2 / C3 — listen on declared external Channels", () => {
    it("on{Channel}{EventName}Event is discovered and called", () => {
      const driver = drive(features);
      driver.send(
        "cart",
        "addItem",
        item(1)
      );
      expect(driver.ask<string | null>(
        "listener",
        "lastEvent",
        null
      )).toBe("itemAdded");
    });

    it("a method named exactly on{Channel}Event (empty event name) is ignored", () => {
      class Observer extends Feature<ListenerEntity, TChannelDefinition, "observer"> {
        static readonly channel: TChannelToken<TChannelDefinition, "observer"> = {
          namespace: "observer"
        };
        get listens() {
          return [CartFeature.channel] as const;
        }
        get queries() {
          return [] as const;
        }
        protected get Entity() {
          return ListenerEntity;
        }
        onCartEvent(): void {
          throw new Error("must be ignored");
        }
      }
      const driver = drive({ pricing: PricingFeature, cart: CartFeature, observer: Observer });
      driver.send(
        "cart",
        "addItem",
        item(1)
      );
      expect(driver.failures()).toEqual([]);
    });
  });

  describe("I48 — handlers inherited from an ancestor class", () => {
    it("a subclass overriding one handler keeps the handlers it inherits", () => {
      class Derived extends CartFeature {
        override onTotalQuery(): number {
          return -1;
        } // most derived wins
      }
      const driver = drive({ pricing: PricingFeature, cart: Derived });
      driver.send(
        "cart",
        "addItem",
        item(2)
      ); // inherited Command
      expect(driver.ask<TItem[]>(
        "cart",
        "getItems",
        null
      )).toHaveLength(1); // inherited Query
      expect(driver.ask<number>(
        "cart",
        "total",
        null
      )).toBe(-1); // overridden Query
    });
  });
});
