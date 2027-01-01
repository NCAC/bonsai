/**
 * Test — View on the kernel (lot M6.2)
 *
 * @jest-environment jsdom
 */

import { Foundation } from "@bonsai/foundation";
import { type TFact, type TFactContext, type TViewCallbacks, ui, View } from "@bonsai/view";
import { beforeEach, describe, expect, it } from "@jest/globals";
import { resetDOM } from "../../../helpers/dom-setup";
import { drive } from "../../../helpers/drive";
import {
  CounterFeature,
  CounterView,
  features,
  HostComposer,
  page,
  seen,
  startupCause,
  TContract,
  uiElements,
  uiEvents
} from "./view.fixtures";

describe("View on the kernel", () => {
  beforeEach(() => {
    resetDOM();
    document.body.innerHTML = `<div id="main"></div>`;
    for (const key of Object.keys(seen)) delete (seen as Record<string, unknown>)[key];
  });

  it("without markup the part starts empty; a key without namespace fails the unit", () => {
    class BareView extends View<TContract> implements TViewCallbacks<TContract> {
      get features() {
        return features;
      }
      get uiEvents() {
        return uiEvents;
      }
      get uiElements() {
        return uiElements;
      }
      onButtonClick(_fact: TFact, context: TFactContext<TContract>): void {
        (context.trigger as (key: string, payload: unknown) => void)("increment", null);
      }
      onCounterCountChangedEvent(): void {}
    }
    class BareComposer extends HostComposer {
      override get views() {
        return { counter: BareView };
      }
    }
    class BarePage extends Foundation {
      get composers() {
        return { main: { slot: "#main", composer: BareComposer } } as const;
      }
    }
    const driver = drive({ counter: CounterFeature }, { foundation: BarePage, document });
    const part = document.querySelector("#main > [data-bonsai-part]") as HTMLElement;
    expect(part.innerHTML).toBe("");
    part.insertAdjacentHTML("beforeend", `<button data-ui="button">+</button>`);
    (part.querySelector("[data-ui='button']") as HTMLElement).click();
    expect(String(driver.failures()[0]!.error)).toMatch(/Malformed namespaced key "increment"/);
    expect(driver.ask<number>(
      "counter",
      "count",
      null
    )).toBe(0);
  });

  it("getUI and params are usable only inside a handler", () => {
    class Probe extends CounterView {
      read() {
        return this.getUI("label");
      }
      readParams() {
        return this.params;
      }
    }
    const view = new Probe();
    expect(() => view.read()).toThrow(/only inside a handler/);
    expect(() => view.readParams()).toThrow(/only inside a handler/);
  });

  it("has no emit, no trigger, no request, no element() (I4, I39)", () => {
    const view = new CounterView() as unknown as Record<string, unknown>;
    for (const name of ["emit", "trigger", "request", "mount", "onAttach"]) {
      expect(view[name]).toBeUndefined();
    }
  });

  it("I84 — a declared host event without handler is refused when the View is described", () => {
    class NoHandler extends View<TContract> {
      get features() {
        return features;
      }
      get uiEvents() {
        return uiEvents;
      }
      get uiElements() {
        return uiElements;
      }
    }
    class TestComposer extends HostComposer {
      override get views() {
        return { counter: NoHandler as never };
      }
    }
    class TestFoundation extends Foundation {
      get composers() {
        return { main: { slot: "#main", composer: TestComposer } } as const;
      }
    }
    expect(
      startupCause(() =>
        drive({ counter: CounterFeature }, { foundation: TestFoundation, document })
      )
    ).toMatch(/Missing handler "onButtonClick"/);
  });

  it("I82 — a listened Event without handler is refused when the View is described", () => {
    class NoEvent extends View<TContract> {
      get features() {
        return features;
      }
      get uiEvents() {
        return { label: uiEvents.label, button: ui<HTMLButtonElement>()([]) } as never;
      }
      get uiElements() {
        return uiElements;
      }
    }
    class TestComposer extends HostComposer {
      override get views() {
        return { counter: NoEvent as never };
      }
    }
    class TestFoundation extends Foundation {
      get composers() {
        return { main: { slot: "#main", composer: TestComposer } } as const;
      }
    }
    expect(
      startupCause(() =>
        drive({ counter: CounterFeature }, { foundation: TestFoundation, document })
      )
    ).toMatch(/Missing handler "onCounterCountChangedEvent"/);
  });

  describe("I30, I42 — a View keeps no field of its own", () => {
    /** Starts a page whose View is the given subclass of CounterView. */
    const startWithView = (ViewClass: typeof CounterView) => {
      class TestComposer extends HostComposer {
        override get views() {
          return { counter: ViewClass as never };
        }
      }
      class TestFoundation extends Foundation {
        get composers() {
          return { main: { slot: "#main", composer: TestComposer } } as const;
        }
      }
      return () => drive({ counter: CounterFeature }, { foundation: TestFoundation, document });
    };

    it("a declared field is refused when the View is described, and named", () => {
      class Counting extends CounterView {
        clicks = 0;
        label = "";
      }
      const cause = startupCause(startWithView(Counting));
      expect(cause).toMatch(/AD_HOC_FIELD/);
      expect(cause).toMatch(/declares the fields "clicks", "label"/);
    });

    it("ADR-45 — a View that still declares `template` is refused, with the new name", () => {
      class Former extends CounterView {
        get template() {
          return `<button data-ui="button"></button>`;
        }
      }
      const cause = startupCause(startWithView(Former));
      expect(cause).toMatch(/RENAMED_DECLARATION/);
      expect(cause).toMatch(/declares `template`, renamed `markup` in 1\.0\.0-rc\.2/);
    });

    it("a field added in a handler fails its unit: nothing it prepared is engaged (G7)", () => {
      class Remembering extends CounterView {
        override onButtonClick(fact: TFact, context: TFactContext<TContract>): void {
          (this as unknown as { last: unknown }).last = fact;
          super.onButtonClick(fact, context);
        }
      }
      const driven = startWithView(Remembering)();
      document.querySelector("button")!.click();
      expect(String(driven.failures().at(-1)!.error)).toMatch(/not extensible/);
      expect(driven.ask("counter", "count")).toBe(0);
    });

    it("a #private field is out of reach: the View still starts", () => {
      class Hidden extends CounterView {
        #seen = 0;
        get seenCount(): number {
          return this.#seen;
        }
      }
      expect(() => startWithView(Hidden)()).not.toThrow();
    });
  });

  describe("I87 — each entry of the contract is keyed by its Channel, and listens to its Events", () => {
    /** Starts a page whose CounterView declares the given `features`. */
    const startWith = (declared: object): string =>
      startupCause(() => {
        class Declared extends CounterView {
          override get features() {
            return declared as never;
          }
        }
        class TestComposer extends HostComposer {
          override get views() {
            return { counter: Declared as never };
          }
        }
        class TestFoundation extends Foundation {
          get composers() {
            return { main: { slot: "#main", composer: TestComposer } } as const;
          }
        }
        drive({ counter: CounterFeature }, { foundation: TestFoundation, document });
      });

    it("a key that is not the namespace of the referenced Feature is refused, with the right name", () => {
      const cause = startWith({ tally: features.counter });
      expect(cause).toMatch(/CONTRACT_KEY_MISMATCH/);
      expect(cause).toMatch(/Rename the key "tally" to "counter"/);
    });

    it("a listened Event the Feature does not emit is refused, with the Events it does", () => {
      const cause = startWith({ counter: { ...features.counter, listens: ["countChange"] } });
      expect(cause).toMatch(/UNDECLARED_MESSAGE/);
      expect(cause).toMatch(/Listen to one of the Events of "counter": countChanged/);
    });
  });

  it("a UI key declared with events but absent from uiElements is refused", () => {
    class NoSelector extends CounterView {
      override get uiElements() {
        return { label: uiElements.label } as never;
      }
    }
    class TestComposer extends HostComposer {
      override get views() {
        return { counter: NoSelector as never };
      }
    }
    class TestFoundation extends Foundation {
      get composers() {
        return { main: { slot: "#main", composer: TestComposer } } as const;
      }
    }
    expect(
      startupCause(() =>
        drive({ counter: CounterFeature }, { foundation: TestFoundation, document })
      )
    ).toMatch(/missing in uiElements/);
  });

  it("an unknown UI key in getUI is an error", () => {
    class Bad extends CounterView {
      override onCounterCountChangedEvent(): void {
        (this as unknown as { getUI(key: string): unknown }).getUI("nope");
      }
    }
    class TestComposer extends HostComposer {
      override get views() {
        return { counter: Bad };
      }
    }
    class TestFoundation extends Foundation {
      get composers() {
        return { main: { slot: "#main", composer: TestComposer } } as const;
      }
    }
    const driver = drive({ counter: CounterFeature }, { foundation: TestFoundation, document });
    (document.querySelector("[data-ui='button']") as HTMLElement).click();
    expect(
      driver.failures().some((context) =>
        /Unknown UI key "nope"/.test(String((context.error as Error).message))
      )
    ).toBe(true);
  });

  it("a UI element missing from the part fails its projection, not the unit (TestComposer.3)", () => {
    const driver = page();
    document.querySelector("[data-ui='label']")!.remove();
    (document.querySelector("[data-ui='button']") as HTMLElement).click();
    expect(driver.failures()).toEqual([]);
    expect(driver.ask<number>(
      "counter",
      "count",
      null
    )).toBe(1); // the validated state stays (TestComposer.3)
    const lines = driver.root.trace.flatMap((
      entry
    ) => (entry.type === "effects" ? entry.report : []));
    const failed = lines.find((line) => line.outcome === "failed")!;
    expect(failed.label).toBe("label.text");
    expect(String(failed.error)).toMatch(
      /UI element "label" not found with selector "\[data-ui='label'\]" in the part/
    );
  });
});
