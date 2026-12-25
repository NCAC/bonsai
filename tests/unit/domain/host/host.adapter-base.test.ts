/**
 * Test — the base of the adapters of the host (ADR-36, annex B.4).
 *
 * Exercised through `PrefixStoreAdapter`, an adapter of the domain with
 * several instances written on the base as a class of the catalogue would be.
 * The history adapter covers the closed world and the user interface part
 * (tests/unit/domain/router/).
 *
 * @jest-environment jsdom
 */

import { Application } from "@bonsai/application";
import { HistoryAdapter, LifecycleAdapter, ScopedAdapter } from "@bonsai/host";
import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import { drive, type TDrive } from "../../../helpers/drive";
import { guards, PrefixStoreAdapter } from "./host.fixtures";

const cartStore = PrefixStoreAdapter.scope("cartStore", { prefix: "cart:" });
const prefsStore = PrefixStoreAdapter.scope("prefsStore", { prefix: "prefs:" });

const listened = ["changed", "changedElsewhere", "refreshed", "failed"].flatMap((event) => [
  { namespace: "cartStore", event },
  { namespace: "prefsStore", event }
]);

let current: TDrive | null = null;
const start = (): TDrive => {
  current = drive({}, { document, adapters: [cartStore, prefsStore], listen: listened });
  return current;
};
const events = (
  driver: TDrive,
  namespace: string,
  event: string
): unknown[] =>
  driver.received.filter((message) => message.namespace === namespace && message.event === event)
    .map((message) => message.payload);

describe("The base of the adapters (ADR-36)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    guards.installed = 0;
  });
  afterEach(() => {
    current?.application.stop();
    current = null;
  });

  describe("instances declared by scope", () => {
    it("each instance has its namespace and its perimeter", () => {
      window.localStorage.setItem("cart:item", "apple");
      window.localStorage.setItem("prefs:theme", "dark");
      const driver = start();
      expect(driver.ask(
        "cartStore",
        "get",
        { key: "item" }
      )).toBe("apple");
      expect(driver.ask(
        "cartStore",
        "get",
        { key: "theme" }
      )).toBeNull();
      expect(driver.ask(
        "prefsStore",
        "get",
        { key: "theme" }
      )).toBe("dark");

      driver.send(
        "cartStore",
        "set",
        { key: "count", value: "2" }
      );
      expect(window.localStorage.getItem("cart:count")).toBe("2");
      expect(events(
        driver,
        "cartStore",
        "changed"
      )).toEqual([{ key: "count", value: "2" }]);
      expect(events(
        driver,
        "prefsStore",
        "changed"
      )).toEqual([]);
      expect(driver.ask(
        "cartStore",
        "get",
        { key: "count" }
      )).toBe("2");
    });

    it("the token of an instance carries its namespace and its part", () => {
      expect(cartStore.channel).toEqual({ namespace: "cartStore", part: "domain" });
      expect(HistoryAdapter.channel).toEqual({ namespace: "history", part: "interface" });
      expect(HistoryAdapter.with({ traversalTimeoutMs: 10 })).toMatchObject({
        adapter: HistoryAdapter,
        namespace: "history",
        params: { traversalTimeoutMs: 10 }
      });
    });

    it("the Application refuses overlapping perimeters, a repeated namespace, and an unscoped class", () => {
      const nested = PrefixStoreAdapter.scope("cartItems", { prefix: "cart:items:" });
      expect(() => new Application({ document, adapters: [cartStore, nested] })).toThrow(
        /perimeters "cart:" \(cartStore\) and "cart:items:" \(cartItems\) of the category "prefixStore" overlap/
      );
      const twice = PrefixStoreAdapter.scope("cartStore", { prefix: "basket:" });
      expect(() => new Application({ document, adapters: [cartStore, twice] })).toThrow(
        /two adapters are declared under the namespace "cartStore"/
      );
      expect(() => new Application({ document, adapters: [PrefixStoreAdapter as never] })).toThrow(
        /declare each with `PrefixStoreAdapter.scope\(namespace, params\)`/
      );
      expect(() => new Application({ document, adapters: [class Plain {} as never] })).toThrow(
        /Plain is not an adapter of the host/
      );
      expect(() => new Application({ document, adapters: [{} as never] })).toThrow(
        /this class is not an adapter of the host/
      );
    });

    it("a category of several instances must declare the perimeter of its instances", () => {
      abstract class Unbounded extends ScopedAdapter<"domain", never, never, never, never, never> {}
      expect(() => Unbounded.perimeter({})).toThrow(
        /Unbounded does not declare the perimeter of its instances/
      );
    });
  });

  describe("coordination between the roots of one host (B.2, B.3, ADR-37)", () => {
    it("a category of one instance per host is refused to a second root, until the first stops", () => {
      const first = new Application({
        document,
        router: true,
        adapters: [HistoryAdapter],
        onTrace: null
      });
      first.start();
      const second = new Application({
        document,
        router: true,
        adapters: [HistoryAdapter],
        onTrace: null
      });
      expect(() => second.start()).toThrow(
        /the adapter of the category "history" is already active in another root of this host/
      );
      first.stop();
      const third = new Application({
        document,
        router: true,
        adapters: [HistoryAdapter],
        onTrace: null
      });
      expect(() => third.start()).not.toThrow();
      third.stop();
    });

    it("a perimeter that extends one of another root is refused; a disjoint one is accepted", () => {
      const first = new Application({ document, adapters: [cartStore], onTrace: null });
      first.start();
      const nested = new Application({
        document,
        adapters: [PrefixStoreAdapter.scope("cartItems", { prefix: "cart:items:" })],
        onTrace: null
      });
      expect(() => nested.start()).toThrow(
        /the perimeter "cart:items:" \(cartItems\) overlaps "cart:" \(cartStore\), declared by another root/
      );
      const disjoint = new Application({
        document,
        adapters: [prefsStore, LifecycleAdapter],
        onTrace: null
      });
      expect(() => disjoint.start()).not.toThrow();
      disjoint.stop();
      first.stop();
    });

    it("a root abandoned at startup reserves nothing", () => {
      class Broken extends PrefixStoreAdapter {
        protected override describe(): never {
          throw new Error("broken");
        }
      }
      const failed = new Application({
        document,
        adapters: [Broken.scope("cartStore", { prefix: "cart:" })],
        onTrace: null
      });
      expect(() => failed.start()).toThrow();
      const next = new Application({ document, adapters: [cartStore], onTrace: null });
      expect(() => next.start()).not.toThrow();
      next.stop();
    });
  });

  describe("observation and common trunk", () => {
    it("a Query answers the integrated observation, never a fresh reading of the host (C.5)", () => {
      const driver = start();
      window.localStorage.setItem("cart:item", "pear"); // not notified
      expect(driver.ask(
        "cartStore",
        "get",
        { key: "item" }
      )).toBeNull();
      driver.send(
        "cartStore",
        "refresh",
        null
      );
      expect(events(
        driver,
        "cartStore",
        "refreshed"
      )).toEqual([{ count: 1 }]);
      expect(driver.ask(
        "cartStore",
        "get",
        { key: "item" }
      )).toBe("pear");
    });

    it("an invalid request fails its unit before anything is engaged (G7)", () => {
      const driver = start();
      driver.send(
        "cartStore",
        "set",
        { key: "", value: "x" }
      );
      expect(String(driver.failures()[0]!.error)).toMatch(/an entry needs a key/);
      expect(window.localStorage.length).toBe(0);
      expect(events(
        driver,
        "cartStore",
        "failed"
      )).toEqual([]);
    });

    it("an effect that throws is announced by failed, with its operation and its reason", () => {
      const driver = start();
      const setItem = Storage.prototype.setItem;
      Storage.prototype.setItem = () => {
        throw new Error("quota exceeded");
      };
      try {
        driver.send(
          "cartStore",
          "set",
          { key: "item", value: "x" }
        );
      } finally {
        Storage.prototype.setItem = setItem;
      }
      expect(events(
        driver,
        "cartStore",
        "failed"
      )).toEqual([{ operation: "set", reason: "quota exceeded" }]);
      expect(driver.failures()).toEqual([]);
    });

    it("a refresh whose reading throws is announced by failed, the observation kept", () => {
      const driver = start();
      const key = Storage.prototype.key;
      Storage.prototype.key = () => {
        throw new Error("storage unavailable");
      };
      window.localStorage.setItem("cart:item", "pear");
      try {
        driver.send(
          "cartStore",
          "refresh",
          null
        );
      } finally {
        Storage.prototype.key = key;
      }
      expect(events(
        driver,
        "cartStore",
        "failed"
      )).toEqual([{ operation: "refresh", reason: "storage unavailable" }]);
      expect(driver.ask(
        "cartStore",
        "get",
        { key: "item" }
      )).toBeNull();
    });
  });

  describe("notifications and held resources", () => {
    it("a notification never correlatable is admitted with an unknown antecedent (C.4)", () => {
      const driver = start();
      window.dispatchEvent(new StorageEvent("storage", { key: "cart:item", newValue: "plum" }));
      expect(events(
        driver,
        "cartStore",
        "changedElsewhere"
      )).toEqual([{ key: "item", classification: "unknown" }]);
      expect(events(
        driver,
        "prefsStore",
        "changedElsewhere"
      )).toEqual([]);
      expect(driver.ask(
        "cartStore",
        "get",
        { key: "item" }
      )).toBe("plum");
    });

    it("a resource held on the host is released on demand, or when the Application stops (B.2)", () => {
      const driver = start();
      driver.send(
        "cartStore",
        "guard",
        null
      );
      expect(guards.installed).toBe(1);
      driver.send(
        "cartStore",
        "release",
        null
      );
      expect(guards.installed).toBe(0);
      driver.send(
        "cartStore",
        "guard",
        null
      );
      driver.send(
        "prefsStore",
        "guard",
        null
      );
      expect(guards.installed).toBe(2);
      driver.application.stop();
      expect(guards.installed).toBe(0);
      current = null;
    });
  });

  describe("reserved operations (B.4)", () => {
    it("a specialization that redefines the description or the dependencies is refused at startup", () => {
      class Rewritten extends PrefixStoreAdapter {
        protected override describe(): never {
          throw new Error("never described");
        }
      }
      class Rewired extends PrefixStoreAdapter {
        override get dependencies() {
          return {};
        }
      }
      for (const Specialized of [Rewritten, Rewired]) {
        const app = new Application({
          document,
          onTrace: null,
          adapters: [Specialized.scope("cartStore", { prefix: "cart:" })]
        });
        expect(() => app.start()).toThrow(
          /redefines "(describe|dependencies)", reserved to the adapters of the catalogue/
        );
      }
    });
  });
});
