/**
 * Test — navigation and history adapter on the kernel (lot M6.3a)
 *
 * The probe of `drive` plays the user interface: a Command it addresses is a
 * reaction to an independent fact, so it has the right to command (D18).
 *
 * @jest-environment jsdom
 */

import { Application } from "@bonsai/application";
import { HistoryAdapter } from "@bonsai/host";
import type { TComponentHandle } from "@bonsai/kernel";
import { RouteEntity, RouterFeature } from "@bonsai/router";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { until } from "../../../helpers/dom-setup";
import { drive } from "../../../helpers/drive";
import { events, here, start, tick } from "./router.fixtures";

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
    const driver = start({ adapters: [Slashless] });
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

  it("the Manifest refuses an adapter without the Feature it depends on, and two adapters of one category", () => {
    // I70: the dependency of the adapter on `router` names an absent Channel.
    expect(() => new Application({ document, adapters: [HistoryAdapter] }).start()).toThrow(
      /Adapter "history" declares unknown channel "router"/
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
    expect(() => app.start()).toThrow(
      /the document has no window: the adapter "history" cannot reach its source/
    );
  });

  it("the router Feature consults no other Feature and starts at the root location (D15)", () => {
    const router = new RouterFeature("router");
    expect(router.dependencies).toEqual({});
    expect(new RouteEntity().initialState).toEqual({ path: "/", query: {}, hash: "" });
  });

  it("`router` stays reserved for application Features", () => {
    const app = new Application({ features: { router: class {} as never } });
    expect(() => app.start()).toThrow(/reserved/);
  });
});
