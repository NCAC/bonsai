/**
 * Test — the connectivity and environment adapters (sheets `docs/adaptateurs/connectivite.md`
 * and `docs/adaptateurs/environnement.md`, ADR-38): closed world, independent facts, observation
 * integrated, refresh as the only fresh reading.
 *
 * @jest-environment jsdom
 */

import { ConnectivityAdapter, EnvironmentAdapter } from "@bonsai/host";
import { afterEach, describe, expect, it } from "@jest/globals";
import { drive, type TDrive } from "../../../helpers/drive";
type TDriveType = typeof drive;

const listened = [
  ...["online", "offline", "refreshed", "failed"].map((event) => ({
    namespace: "connectivity",
    event
  })),
  ...["languagesChanged", "refreshed", "failed"].map((event) => ({
    namespace: "environment",
    event
  }))
];

let current: TDrive | null = null;
const start = (adapters: NonNullable<Parameters<TDriveType>[1]>["adapters"]): TDrive => {
  current = drive({}, { document, adapters, listen: listened });
  return current;
};
const received = (driver: TDrive, namespace: string): Array<{ event: string; payload: unknown }> =>
  driver.received.filter((message) => message.namespace === namespace)
    .map(({ event, payload }) => ({ event, payload }));
/** Replaces a property of the navigator for the time of a test. */
const stub = (name: string, value: unknown): () => void => {
  Object.defineProperty(
    window.navigator,
    name,
    { configurable: true, get: () => value }
  );
  return () => {
    delete (window.navigator as unknown as Record<string, unknown>)[name];
  };
};

afterEach(() => {
  current?.application.stop();
  current = null;
});

describe("Connectivity adapter (ADR-38)", () => {
  it("reads the connection at creation, then admits each change as an independent fact (C.4)", () => {
    const driver = start([ConnectivityAdapter]);
    expect(driver.ask(
      "connectivity",
      "online",
      null
    )).toBe(true);
    window.dispatchEvent(new window.Event("offline"));
    expect(driver.ask(
      "connectivity",
      "online",
      null
    )).toBe(false);
    window.dispatchEvent(new window.Event("online"));
    expect(received(driver, "connectivity")).toEqual([
      { event: "offline", payload: { classification: "independent" } },
      { event: "online", payload: { classification: "independent" } }
    ]);
  });

  it("answers the integrated observation; refresh reads the host again (C.5)", () => {
    const driver = start([ConnectivityAdapter]);
    const restore = stub("onLine", false);
    try {
      expect(driver.ask(
        "connectivity",
        "online",
        null
      )).toBe(true);
      driver.send(
        "connectivity",
        "refresh",
        null
      );
      expect(driver.ask(
        "connectivity",
        "online",
        null
      )).toBe(false);
      expect(received(driver, "connectivity")).toEqual([{
        event: "refreshed",
        payload: { online: false }
      }]);
    } finally {
      restore();
    }
  });

  it("a host that does not say is unknown, not online", () => {
    const restore = stub("onLine", undefined);
    try {
      expect(
        start([ConnectivityAdapter]).ask(
          "connectivity",
          "online",
          null
        )
      ).toBeNull();
    } finally {
      restore();
    }
  });
});

describe("Environment adapter (ADR-38)", () => {
  it("normalizes the preferred languages, and drops the invalid and repeated ones", () => {
    const restore = stub("languages", ["en-us", "fr", "not a tag!", "EN-US"]);
    try {
      const driver = start([EnvironmentAdapter]);
      expect(driver.ask(
        "environment",
        "languages",
        null
      )).toEqual(["en-US", "fr"]);
      expect(
        typeof driver.ask(
          "environment",
          "timeZone",
          null
        )
      ).toBe("string");
      expect(
        typeof driver.ask(
          "environment",
          "locale",
          null
        )
      ).toBe("string");
    } finally {
      restore();
    }
  });

  it("falls back on the single language when the host gives no list", () => {
    const restoreList = stub("languages", []);
    const restoreOne = stub("language", "de-de");
    try {
      expect(
        start([EnvironmentAdapter]).ask(
          "environment",
          "languages",
          null
        )
      ).toEqual(["de-DE"]);
    } finally {
      restoreList();
      restoreOne();
    }
  });

  it("a change of languages is an independent fact; refresh reads everything again", () => {
    const driver = start([EnvironmentAdapter]);
    const restore = stub("languages", ["fr-fr"]);
    try {
      window.dispatchEvent(new window.Event("languagechange"));
      expect(driver.ask(
        "environment",
        "languages",
        null
      )).toEqual(["fr-FR"]);
      driver.send(
        "environment",
        "refresh",
        null
      );
      expect(received(driver, "environment").map(({ event }) => event)).toEqual([
        "languagesChanged",
        "refreshed"
      ]);
      expect(received(driver, "environment")[0]!.payload).toEqual({
        languages: ["fr-FR"],
        classification: "independent"
      });
    } finally {
      restore();
    }
  });

  it("a time zone or a regional format the host does not give is unknown", () => {
    const original = Intl.DateTimeFormat;
    Intl.DateTimeFormat =
      (() => ({ resolvedOptions: () => ({}) })) as unknown as typeof Intl.DateTimeFormat;
    try {
      const driver = start([EnvironmentAdapter]);
      expect(driver.ask(
        "environment",
        "timeZone",
        null
      )).toBeNull();
      expect(driver.ask(
        "environment",
        "locale",
        null
      )).toBeNull();
    } finally {
      Intl.DateTimeFormat = original;
    }
  });

  it("the normalization of languages is an extension point", () => {
    class BaseLanguages extends EnvironmentAdapter {
      protected override normalizeLanguage(tag: string): string | null {
        return tag.split("-")[0]!.toLowerCase();
      }
    }
    const restore = stub("languages", ["en-US", "en-GB", "fr-FR"]);
    try {
      expect(
        start([BaseLanguages]).ask(
          "environment",
          "languages",
          null
        )
      ).toEqual(["en", "fr"]);
    } finally {
      restore();
    }
  });
});
