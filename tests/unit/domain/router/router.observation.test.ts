/**
 * Test — navigation and history adapter on the kernel (lot M6.3a)
 *
 * The probe of `drive` plays the user interface: a Command it addresses is a
 * reaction to an independent fact, so it has the right to command (D18).
 *
 * @jest-environment jsdom
 */

import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { until } from "../../../helpers/dom-setup";
import { events, here, route, start } from "./router.fixtures";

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
});
