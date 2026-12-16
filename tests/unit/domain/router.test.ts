/**
 * Test — navigation and history adapter on the kernel (lot M6.3a)
 *
 * The probe of `drive` plays the user interface: a Command it addresses is a
 * reaction to an independent fact, so it has the right to command (D18).
 *
 * @jest-environment jsdom
 */

import { Application } from "@bonsai/application";
import type { TComponentHandle } from "@bonsai/kernel";
import {
  canonicalLocation,
  HistoryAdapter,
  parseLocation,
  RouteEntity,
  RouterFeature,
  serializeRoute,
  type TRoute
} from "@bonsai/router";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { until } from "../../helpers/dom-setup";
import { drive, type TDrive } from "../../helpers/drive";

const tick = (milliseconds = 0): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));
const here = (): string => window.location.pathname + window.location.search + window.location.hash;

let current: TDrive | null = null;
const start = (
  options: { adapters?: (typeof HistoryAdapter)[]; timeout?: number; router?: boolean } = {}
): TDrive => {
  current = drive(
    {},
    {
      document,
      router: options.router ?? true,
      adapters: options.adapters ?? [HistoryAdapter],
      ...(options.timeout === undefined
        ? {}
        : { adapterOptions: { history: { traversalTimeoutMs: options.timeout } } }),
      listen: [
        { namespace: "router", event: "routeChanged" },
        { namespace: "history", event: "navigated" },
        { namespace: "history", event: "requestResult" },
        { namespace: "history", event: "refreshed" },
        { namespace: "history", event: "failed" }
      ]
    }
  );
  return current;
};
const events = (driver: TDrive, event: string) =>
  driver.received.filter((message) => message.event === event).map((message) =>
    message.payload as Record<string, unknown>
  );
const route = (driver: TDrive): TRoute =>
  driver.ask<TRoute>(
    "router",
    "currentRoute",
    null
  );

describe("Locations", () => {
  it("parse and serialize in one canonical form", () => {
    expect(parseLocation("/products/42?tab=2&x=1#top")).toEqual({
      path: "/products/42",
      query: { tab: "2", x: "1" },
      hash: "#top"
    });
    expect(serializeRoute({ path: "/a", query: {}, hash: "" })).toBe("/a");
    expect(canonicalLocation("/a?b=1#")).toBe("/a?b=1");
  });
  it("refuses what is not a location of the application", () => {
    for (const bad of ["products", "//evil.example/x", "https://evil.example/", ""]) {
      expect(() => parseLocation(bad)).toThrow(/not a location/);
    }
  });
});

describe("Navigation on the kernel", () => {
  beforeEach(() => {
    window.history.replaceState(
      null,
      "",
      "/"
    );
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("the address found at startup enters the model as an independent fact", () => {
    window.history.replaceState(
      null,
      "",
      "/products/42?tab=2#top"
    );
    const driver = start();
    expect(route(driver)).toEqual({ path: "/products/42", query: { tab: "2" }, hash: "#top" });
    expect(driver.ask<{ location: string; mode: string }>(
      "history",
      "location",
      null
    )).toMatchObject({ location: "/products/42?tab=2#top" });
    expect(driver.failures()).toEqual([]);
    driver.application.stop();
  });

  it("a push writes a new entry, even at the address that is already shown (B.5)", () => {
    const driver = start();
    const before = window.history.length;
    driver.send(
      "router",
      "navigate",
      { location: "/a", mode: "push" }
    );
    expect(here()).toBe("/a");
    expect(window.history.length).toBe(before + 1);
    driver.send(
      "router",
      "navigate",
      { location: "/a", mode: "push" }
    );
    expect(window.history.length).toBe(before + 2);
    expect(route(driver).path).toBe("/a");
    expect(events(driver, "requestResult").map((event) => event.operation)).toEqual([
      "push",
      "push"
    ]);
    expect(driver.failures()).toEqual([]);
    driver.application.stop();
  });

  it("a replace at the address already shown writes nothing; at another address it replaces the entry", () => {
    const driver = start();
    driver.send(
      "router",
      "navigate",
      { location: "/a", mode: "push" }
    );
    const push = jest.spyOn(window.history, "pushState");
    const replace = jest.spyOn(window.history, "replaceState");
    const length = window.history.length;
    driver.send(
      "router",
      "navigate",
      { location: "/a", mode: "replace" }
    );
    expect(replace).not.toHaveBeenCalled();
    driver.send(
      "router",
      "navigate",
      { location: "/b", mode: "replace" }
    );
    expect(replace).toHaveBeenCalledTimes(1);
    expect(push).not.toHaveBeenCalled();
    expect(window.history.length).toBe(length);
    expect(here()).toBe("/b");
    driver.application.stop();
  });

  it("the domain state follows the observation: query and fragment included", () => {
    const driver = start();
    driver.send(
      "router",
      "navigate",
      { location: "/s?q=bonsai&page=2#r", mode: "push" }
    );
    expect(route(driver)).toEqual({ path: "/s", query: { q: "bonsai", page: "2" }, hash: "#r" });
    expect(here()).toBe("/s?q=bonsai&page=2#r");
    expect(driver.ask<{ location: string; mode: string }>(
      "history",
      "location",
      null
    )).toMatchObject({ location: "/s?q=bonsai&page=2#r", mode: "push" });
    driver.application.stop();
  });

  it("a user going back is an independent fact: relayed as `pop`, and the adapter writes nothing (B.5)", async () => {
    const driver = start();
    driver.send(
      "router",
      "navigate",
      { location: "/a", mode: "push" }
    );
    driver.send(
      "router",
      "navigate",
      { location: "/b", mode: "push" }
    );
    const push = jest.spyOn(window.history, "pushState");
    const replace = jest.spyOn(window.history, "replaceState");
    window.history.back(); // a raw host operation: the user's button, not the model's
    await until(() => route(driver).path === "/a");
    expect(route(driver).path).toBe("/a");
    expect(events(driver, "routeChanged").at(-1)).toMatchObject({
      mode: "pop",
      route: { path: "/a" }
    });
    expect(events(driver, "navigated").at(-1)).toMatchObject({
      location: "/a",
      mode: "pop",
      classification: "independent"
    });
    expect(push).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
    expect(driver.failures()).toEqual([]);
    driver.application.stop();
  });

  it("a redirection after a traversal replaces the entry instead of adding one", async () => {
    const driver = start();
    driver.send(
      "router",
      "navigate",
      { location: "/admin", mode: "push" }
    );
    driver.send(
      "router",
      "navigate",
      { location: "/other", mode: "push" }
    );
    window.history.back();
    await until(() => here() === "/admin");
    const length = window.history.length;
    driver.send(
      "router",
      "navigate",
      { location: "/login", mode: "replace" }
    ); // the domain's answer to a protected address
    expect(here()).toBe("/login");
    expect(window.history.length).toBe(length);
    driver.application.stop();
  });

  it("history:back requested by the interface is a continuation: the result keeps the right of the click", async () => {
    const driver = start();
    driver.send(
      "router",
      "navigate",
      { location: "/a", mode: "push" }
    );
    driver.send(
      "router",
      "navigate",
      { location: "/b", mode: "push" }
    );
    driver.send("history", "back");
    await until(() => route(driver).path === "/a");
    expect(here()).toBe("/a");
    expect(events(driver, "navigated").at(-1)).toMatchObject({ classification: "correlated" });
    expect(route(driver).path).toBe("/a"); // relayed: the requesting reaction was entitled to command
    driver.application.stop();
  });

  it("two traversals engaged at once cannot be told apart: unknown antecedent, nothing relayed (C.4, D18)", async () => {
    const driver = start();
    for (const path of ["/a", "/b", "/c"]) {
      driver.send(
        "router",
        "navigate",
        { location: path, mode: "push" }
      );
    }
    driver.send("history", "back");
    driver.send("history", "back");
    await until(() => events(driver, "navigated").some((event) => event.mode === "pop"));
    await tick(100);
    // How many notifications the host emits for two overlapping requests is the host's business; whatever it emits is unknown.
    const classes = events(driver, "navigated").filter((event) => event.mode === "pop").map((
      event
    ) => event.classification);
    expect(classes.length).toBeGreaterThan(0);
    expect(classes.every((classification) => classification === "unknown")).toBe(true);
    expect(route(driver).path).toBe("/c"); // the domain was told nothing: no Command on an unknown antecedent
    expect(driver.failures()).toEqual([]);
    driver.application.stop();
  });

  it("a traversal that the host never notifies is given up with a `failed` Event", async () => {
    const driver = start({ timeout: 15 });
    jest.spyOn(window.history, "back").mockImplementation(() => undefined); // the host does nothing, as at the first entry
    driver.send("history", "back");
    await tick(60);
    expect(events(driver, "failed")).toEqual([{
      operation: "back",
      reason: "no traversal was notified by the host"
    }]);
    expect(events(driver, "navigated").filter((event) => event.mode === "pop")).toEqual([]);
    driver.application.stop();
  });

  it("a traversal given up no longer taints the independent fact that follows", async () => {
    const driver = start({ timeout: 15 });
    driver.send(
      "router",
      "navigate",
      { location: "/a", mode: "push" }
    );
    const back = jest.spyOn(window.history, "back").mockImplementation(() => undefined);
    driver.send("history", "back");
    await tick(60); // window closed
    back.mockRestore();
    window.history.back(); // the user
    await until(() => events(driver, "navigated").some((event) => event.mode === "pop"));
    expect(events(driver, "navigated").at(-1)).toMatchObject({ classification: "independent" });
    driver.application.stop();
  });

  it("history:forward and history:replace requested by the interface", async () => {
    const driver = start();
    driver.send(
      "router",
      "navigate",
      { location: "/a", mode: "push" }
    );
    driver.send(
      "router",
      "navigate",
      { location: "/b", mode: "push" }
    );
    driver.send("history", "back");
    await until(() => route(driver).path === "/a");
    driver.send("history", "forward");
    await until(() => route(driver).path === "/b");
    expect(events(driver, "navigated").at(-1)).toMatchObject({
      location: "/b",
      mode: "pop",
      classification: "correlated"
    });

    const length = window.history.length;
    driver.send(
      "history",
      "replace",
      { location: "/c" }
    );
    expect(here()).toBe("/c");
    expect(window.history.length).toBe(length);
    expect(driver.ask<{ location: string; mode: string }>(
      "history",
      "location",
      null
    )).toMatchObject({ location: "/c", mode: "replace" });
    expect(events(driver, "requestResult").at(-1)).toEqual({
      operation: "replace",
      location: "/c"
    });
    expect(driver.failures()).toEqual([]);
    driver.application.stop();
  });

  it("a host that refuses to write an entry: a `failed` Event, the observation unchanged", () => {
    const driver = start();
    jest.spyOn(window.history, "pushState").mockImplementation(() => {
      throw new Error("quota exceeded");
    });
    driver.send(
      "history",
      "push",
      { location: "/a" }
    );
    expect(events(driver, "failed")).toEqual([{ operation: "push", reason: "quota exceeded" }]);
    expect(events(driver, "requestResult")).toEqual([]);
    expect(driver.ask<{ location: string; mode: string }>(
      "history",
      "location",
      null
    )).toMatchObject({ location: "/", mode: "initial" });
    expect(driver.failures()).toEqual([]);
    driver.application.stop();
  });

  it("a host that refuses a traversal fails it at once and leaves nothing engaged", async () => {
    const driver = start({ timeout: 15 });
    driver.send(
      "router",
      "navigate",
      { location: "/a", mode: "push" }
    );
    const back = jest.spyOn(window.history, "back").mockImplementation(() => {
      throw new Error("no entry");
    });
    driver.send("history", "back");
    expect(events(driver, "failed")).toEqual([{ operation: "back", reason: "no entry" }]);
    await tick(60); // past the window: nothing was left engaged, no late failure
    expect(events(driver, "failed")).toHaveLength(1);
    back.mockRestore();
    window.history.back(); // the user: not mistaken for the refused traversal
    await until(() => events(driver, "navigated").some((event) => event.mode === "pop"));
    expect(events(driver, "navigated").at(-1)).toMatchObject({
      location: "/",
      classification: "independent"
    });
    driver.application.stop();
  });

  it("a result whose unit fails leaves the observation as it was (G7)", () => {
    // The result of a push requested at depth 1 is admitted at depth 2: announcing it exceeds the bound.
    const driver = drive({}, {
      document,
      router: true,
      causalBound: 2,
      adapters: [HistoryAdapter]
    });
    driver.send(
      "history",
      "push",
      { location: "/a" }
    );
    expect(here()).toBe("/a"); // the host was written: the effect was engaged
    expect(String(driver.failures()[0]!.error)).toMatch(/CAUSAL_BOUND/);
    expect(driver.ask<{ location: string; mode: string; sequence: number }>(
      "history",
      "location",
      null
    )).toEqual({ location: "/", mode: "initial", sequence: 1 });
    driver.application.stop();
  });

  it("refresh integrates the host address and announces it", () => {
    const driver = start();
    window.history.replaceState(
      null,
      "",
      "/moved-by-someone-else"
    ); // not notified by the host
    expect(
      driver.ask<{ location: string }>(
        "history",
        "location",
        null
      ).location
    ).toBe("/"); // the Query never reads the host (C.5)
    driver.send("history", "refresh");
    expect(
      driver.ask<{ location: string }>(
        "history",
        "location",
        null
      ).location
    ).toBe("/moved-by-someone-else");
    expect(events(driver, "refreshed")).toEqual([{ location: "/moved-by-someone-else" }]);
    driver.application.stop();
  });

  it("an invalid location fails the unit and writes nothing", () => {
    const driver = start();
    const before = here();
    driver.send(
      "history",
      "push",
      { location: "//evil.example/x" }
    );
    expect(driver.failures()).toHaveLength(1);
    expect(here()).toBe(before);
    driver.application.stop();
  });

  it("only a component of the user interface may address the adapter (A4.b)", () => {
    const driver = start({ router: true });
    let domain!: TComponentHandle;
    const app = new Application({
      document,
      router: true,
      adapters: [HistoryAdapter],
      onTrace: null,
      components: [
        {
          name: "domainProbe",
          init: (domainProbeContext) => {
            domain = domainProbeContext.self;
          },
          locals: {
            go: (_payload, context) =>
              context.trigger(
                "history",
                "push",
                { location: "/forbidden" }
              )
          }
        }
      ]
    });
    app.start();
    app.root!.admit(domain, { local: "go", payload: null, admission: { kind: "independent" } });
    const failed = app.root!.trace.filter((entry) => entry.type === "unit-failed");
    expect(String((failed[0] as { error: Error }).error.message)).toMatch(/A4\.b/);
    expect(here()).not.toBe("/forbidden");
    app.stop();
    driver.application.stop();
  });

  it("a subclass may normalize detached locations, nothing else (B.4)", () => {
    class Slashless extends HistoryAdapter {
      protected override normalize(location: string): string {
        return location.length > 1 ? location.replace(/\/+$/, "") : location;
      }
    }
    const driver = start({ adapters: [Slashless as typeof HistoryAdapter] });
    driver.send(
      "router",
      "navigate",
      { location: "/a/", mode: "push" }
    );
    expect(here()).toBe("/a");
    driver.application.stop();
  });

  it("stop() removes the host observers: a later traversal is no longer admitted", async () => {
    const driver = start();
    driver.send(
      "router",
      "navigate",
      { location: "/a", mode: "push" }
    );
    driver.send(
      "router",
      "navigate",
      { location: "/b", mode: "push" }
    );
    driver.application.stop();
    window.history.back();
    await until(() => here() === "/a");
    await tick(50);
    expect(events(driver, "navigated").filter((event) => event.mode === "pop")).toEqual([]);
  });

  it("the Manifest refuses an adapter without the Feature it needs, and two adapters of one category", () => {
    expect(() => new Application({ document, adapters: [HistoryAdapter] })).toThrow(
      /needs the Feature "router"/
    );
    expect(() =>
      new Application({ document, router: true, adapters: [HistoryAdapter, HistoryAdapter] })
    ).toThrow(/two adapters of the category "history"/);
    expect(() => new Application({ router: true, adapters: [HistoryAdapter] })).toThrow(
      /need the host `document`/
    );
  });

  it("a document without a window gives no history to adapt: refused when the adapter is described", () => {
    const detached = document.implementation.createHTMLDocument("detached"); // defaultView is null
    const app = new Application({
      document: detached,
      router: true,
      adapters: [HistoryAdapter],
      onTrace: null
    });
    expect(() => app.start()).toThrow(/the document has no window: the history is not reachable/);
  });

  it("the router Feature consults no other Feature and starts at the root location (D15)", () => {
    const router = new RouterFeature("router");
    expect([router.listens, router.queries]).toEqual([[], []]);
    expect(new RouteEntity().initialState).toEqual({ path: "/", query: {}, hash: "" });
  });

  it("`router` stays reserved for application Features", () => {
    const app = new Application({ features: { router: class {} as never } });
    expect(() => app.start()).toThrow(/reserved/);
  });
});
