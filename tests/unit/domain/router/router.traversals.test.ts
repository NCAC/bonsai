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
import { events, here, route, start, tick } from "./router.fixtures";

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

  it("a host that notifies a traversal, then throws a value: the failure keeps it as its reason", async () => {
    const driver = start({ timeout: 15 });
    jest.spyOn(window.history, "back").mockImplementation(() => {
      window.dispatchEvent(new PopStateEvent("popstate")); // qualified before the effect returns
      throw "refused late"; // not an Error: its text is the reason
    });
    driver.send("history", "back");
    expect(events(driver, "failed")).toEqual([{ operation: "back", reason: "refused late" }]);
    await tick(60); // the occurrence closed the operation: no late failure either
    expect(events(driver, "failed")).toHaveLength(1);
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
});
