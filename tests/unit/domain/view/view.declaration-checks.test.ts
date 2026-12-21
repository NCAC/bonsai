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

  it("without a template the part starts empty; a key without namespace fails the unit", () => {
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
