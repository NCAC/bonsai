/**
 * Test — the lifecycle adapter (sheet `docs/adaptateurs/cycle-de-vie.md`, ADR-37): signals of
 * unknown antecedent, observation integrated, exit guard held on the host.
 *
 * @jest-environment jsdom
 */

import { LifecycleAdapter } from "@bonsai/host";
import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import { drive, type TDrive } from "../../../helpers/drive";

const signals = [
  "hidden",
  "visible",
  "focused",
  "blurred",
  "frozen",
  "resumed",
  "restored",
  "closing"
];
const listened = [...signals, "guardResult", "refreshed", "failed"].map((event) => ({
  namespace: "lifecycle",
  event
}));

let current: TDrive | null = null;
const start = (): TDrive => {
  current = drive({}, { document, adapters: [LifecycleAdapter], listen: listened });
  return current;
};
const received = (driver: TDrive): Array<{ event: string; payload: unknown }> =>
  driver.received.map(({ event, payload }) => ({ event, payload }));
const setVisibility = (state: "visible" | "hidden"): void => {
  Object.defineProperty(
    document,
    "visibilityState",
    { configurable: true, get: () => state }
  );
  document.dispatchEvent(new window.Event("visibilitychange"));
};
const leave = (): boolean =>
  !window.dispatchEvent(new window.Event("beforeunload", { cancelable: true }));
const unknown = { classification: "unknown" };

describe("Lifecycle adapter (ADR-37)", () => {
  beforeEach(() => {
    Object.defineProperty(
      document,
      "visibilityState",
      {
        configurable: true,
        get: () => "visible"
      }
    );
  });
  afterEach(() => {
    current?.application.stop();
    current = null;
  });

  it("integrates the visibility, then announces it with an unknown antecedent (C.4)", () => {
    const driver = start();
    expect(driver.ask(
      "lifecycle",
      "visibility",
      null
    )).toBe("visible");
    setVisibility("hidden");
    expect(driver.ask(
      "lifecycle",
      "visibility",
      null
    )).toBe("hidden");
    setVisibility("visible");
    expect(received(driver)).toEqual([
      { event: "hidden", payload: unknown },
      { event: "visible", payload: unknown }
    ]);
  });

  it("admits the focus of the window, not the focus of an element", () => {
    document.body.innerHTML = `<input id="field" />`;
    const driver = start();
    window.dispatchEvent(new window.FocusEvent("focus"));
    expect(driver.ask(
      "lifecycle",
      "hasFocus",
      null
    )).toBe(true);
    document.querySelector<HTMLInputElement>("#field")!.dispatchEvent(
      new window.FocusEvent("blur")
    );
    expect(driver.ask(
      "lifecycle",
      "hasFocus",
      null
    )).toBe(true);
    window.dispatchEvent(new window.FocusEvent("blur"));
    expect(driver.ask(
      "lifecycle",
      "hasFocus",
      null
    )).toBe(false);
    expect(received(driver).map(({ event }) => event)).toEqual(["focused", "blurred"]);
  });

  it("announces freezing, resuming, restoration from the cache and closing", () => {
    const driver = start();
    document.dispatchEvent(new window.Event("freeze"));
    document.dispatchEvent(new window.Event("resume"));
    window.dispatchEvent(new window.PageTransitionEvent("pageshow", { persisted: false }));
    window.dispatchEvent(new window.PageTransitionEvent("pageshow", { persisted: true }));
    window.dispatchEvent(new window.PageTransitionEvent("pagehide"));
    expect(received(driver).map(({ event }) => event)).toEqual([
      "frozen",
      "resumed",
      "restored",
      "closing"
    ]);
  });

  it("the exit guard is held on the host after validation, and released on demand", () => {
    const driver = start();
    expect(leave()).toBe(false);
    driver.send(
      "lifecycle",
      "guardExit",
      null
    );
    expect(leave()).toBe(true);
    driver.send(
      "lifecycle",
      "releaseExit",
      null
    );
    expect(leave()).toBe(false);
    expect(received(driver)).toEqual([
      { event: "guardResult", payload: { exitGuarded: true } },
      { event: "guardResult", payload: { exitGuarded: false } }
    ]);
  });

  it("the exit guard is released when the Application stops (B.2)", () => {
    const driver = start();
    driver.send(
      "lifecycle",
      "guardExit",
      null
    );
    driver.send(
      "lifecycle",
      "guardExit",
      null
    ); // held once, whatever the number of requests
    driver.application.stop();
    current = null;
    expect(leave()).toBe(false);
  });

  it("refresh reads the host again", () => {
    const driver = start();
    Object.defineProperty(
      document,
      "visibilityState",
      { configurable: true, get: () => "hidden" }
    );
    expect(driver.ask(
      "lifecycle",
      "visibility",
      null
    )).toBe("visible");
    driver.send(
      "lifecycle",
      "refresh",
      null
    );
    expect(driver.ask(
      "lifecycle",
      "visibility",
      null
    )).toBe("hidden");
    expect(received(driver)).toEqual([{
      event: "refreshed",
      payload: { visibility: "hidden", hasFocus: false }
    }]);
  });
});
