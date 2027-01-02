/**
 * Test — the viewport adapter (sheet `docs/adaptateurs/viewport.md`, ADR-38): size coalesced to
 * one Event per frame, breakpoints by minimal width, orientation, preferences
 * and declared media queries, unknown when the host cannot evaluate them.
 *
 * @jest-environment jsdom
 */

import { ViewportAdapter } from "@bonsai/host";
import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import { drive, type TDrive } from "../../../helpers/drive";
type TDriveType = typeof drive;

const events = [
  "resized",
  "breakpointChanged",
  "orientationChanged",
  "preferenceChanged",
  "mediaChanged",
  "refreshed",
  "failed"
];
const listened = events.map((event) => ({ namespace: "viewport", event }));

/** A host evaluating media queries: one list per query, whose state the test changes. */
const lists = new Map<string, EventTarget & { matches: boolean }>();
const setMatches = (query: string, matches: boolean): void => {
  const list = lists.get(query)!;
  list.matches = matches;
  list.dispatchEvent(Object.assign(new window.Event("change"), { matches }));
};
const installMatchMedia = (initial: Record<string, boolean>): void => {
  lists.clear();
  window.matchMedia = ((query: string) => {
    let list = lists.get(query);
    if (list === undefined) {
      list = Object.assign(new window.EventTarget(), { matches: initial[query] ?? false });
      lists.set(query, list);
    }
    return list;
  }) as typeof window.matchMedia;
};
const resizeTo = (width: number, height: number): void => {
  Object.defineProperty(
    window,
    "innerWidth",
    { configurable: true, value: width }
  );
  Object.defineProperty(
    window,
    "innerHeight",
    { configurable: true, value: height }
  );
  window.dispatchEvent(new window.Event("resize"));
};
const nextFrame = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 50));

let current: TDrive | null = null;
const start = (
  adapter: NonNullable<NonNullable<Parameters<TDriveType>[1]>["adapters"]>[number] = ViewportAdapter
): TDrive => {
  current = drive({}, { document, adapters: [adapter], listen: listened });
  return current;
};
const received = (driver: TDrive): Array<{ event: string; payload: unknown }> =>
  driver.received.map(({ event, payload }) => ({ event, payload }));
const refusal = (run: () => unknown): string => {
  try {
    run();
  } catch (error) {
    return String(((error as { cause?: Error }).cause ?? (error as Error)).message);
  }
  return "";
};
const breakpoints = { sm: 0, md: 768, lg: 1200 };

describe("Viewport adapter (ADR-38)", () => {
  beforeEach(() => {
    Object.defineProperty(
      window,
      "innerWidth",
      { configurable: true, value: 1024 }
    );
    Object.defineProperty(
      window,
      "innerHeight",
      { configurable: true, value: 768 }
    );
    delete (window as unknown as Record<string, unknown>)["matchMedia"];
  });
  afterEach(() => {
    current?.application.stop();
    current = null;
  });

  it("reads size, orientation and the breakpoint reached at creation", () => {
    const driver = start(ViewportAdapter.with({ breakpoints }));
    expect(driver.ask(
      "viewport",
      "size",
      null
    )).toEqual({
      width: 1024,
      height: 768,
      devicePixelRatio: 1
    });
    expect(driver.ask(
      "viewport",
      "orientation",
      null
    )).toBe("landscape");
    expect(driver.ask(
      "viewport",
      "breakpoint",
      null
    )).toBe("md");
  });

  it("admits one resize per frame, the others abandoned and counted (D19)", async () => {
    const driver = start(ViewportAdapter.with({ breakpoints }));
    resizeTo(900, 700);
    resizeTo(800, 700);
    resizeTo(700, 900);
    expect(received(driver)).toEqual([]);
    await nextFrame();
    expect(received(driver)).toEqual([
      {
        event: "resized",
        payload: {
          width: 700,
          height: 900,
          devicePixelRatio: 1,
          coalesced: 2,
          classification: "unknown"
        }
      },
      {
        event: "breakpointChanged",
        payload: { breakpoint: "sm", previous: "md", classification: "unknown" }
      },
      {
        event: "orientationChanged",
        payload: { orientation: "portrait", classification: "unknown" }
      }
    ]);
    expect(driver.ask(
      "viewport",
      "breakpoint",
      null
    )).toBe("sm");
  });

  it("without breakpoints, or below the smallest, no breakpoint is reached", () => {
    expect(
      start().ask(
        "viewport",
        "breakpoint",
        null
      )
    ).toBeNull();
    current!.application.stop();
    expect(
      start(ViewportAdapter.with({ breakpoints: { wide: 2000 } })).ask(
        "viewport",
        "breakpoint",
        null
      )
    ).toBeNull();
  });

  it("invalid breakpoints are refused at startup", () => {
    expect(refusal(() => start(ViewportAdapter.with({ breakpoints: { odd: -1 } })))).toMatch(
      /The breakpoint "odd" needs a minimal width of at least 0/
    );
    expect(refusal(() => start(ViewportAdapter.with({ breakpoints: { a: 600, b: 600 } })))).toMatch(
      /The breakpoints "a" and "b" have the same minimal width \(600\)/
    );
  });

  it("without matchMedia, preferences and media queries are unknown, never false", () => {
    const driver = start(ViewportAdapter.with({ media: { print: "print" } }));
    expect(driver.ask(
      "viewport",
      "prefersDark",
      null
    )).toBeNull();
    expect(driver.ask(
      "viewport",
      "prefersReducedMotion",
      null
    )).toBeNull();
    expect(driver.ask(
      "viewport",
      "media",
      { name: "print" }
    )).toBeNull();
    expect(driver.ask(
      "viewport",
      "media",
      { name: "undeclared" }
    )).toBeNull();
  });

  it("observes the preferences and the declared media queries, and their changes", () => {
    installMatchMedia({ "(prefers-color-scheme: dark)": true, print: false });
    const driver = start(ViewportAdapter.with({ media: { print: "print" } }));
    expect(driver.ask(
      "viewport",
      "prefersDark",
      null
    )).toBe(true);
    expect(driver.ask(
      "viewport",
      "prefersReducedMotion",
      null
    )).toBe(false);
    setMatches("(prefers-color-scheme: dark)", false);
    setMatches("(prefers-reduced-motion: reduce)", true);
    setMatches("print", true);
    expect(driver.ask(
      "viewport",
      "prefersDark",
      null
    )).toBe(false);
    expect(driver.ask(
      "viewport",
      "media",
      { name: "print" }
    )).toBe(true);
    expect(received(driver)).toEqual([
      {
        event: "preferenceChanged",
        payload: { preference: "dark", matches: false, classification: "unknown" }
      },
      {
        event: "preferenceChanged",
        payload: { preference: "reducedMotion", matches: true, classification: "unknown" }
      },
      {
        event: "mediaChanged",
        payload: { name: "print", matches: true, classification: "unknown" }
      }
    ]);
  });

  it("a frame still pending when the root stops is abandoned", async () => {
    const driver = start();
    resizeTo(500, 500);
    driver.application.stop();
    current = null;
    await nextFrame();
    expect(received(driver)).toEqual([]);
  });

  it("refresh reads the host again", () => {
    const driver = start(ViewportAdapter.with({ breakpoints }));
    Object.defineProperty(
      window,
      "innerWidth",
      { configurable: true, value: 1300 }
    );
    expect(driver.ask(
      "viewport",
      "breakpoint",
      null
    )).toBe("md");
    driver.send(
      "viewport",
      "refresh",
      null
    );
    expect(driver.ask(
      "viewport",
      "breakpoint",
      null
    )).toBe("lg");
    expect(received(driver).map(({ event }) => event)).toEqual(["refreshed"]);
  });
});
