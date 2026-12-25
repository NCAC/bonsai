/**
 * Tests — Feature on the kernel (lot M6.1)
 *
 * Invariants proved:
 *   I3   — a Feature replies only on its own Channel
 *   I17  — a Feature queries declared Channels, read-only
 *   D17  — a Feature never addresses a Command
 *   I54  — handlers read the kernel's causal context through `context.cause` (ADR-04)
 *   C.1  — a Feature starts after the Features it queries
 */

import {
  Feature,
  isCamelCaseNamespace,
  isReservedNamespace,
  type TFeatureContext,
  type TFeatureQueryContext
} from "@bonsai/feature";
import type { TCausalContext, TChannelToken } from "@bonsai/kernel";
import { describe, expect, it } from "@jest/globals";
import { drive } from "../../../helpers/drive";
import {
  CartFeature,
  features,
  item,
  ListenerEntity,
  ListenerFeature,
  PRICING,
  PricingFeature,
  type TCartFeatureContext,
  type TCartFeatureDependencies,
  TItem,
  TListenerChannel,
  TPricingChannel
} from "./feature.fixtures";

describe("Feature on the kernel — lot M6.1", () => {
  describe("I3 / C4 — reply to a Query on the Feature's own Channel", () => {
    it("on{Name}Request answers a Query", () => {
      const driver = drive(features);
      driver.send(
        "cart",
        "addItem",
        item(3)
      );
      expect(driver.ask<number>(
        "cart",
        "total",
        null
      )).toBe(30);
    });

    it("an undeclared Query is refused", () => {
      const driver = drive(features);
      expect(() =>
        driver.ask(
          "cart",
          "nothing",
          null
        )
      ).toThrow(/UNDECLARED_MESSAGE/);
    });
  });

  describe("I17 / C5 — context.query to a declared Channel (read-only)", () => {
    it("a handler obtains the typed answer of another Feature", () => {
      const driver = drive(features, { listen: [{ namespace: "cart", event: "priced" }] });
      driver.send(
        "cart",
        "askPricingOnCommand",
        { productId: "prod-2" }
      );
      expect(driver.received.map((message) => message.payload)).toEqual([{ price: 19.99 }]);
    });

    it("a Query to a Channel absent from queries fails the unit, whatever the types say (P2, I17)", () => {
      // Simulates code the types do not reach (JavaScript): pricing is queried but not declared.
      class CartWithoutQueries extends CartFeature {
        override get dependencies() {
          return {} as unknown as TCartFeatureDependencies;
        }
        override onInit(): void {}
      }
      const driver = drive({ pricing: PricingFeature, cart: CartWithoutQueries }, {
        listen: [{ namespace: "cart", event: "priced" }]
      });
      driver.send(
        "cart",
        "askPricingOnCommand",
        { productId: "prod-2" }
      );
      expect(driver.received).toEqual([]);
      expect(driver.failures().map((failure) => String(failure.error))).toEqual([
        expect.stringMatching(/UNDECLARED_DEPENDENCY.*cart does not declare the Channel "pricing"/)
      ]);
    });

    it("a Query to an unknown product answers null (the domain's answer)", () => {
      const driver = drive(features, { listen: [{ namespace: "cart", event: "priced" }] });
      driver.send(
        "cart",
        "askPricingOnCommand",
        { productId: "nope" }
      );
      expect(driver.received.map((message) => message.payload)).toEqual([{ price: null }]);
    });
  });

  describe("I54 / ADR-04 — context.cause, the kernel's causal context", () => {
    it("Command, Query and Event handlers read the context of their delivery, frozen", () => {
      const seen: Record<string, TCausalContext> = {};
      class CartSpy extends CartFeature {
        override onAskPricingOnCommandCommand(
          payload: { productId: string },
          context: TCartFeatureContext
        ): void {
          seen.command = context.cause;
          super.onAskPricingOnCommandCommand(payload, context);
        }
      }
      class PricingSpy extends PricingFeature {
        override onGetItemPriceQuery(
          params: { productId: string },
          context: TFeatureQueryContext
        ): number | null {
          if (seen.command !== undefined) seen.query = context.cause;
          return super.onGetItemPriceQuery(params, context);
        }
      }
      const driver = drive({ pricing: PricingSpy, cart: CartSpy }, {
        listen: [{ namespace: "cart", event: "priced" }]
      });
      driver.send(
        "cart",
        "askPricingOnCommand",
        { productId: "prod-1" }
      );

      expect(seen.command!.originKind).toBe("spontaneous"); // the probe's independent fact
      expect(seen.command!.depth).toBe(1);
      expect(seen.query!.parentId).toBe(seen.command!.id); // the Query continues its author
      expect(seen.query!.originId).toBe(seen.command!.originId);
      expect(Object.isFrozen(seen.command)).toBe(true); // read-only: the code cannot rewrite it
    });

    it("an Event handler reads a continuation of the emitting unit", () => {
      let command!: TCausalContext;
      let event!: TCausalContext;
      class CartSpy extends CartFeature {
        override onAddItemCommand(
          payload: TItem,
          context: TCartFeatureContext
        ): void {
          command = context.cause;
          super.onAddItemCommand(payload, context);
        }
      }
      class ListenerSpy extends ListenerFeature {
        override onCartItemAddedEvent(
          payload: { item: unknown },
          context: TFeatureContext<TListenerChannel, ListenerEntity>
        ): void {
          event = context.cause;
          super.onCartItemAddedEvent(payload, context);
        }
      }
      const driver = drive({ pricing: PricingFeature, cart: CartSpy, listener: ListenerSpy });
      driver.send(
        "cart",
        "addItem",
        item(1)
      );
      expect(event.parentId).toBe(command.id);
      expect(event.depth).toBe(command.depth + 1);
    });
  });

  describe("D17 — a Feature addresses no Command to a Feature", () => {
    it("without adapters.triggers, its context offers no trigger at runtime", () => {
      let seen: Record<string, unknown> | null = null;
      class Spy extends CartFeature {
        override onAddItemCommand(
          _params: TItem,
          context: TCartFeatureContext
        ): void {
          seen = context as unknown as Record<string, unknown>;
        }
      }
      // Registered under the same namespace: Spy overrides the handler of CartFeature.
      const driver = drive({ pricing: PricingFeature, cart: Spy });
      driver.send(
        "cart",
        "addItem",
        item(1)
      );
      expect(seen).not.toBeNull();
      expect("trigger" in seen!).toBe(false);
    });
  });

  describe("onInit() and C.1 — start order by initial dependencies (`dependsOn`)", () => {
    it("a Feature that queries during onInit without declaring the dependency fails at startup", () => {
      class CartWithoutDependency extends CartFeature {
        // Simulates code the types do not reach (JavaScript): dependsOn emptied at runtime.
        override get dependencies() {
          return { queries: [PRICING] } as unknown as TCartFeatureDependencies;
        }
      }
      PricingFeature.started = [];
      // `queries` alone is a permission: cart starts first, and pricing is not ready (C.1).
      expect(() => drive({ cart: CartWithoutDependency, pricing: PricingFeature })).toThrow();
    });

    it("a Feature runs onInit after the Features it queries, even when declared first", () => {
      PricingFeature.started = [];
      // cart is declared before pricing, yet queries it in onInit.
      drive({ cart: CartFeature, pricing: PricingFeature });
      expect(PricingFeature.started).toEqual(["pricing", "cart saw 9.99"]);
    });
  });

  describe("runtime helpers (ADR-08)", () => {
    it("isCamelCaseNamespace", () => {
      expect(isCamelCaseNamespace("userProfile")).toBe(true);
      expect(isCamelCaseNamespace("my-cart")).toBe(false);
    });
    it("isReservedNamespace", () => {
      expect(isReservedNamespace("local")).toBe(true);
      expect(isReservedNamespace("cart")).toBe(false);
    });
  });
});
