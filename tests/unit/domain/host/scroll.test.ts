/**
 * Test — the scroll adapter (sheet `docs/adaptateurs/defilement.md`, ADR-38): requests engaged
 * after validation, `scroll` of unknown antecedent coalesced per frame, mode of
 * restoration, projection of the routes.
 *
 * @jest-environment jsdom
 */

import { ScrollAdapter, scrollProjections } from "@bonsai/host";
import { RouterFeature } from "@bonsai/router";
import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import { drive, type TDrive } from "../../../helpers/drive";
type TDriveType = typeof drive;

const listened = ["scrolled", "requestResult", "refreshed", "failed"].map((event) => ({
  namespace: "scroll",
  event
}));

/** The host scrolls at once (jsdom does not scroll): position set, `scroll` notified. */
const requests: Array<{ left?: number; top?: number; behavior?: string }> = [];
const scrollHostTo = (x: number, y: number): void => {
  Object.defineProperty(
    window,
    "scrollX",
    { configurable: true, value: x }
  );
  Object.defineProperty(
    window,
    "scrollY",
    { configurable: true, value: y }
  );
  window.dispatchEvent(new window.Event("scroll"));
};
const nextFrame = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 50));

/** The application's scrolling: back to the top on each change of route (ADR-38). */
class ShopScroll extends ScrollAdapter {
  protected override get projections() {
    return scrollProjections({
      dependencies: { listens: [RouterFeature.channel] },
      // A new page starts at the top; going back keeps the browser's restoration.
      on: { router: { routeChanged: ({ mode }, scroll) => mode === "push" && scroll.toTop() } }
    });
  }
}

let current: TDrive | null = null;
const start = (
  adapter: NonNullable<NonNullable<Parameters<TDriveType>[1]>["adapters"]>[number] = ScrollAdapter,
  router = false
): TDrive => {
  current = drive({}, { document, adapters: [adapter], router, listen: listened });
  return current;
};
const received = (driver: TDrive): Array<{ event: string; payload: unknown }> =>
  driver.received.filter(({ namespace }) => namespace === "scroll").map(({ event, payload }) => ({
    event,
    payload
  }));

describe("Scroll adapter (ADR-38)", () => {
  beforeEach(() => {
    requests.length = 0;
    Object.defineProperty(
      window,
      "scrollX",
      { configurable: true, value: 0 }
    );
    Object.defineProperty(
      window,
      "scrollY",
      { configurable: true, value: 120 }
    );
    window.scrollTo = ((options: ScrollToOptions) => {
      requests.push({ ...options } as never);
      scrollHostTo(options.left ?? window.scrollX, options.top ?? window.scrollY);
    }) as typeof window.scrollTo;
    window.history.scrollRestoration = "auto";
  });
  afterEach(() => {
    current?.application.stop();
    current = null;
  });

  it("reads the position and the mode of restoration at creation", () => {
    const driver = start();
    expect(driver.ask(
      "scroll",
      "position",
      null
    )).toEqual({ x: 0, y: 120 });
    expect(driver.ask(
      "scroll",
      "restoration",
      null
    )).toBe("auto");
  });

  it("scrolls after validation; the result tells what was asked and what is observed", () => {
    const driver = start();
    driver.send(
      "scroll",
      "to",
      { y: 400, behavior: "smooth" }
    );
    expect(requests).toEqual([{ left: 0, top: 400, behavior: "smooth" }]);
    expect(received(driver)).toEqual([
      {
        event: "requestResult",
        payload: { operation: "to", requested: { x: 0, y: 400 }, observed: { x: 0, y: 400 } }
      }
    ]);
    driver.send(
      "scroll",
      "toTop",
      null
    );
    expect(driver.ask(
      "scroll",
      "position",
      null
    )).toEqual({ x: 0, y: 0 });
  });

  it("a position that is not a finite number fails the unit, before any scrolling (G7)", () => {
    const driver = start();
    driver.send(
      "scroll",
      "to",
      { y: Number.NaN }
    );
    expect(String(driver.failures()[0]!.error)).toMatch(
      /the y of a scrolling must be a finite number/
    );
    expect(requests).toEqual([]);
  });

  it("admits one scroll per frame, of unknown antecedent, even after a request (D19, C.4)", async () => {
    const driver = start();
    scrollHostTo(0, 200);
    scrollHostTo(0, 300);
    scrollHostTo(0, 350);
    await nextFrame();
    expect(received(driver)).toEqual([
      { event: "scrolled", payload: { x: 0, y: 350, coalesced: 2, classification: "unknown" } }
    ]);
    expect(driver.ask(
      "scroll",
      "position",
      null
    )).toEqual({ x: 0, y: 350 });
  });

  it("sets the mode of restoration of the browser; refuses any other", () => {
    const driver = start();
    driver.send(
      "scroll",
      "restore",
      { restoration: "manual" }
    );
    expect(window.history.scrollRestoration).toBe("manual");
    expect(driver.ask(
      "scroll",
      "restoration",
      null
    )).toBe("manual");
    driver.send(
      "scroll",
      "restore",
      { restoration: "sometimes" as never }
    );
    expect(String(driver.failures()[0]!.error)).toMatch(/"auto" or "manual"/);
  });

  it("projects each change of route into a return to the top (ADR-38)", () => {
    const driver = start(ShopScroll, true);
    driver.send(
      "router",
      "navigate",
      { location: "/products", mode: "push" }
    );
    expect(requests).toEqual([{ left: 0, top: 0, behavior: "auto" }]);
    expect(driver.ask(
      "scroll",
      "position",
      null
    )).toEqual({ x: 0, y: 0 });
  });

  it("a projection may scroll to a position computed from the observation", () => {
    class Anchored extends ScrollAdapter {
      protected override get projections() {
        return scrollProjections({
          dependencies: { listens: [RouterFeature.channel] },
          on: {
            router: {
              routeChanged: (_route, scroll) =>
                scroll.to({ y: scroll.observation.y + 50 }, "smooth")
            }
          }
        });
      }
    }
    const driver = start(Anchored, true);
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
    expect(requests).toEqual([
      { left: 0, top: 170, behavior: "smooth" },
      { left: 0, top: 220, behavior: "smooth" }
    ]);
  });

  it("a projection at start scrolls with the host's default behavior when none is given", () => {
    class Restored extends ScrollAdapter {
      protected override get projections() {
        return scrollProjections({
          dependencies: { listens: [RouterFeature.channel] },
          on: {},
          started: (scroll) => scroll.to({ y: 40 })
        });
      }
    }
    start(Restored, true);
    expect(requests).toEqual([{ left: 0, top: 40, behavior: "auto" }]);
  });

  it("refresh reads the host again", () => {
    const driver = start();
    Object.defineProperty(
      window,
      "scrollY",
      { configurable: true, value: 999 }
    );
    driver.send(
      "scroll",
      "refresh",
      null
    );
    expect(driver.ask(
      "scroll",
      "position",
      null
    )).toEqual({ x: 0, y: 999 });
  });
});
