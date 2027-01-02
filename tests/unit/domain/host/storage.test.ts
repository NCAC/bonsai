/**
 * Test — the local and session storage adapters (sheets `docs/adaptateurs/stockage-local.md` and
 * `docs/adaptateurs/stockage-session.md`, ADR-37): JSON values, observation integrated,
 * changes made elsewhere, disjoint perimeters.
 *
 * @jest-environment jsdom
 */

import { LocalStorageAdapter, SessionStorageAdapter, type TStorageRead } from "@bonsai/host";
import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import { drive, type TDrive } from "../../../helpers/drive";

type TCartEntries = { readonly items: readonly string[]; readonly coupon: string };
const cartStorage = LocalStorageAdapter.entries<TCartEntries>().scope("cartStorage", {
  prefix: "cart:"
});
const prefsStorage = LocalStorageAdapter.scope("prefsStorage", { prefix: "prefs:" });
const tabStorage = SessionStorageAdapter.scope("tabStorage", { prefix: "cart:" });

const listened = ["changed", "changedElsewhere", "refreshed", "failed"].flatMap((event) =>
  ["cartStorage", "prefsStorage", "tabStorage"].map((namespace) => ({ namespace, event }))
);

let current: TDrive | null = null;
const start = (): TDrive => {
  current = drive({}, {
    document,
    adapters: [cartStorage, prefsStorage, tabStorage],
    listen: listened
  });
  return current;
};
const events = (
  driver: TDrive,
  namespace: string,
  event: string
): unknown[] =>
  driver.received.filter((message) => message.namespace === namespace && message.event === event)
    .map((message) => message.payload);
const get = (
  driver: TDrive,
  namespace: string,
  key: string
): TStorageRead<unknown> =>
  driver.ask(
    namespace,
    "get",
    { key }
  );
const elsewhere = (
  init: { key: string | null; newValue?: string | null; storageArea: Storage }
): void => {
  window.dispatchEvent(new window.StorageEvent("storage", init));
};

describe("Storage adapters (ADR-37)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });
  afterEach(() => {
    current?.application.stop();
    current = null;
  });

  it("reads the entries of its prefix at creation: present, absent or unavailable", () => {
    window.localStorage.setItem("cart:items", JSON.stringify(["socks"]));
    window.localStorage.setItem("cart:coupon", "{not json");
    window.localStorage.setItem("prefs:theme", JSON.stringify("dark"));
    const driver = start();
    expect(get(
      driver,
      "cartStorage",
      "items"
    )).toEqual({ state: "present", value: ["socks"] });
    expect(get(
      driver,
      "cartStorage",
      "coupon"
    )).toEqual({
      state: "unavailable",
      reason: "the stored value is not JSON"
    });
    expect(get(
      driver,
      "cartStorage",
      "missing"
    )).toEqual({ state: "absent" });
    expect(driver.ask(
      "cartStorage",
      "keys",
      null
    )).toEqual(["coupon", "items"]);
    expect(driver.ask(
      "prefsStorage",
      "keys",
      null
    )).toEqual(["theme"]);
  });

  it("writes JSON after validation, then announces the confirmed change", () => {
    const driver = start();
    driver.send(
      "cartStorage",
      "set",
      { key: "items", value: ["socks", "boots"] }
    );
    expect(window.localStorage.getItem("cart:items")).toBe("[\"socks\",\"boots\"]");
    expect(events(
      driver,
      "cartStorage",
      "changed"
    )).toEqual([{
      operation: "set",
      keys: ["items"]
    }]);
    expect(get(
      driver,
      "cartStorage",
      "items"
    )).toEqual({
      state: "present",
      value: ["socks", "boots"]
    });
  });

  it("removes an entry, and clears its own prefix only", () => {
    window.localStorage.setItem("cart:items", "[]");
    window.localStorage.setItem("cart:coupon", "\"WELCOME\"");
    window.localStorage.setItem("prefs:theme", "\"dark\"");
    const driver = start();
    driver.send(
      "cartStorage",
      "remove",
      { key: "coupon" }
    );
    expect(window.localStorage.getItem("cart:coupon")).toBeNull();
    expect(get(
      driver,
      "cartStorage",
      "coupon"
    )).toEqual({ state: "absent" });
    driver.send(
      "cartStorage",
      "clear",
      null
    );
    expect(window.localStorage.getItem("cart:items")).toBeNull();
    expect(window.localStorage.getItem("prefs:theme")).toBe("\"dark\"");
    expect(events(
      driver,
      "cartStorage",
      "changed"
    )).toEqual([
      { operation: "remove", keys: ["coupon"] },
      { operation: "clear", keys: ["items"] }
    ]);
    expect(driver.ask(
      "cartStorage",
      "keys",
      null
    )).toEqual([]);
  });

  it("an entry without a key fails the unit that asks for it (G7)", () => {
    const driver = start();
    driver.send(
      "cartStorage",
      "set",
      { key: "", value: 1 }
    );
    driver.send(
      "cartStorage",
      "remove",
      { key: "" }
    );
    expect(driver.failures().map((failure) => String(failure.error))).toEqual([
      expect.stringMatching(/a storage entry needs a key/),
      expect.stringMatching(/a storage entry needs a key/)
    ]);
  });

  it("a value that is not JSON fails the unit that asks for it, before anything is written (G7)", () => {
    const driver = start();
    driver.send(
      "cartStorage",
      "set",
      { key: "items", value: undefined }
    );
    expect(String(driver.failures()[0]!.error)).toMatch(/the value of "items" is not JSON/);
    expect(window.localStorage.length).toBe(0);
  });

  it("a change made by another document is integrated with an unknown antecedent (C.4)", () => {
    const driver = start();
    elsewhere({ key: "cart:items", newValue: "[\"hat\"]", storageArea: window.localStorage });
    expect(events(
      driver,
      "cartStorage",
      "changedElsewhere"
    )).toEqual([
      { keys: ["items"], classification: "unknown" }
    ]);
    expect(get(
      driver,
      "cartStorage",
      "items"
    )).toEqual({ state: "present", value: ["hat"] });
    // Outside the prefix, or in the session storage: not a fact of this instance.
    elsewhere({ key: "prefs:theme", newValue: "\"light\"", storageArea: window.localStorage });
    elsewhere({ key: "cart:items", newValue: "[]", storageArea: window.sessionStorage });
    expect(events(
      driver,
      "cartStorage",
      "changedElsewhere"
    )).toHaveLength(1);
    expect(events(
      driver,
      "tabStorage",
      "changedElsewhere"
    )).toEqual([
      { keys: ["items"], classification: "unknown" }
    ]);
    // A clear elsewhere removes every known entry.
    elsewhere({ key: null, storageArea: window.localStorage });
    expect(driver.ask(
      "cartStorage",
      "keys",
      null
    )).toEqual([]);
  });

  it("a Query answers the integrated observation; refresh reads the host again (C.5)", () => {
    const driver = start();
    window.localStorage.setItem("cart:items", "[\"scarf\"]"); // not notified in this document
    expect(get(
      driver,
      "cartStorage",
      "items"
    )).toEqual({ state: "absent" });
    driver.send(
      "cartStorage",
      "refresh",
      null
    );
    expect(events(
      driver,
      "cartStorage",
      "refreshed"
    )).toEqual([{ count: 1 }]);
    expect(get(
      driver,
      "cartStorage",
      "items"
    )).toEqual({ state: "present", value: ["scarf"] });
  });

  it("the session storage keeps its own entries under the same prefix", () => {
    const driver = start();
    driver.send(
      "tabStorage",
      "set",
      { key: "step", value: 2 }
    );
    expect(window.sessionStorage.getItem("cart:step")).toBe("2");
    expect(window.localStorage.getItem("cart:step")).toBeNull();
  });

  it("a storage the host refuses to give is unavailable, and the Application still starts", () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, "localStorage")!;
    Object.defineProperty(
      window,
      "localStorage",
      {
        configurable: true,
        get: () => {
          throw new Error("storage disabled");
        }
      }
    );
    try {
      const driver = start();
      expect(get(
        driver,
        "cartStorage",
        "items"
      )).toEqual({
        state: "unavailable",
        reason: "storage disabled"
      });
      // A change seen while the storage cannot be reached is not a fact of this instance.
      elsewhere({ key: "cart:items", newValue: "[]", storageArea: window.sessionStorage });
      expect(events(
        driver,
        "cartStorage",
        "changedElsewhere"
      )).toEqual([]);
    } finally {
      Object.defineProperty(
        window,
        "localStorage",
        descriptor
      );
    }
  });
});
