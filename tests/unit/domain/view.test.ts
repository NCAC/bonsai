/**
 * Test — View on the kernel (lot M6.2)
 *
 * @jest-environment jsdom
 */

import {
  Composer,
  type TComposeContext,
  type TComposerContract,
  type TComposition
} from "@bonsai/composer";
import { Entity } from "@bonsai/entity";
import {
  Feature,
  type TFeatureCallbacks,
  type TFeatureContext,
  type TFeatureContract
} from "@bonsai/feature";
import { Foundation } from "@bonsai/foundation";
import type { TCausalContext, TChannelToken } from "@bonsai/kernel";
import {
  type TEventContext,
  type TFact,
  type TFactContext,
  type TUIContract,
  type TUIElements,
  type TViewCallbacks,
  type TViewContract,
  ui,
  View
} from "@bonsai/view";
import { beforeEach, describe, expect, it } from "@jest/globals";
import { resetDOM } from "../../helpers/dom-setup";
import { drive } from "../../helpers/drive";

// ─── A small domain: a counter ──────────────────────────────────────────────

class CounterEntity extends Entity<{ count: number }> {
  protected defineInitialState() {
    return { count: 0 };
  }
}
type TCounterChannel = {
  commands: { increment: null };
  events: { countChanged: { count: number } };
  queries: { count: { params: null; result: number } };
};
const counterListens = [] as const;
class CounterFeature extends Feature<CounterEntity, TCounterChannel, "counter">
  implements TFeatureCallbacks<TCounterChannel, typeof counterListens, CounterEntity>
{
  static readonly channel: TChannelToken<TCounterChannel, "counter"> = {
    namespace: "counter",
    events: ["countChanged"]
  };
  get listens() {
    return counterListens;
  }
  get queries() {
    return [] as const;
  }
  protected get Entity() {
    return CounterEntity;
  }
  onIncrementCommand(
    _payload: null,
    context: TFeatureContext<TCounterChannel, CounterEntity>
  ): void {
    context.mutate("counter:incrementCount", (draft) => {
      draft.count += 1;
    });
    context.emit("countChanged", { count: this.entity.state.count });
  }
  onCountQuery(): number {
    return this.entity.state.count;
  }
}

const features = {
  counter: {
    feature: CounterFeature,
    listens: ["countChanged"] as const,
    triggers: ["increment"] as const,
    queries: ["count"] as const
  }
} satisfies TFeatureContract;
const uiEvents = {
  label: ui<HTMLElement>()([]),
  button: ui<HTMLButtonElement>()(["click"])
} satisfies TUIContract;
const uiElements = {
  label: "[data-ui='label']",
  button: "[data-ui='button']"
} satisfies TUIElements<typeof uiEvents>;
type TContract = TViewContract<typeof features, typeof uiEvents>;

/** Observation points of the Views under test, reset per test. */
const seen: {
  fact?: TFact;
  contextKeys?: string[];
  eventContextKeys?: string[];
  factCause?: TCausalContext;
  eventCause?: TCausalContext;
  paramsRead?: unknown;
  outside?: unknown;
} = {};

/** Reads of the declaration getters of CounterView (I81). */
const declarationReads = { features: 0, uiEvents: 0, uiElements: 0 };

class CounterView extends View<TContract> implements TViewCallbacks<TContract> {
  get features() {
    declarationReads.features++;
    return features;
  }
  get uiEvents() {
    declarationReads.uiEvents++;
    return uiEvents;
  }
  get uiElements() {
    declarationReads.uiElements++;
    return uiElements;
  }
  get template() {
    return `<b data-ui="label">0</b><button data-ui="button">+</button>`;
  }

  onButtonClick(fact: TFact, context: TFactContext<TContract>): void {
    seen.fact = fact;
    seen.contextKeys = Object.keys(context).sort();
    seen.factCause = context.cause;
    context.trigger("counter:increment", null);
  }
  onCounterCountChangedEvent(payload: { count: number }, context: TEventContext<TContract>): void {
    seen.eventContextKeys = Object.keys(context).sort();
    seen.eventCause = context.cause;
    const label = this.getUI("label");
    label.text(String(context.query("counter:count", null)));
    label.attribute("title", `count=${payload.count}`);
    label.toggleClass("big", payload.count > 1);
    label.style("color", "red");
    this.getUI("button").visible(payload.count < 3);
  }
}

const composerFeatures = {
  counter: { feature: CounterFeature, listens: [] as const, queries: [] as const }
};
const composerViews = { counter: CounterView };
type TSlotContract = TComposerContract<typeof composerFeatures, typeof composerViews>;
class HostComposer extends Composer<TSlotContract> {
  get features() {
    return composerFeatures;
  }
  get views() {
    return composerViews;
  }
  resolve(_context: TComposeContext<TSlotContract>): TComposition<TSlotContract> {
    return [{ view: "counter", key: "c" }];
  }
}
class Page extends Foundation {
  get composers() {
    return { main: { slot: "#main", composer: HostComposer } } as const;
  }
}

/** Startup wraps the cause of a refused description (§2.5). */
const startupCause = (run: () => unknown): string => {
  try {
    run();
  } catch (error) {
    return String(((error as { cause?: Error }).cause ?? (error as Error)).message);
  }
  return "no error";
};

const page = () => drive({ counter: CounterFeature }, { foundation: Page, document });

describe("View on the kernel", () => {
  beforeEach(() => {
    resetDOM();
    document.body.innerHTML = `<div id="main"></div>`;
    for (const key of Object.keys(seen)) delete (seen as Record<string, unknown>)[key];
  });

  it("I81 — reads features, uiEvents and uiElements once, when the View is described to the kernel", () => {
    for (const key of Object.keys(declarationReads)) {
      declarationReads[key as keyof typeof declarationReads] = 0;
    }
    page();
    expect(declarationReads).toEqual({ features: 1, uiEvents: 1, uiElements: 1 });
    const button = document.querySelector("[data-ui='button']") as HTMLElement;
    button.click();
    button.click();
    expect(document.querySelector("[data-ui='label']")!.textContent).toBe("2");
    expect(declarationReads).toEqual({ features: 1, uiEvents: 1, uiElements: 1 });
  });

  it("I34 — projects its template into the part attributed by the Composer", () => {
    const driver = page();
    const main = document.getElementById("main")!;
    expect(main.children).toHaveLength(1);
    expect(main.querySelector("[data-ui='label']")!.textContent).toBe("0");
    expect(driver.failures()).toEqual([]);
  });

  it("a click is admitted as a fact { type, ui, data }, and the handler may trigger and query", () => {
    const driver = page();
    (document.querySelector("[data-ui='button']") as HTMLElement).click();
    expect(seen.fact).toEqual({ type: "click", ui: "button", data: {} });
    expect(seen.contextKeys).toEqual(["cause", "query", "trigger"]);
    expect(driver.ask<number>(
      "counter",
      "count",
      null
    )).toBe(1);
    expect(document.querySelector("[data-ui='label']")!.textContent).toBe("1");
    expect(driver.failures()).toEqual([]);
  });

  it("an Event handler can query but has no `trigger` (D18)", () => {
    page();
    (document.querySelector("[data-ui='button']") as HTMLElement).click();
    expect(seen.eventContextKeys).toEqual(["cause", "query"]);
  });

  it("I54 / ADR-04 — context.cause: a click is a spontaneous origin, the Event continues its chain", () => {
    page();
    (document.querySelector("[data-ui='button']") as HTMLElement).click();
    expect([seen.factCause!.originKind, seen.factCause!.parentId, seen.factCause!.depth]).toEqual([
      "spontaneous",
      null,
      0
    ]);
    // click → Command increment (depth 1) → Event countChanged (depth 2)
    expect(seen.eventCause!.originId).toBe(seen.factCause!.id);
    expect(seen.eventCause!.depth).toBe(2);
  });

  it("projections: text, attr, toggleClass, style and visible reach the document after the unit", () => {
    page();
    const button = document.querySelector("[data-ui='button']") as HTMLElement;
    button.click();
    button.click();
    const label = document.querySelector("[data-ui='label']") as HTMLElement;
    expect(label.textContent).toBe("2");
    expect(label.getAttribute("title")).toBe("count=2");
    expect(label.classList.contains("big")).toBe(true);
    expect(label.style.color).toBe("red");
    button.click();
    expect(button.style.display).toBe("none");
  });

  it("a fact on an element that declares no such event, or no UI key, is ignored without failure", () => {
    const driver = page();
    (document.querySelector("[data-ui='label']") as HTMLElement).click(); // key without events
    (document.querySelector("#main > [data-bonsai-part]") as HTMLElement).click(); // part itself: no key
    expect(seen.fact).toBeUndefined();
    expect(driver.failures()).toEqual([]);
  });

  it("a fact outside the View's own part is not admitted to it", () => {
    const driver = page();
    document.body.insertAdjacentHTML("beforeend", `<button data-ui="button" id="stray">x</button>`);
    document.getElementById("stray")!.click();
    expect(driver.ask<number>(
      "counter",
      "count",
      null
    )).toBe(0);
  });

  it("a projection prepared in a unit that fails is never engaged (C.3, G7)", () => {
    class Failing extends CounterView {
      override onCounterCountChangedEvent(
        payload: { count: number },
        context: TEventContext<TContract>
      ): void {
        super.onCounterCountChangedEvent(payload, context);
        throw new Error("boom");
      }
    }
    class FailComposer extends HostComposer {
      override get views() {
        return { counter: Failing };
      }
    }
    class FailPage extends Foundation {
      get composers() {
        return { main: { slot: "#main", composer: FailComposer } } as const;
      }
    }
    const driver = drive({ counter: CounterFeature }, { foundation: FailPage, document });
    (document.querySelector("[data-ui='button']") as HTMLElement).click();
    expect(driver.failures().length).toBeGreaterThan(0);
    expect(document.querySelector("[data-ui='label']")!.textContent).toBe("0");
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

  describe("D20 — the default action of a fact is cancelled by declaration", () => {
    const clickButton = (): boolean =>
      !document.querySelector("[data-ui='button']")!.dispatchEvent(
        new window.MouseEvent("click", { bubbles: true, cancelable: true })
      );

    it("a key declaring cancelDefault has the default action of its event cancelled; the handler still receives the fact", () => {
      class Cancelling extends CounterView {
        override get uiEvents() {
          return {
            label: uiEvents.label,
            button: ui<HTMLButtonElement>()(["click"], { cancelDefault: ["click"] })
          } as never;
        }
      }
      class TestComposer extends HostComposer {
        override get views() {
          return { counter: Cancelling as never };
        }
      }
      class TestFoundation extends Foundation {
        get composers() {
          return { main: { slot: "#main", composer: TestComposer } } as const;
        }
      }
      const driver = drive({ counter: CounterFeature }, { foundation: TestFoundation, document });
      expect(clickButton()).toBe(true);
      expect(seen.fact).toEqual({ type: "click", ui: "button", data: {} });
      expect(driver.ask<number>(
        "counter",
        "count",
        null
      )).toBe(1);
    });

    it("without the declaration, the default action is left to the host", () => {
      page();
      expect(clickButton()).toBe(false);
      expect(seen.fact).toEqual({ type: "click", ui: "button", data: {} });
    });

    it("cancelling the default action of an undeclared event is refused when the View is described (O2)", () => {
      class Undeclared extends CounterView {
        override get uiEvents() {
          return {
            label: uiEvents.label,
            button: { events: ["click"], cancelDefault: ["keydown"] }
          } as never;
        }
      }
      class TestComposer extends HostComposer {
        override get views() {
          return { counter: Undeclared as never };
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
      ).toMatch(
        /ui\.button cancels the default action of "keydown", which it does not declare in events \(D20\)/
      );
    });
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

  it("D13 — a slot key that is also a UI key is refused when the View is created", () => {
    class Empty extends Composer<TComposerContract<Record<string, never>, Record<string, never>>> {
      get features() {
        return {};
      }
      get views() {
        return {};
      }
      resolve() {
        return [];
      }
    }
    class Colliding extends CounterView {
      override get composers() {
        return { label: { slot: "[data-ui='label']", composer: Empty } } as const;
      }
    }
    class TestComposer extends HostComposer {
      override get views() {
        return { counter: Colliding };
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
    ).toMatch(
      /slot key "label" collides with a UI key \(D13\)/
    );
  });

  it("creation params are readable in handlers", () => {
    const got: unknown[] = [];
    class WithParams extends CounterView {
      override onCounterCountChangedEvent(): void {
        got.push(this.params);
      }
    }
    class TestComposer extends Composer<TSlotContract> {
      get features() {
        return composerFeatures;
      }
      get views() {
        return { counter: WithParams };
      }
      resolve(): TComposition<TSlotContract> {
        return [{ view: "counter", key: "c", params: { label: "A" } } as never];
      }
    }
    class TestFoundation extends Foundation {
      get composers() {
        return { main: { slot: "#main", composer: TestComposer } } as const;
      }
    }
    // the Composer listens to nothing: the View still receives counter Events
    drive({ counter: CounterFeature }, { foundation: TestFoundation, document });
    (document.querySelector("[data-ui='button']") as HTMLElement).click();
    expect(got).toEqual([{ label: "A" }]);
  });

  it("creation params are an empty object when the Composer gives none", () => {
    const got: unknown[] = [];
    class WithoutParams extends CounterView {
      override onCounterCountChangedEvent(): void {
        got.push(this.params);
      }
    }
    class TestComposer extends Composer<TSlotContract> {
      get features() {
        return composerFeatures;
      }
      get views() {
        return { counter: WithoutParams };
      }
      resolve(): TComposition<TSlotContract> {
        return [{ view: "counter", key: "c" } as never];
      }
    }
    class TestFoundation extends Foundation {
      get composers() {
        return { main: { slot: "#main", composer: TestComposer } } as const;
      }
    }
    drive({ counter: CounterFeature }, { foundation: TestFoundation, document });
    (document.querySelector("[data-ui='button']") as HTMLElement).click();
    expect(got).toEqual([{}]);
  });

  it("I36 — a View may declare slots filled by nested Composers", () => {
    class InnerView extends View<TViewContract<Record<string, never>, Record<string, never>>> {
      get features() {
        return {};
      }
      get uiEvents() {
        return {};
      }
      get uiElements() {
        return {};
      }
      get template() {
        return "inner";
      }
    }
    class InnerComposer
      extends Composer<TComposerContract<Record<string, never>, { inner: typeof InnerView }>>
    {
      get features() {
        return {};
      }
      get views() {
        return { inner: InnerView };
      }
      resolve() {
        return [{ view: "inner" as const, key: "i" }];
      }
    }
    class Outer extends View<TViewContract<Record<string, never>, Record<string, never>>> {
      get features() {
        return {};
      }
      get uiEvents() {
        return {};
      }
      get uiElements() {
        return {};
      }
      get template() {
        return `<section class="slot"></section>`;
      }
      override get composers() {
        return { body: { slot: ".slot", composer: InnerComposer } } as const;
      }
    }
    class OuterComposer
      extends Composer<TComposerContract<Record<string, never>, { outer: typeof Outer }>>
    {
      get features() {
        return {};
      }
      get views() {
        return { outer: Outer };
      }
      resolve() {
        return [{ view: "outer" as const, key: "o" }];
      }
    }
    class TestFoundation extends Foundation {
      get composers() {
        return { main: { slot: "#main", composer: OuterComposer } } as const;
      }
    }
    const driver = drive({}, { foundation: TestFoundation, document });
    expect(document.querySelector("#main .slot")!.textContent).toBe("inner");
    expect(driver.failures()).toEqual([]);
  });

  describe("a View whose element cannot be created is destroyed by its Composer (D12, C.3)", () => {
    class Probing extends CounterView {
      static reactions = 0;
      onCounterCountChangedEvent(
        payload: { count: number },
        context: TEventContext<TContract>
      ): void {
        Probing.reactions++;
        super.onCounterCountChangedEvent(payload, context);
      }
    }
    const probingViews = { counter: Probing };
    type TProbing = TComposerContract<typeof composerFeatures, typeof probingViews>;
    class ProbingComposer extends Composer<TProbing> {
      get features() {
        return composerFeatures;
      }
      get views() {
        return probingViews;
      }
      resolve(_context: TComposeContext<TProbing>): TComposition<TProbing> {
        return [{ view: "counter", key: "c" }];
      }
    }
    class TwoSlots extends Foundation {
      get composers() {
        return {
          lost: { slot: "#nowhere", composer: ProbingComposer },
          main: { slot: "#main", composer: ProbingComposer }
        } as const;
      }
    }
    const failedMessages = (driver: ReturnType<typeof drive>): string[] =>
      driver.root.trace.flatMap((entry) =>
        entry.type === "effects"
          ? entry.report.filter((line) => line.outcome === "failed").map((line) =>
            String((line.error as Error).message)
          )
          : []
      );

    it("the Composer destroys it on its engagement report; no unit fails", () => {
      Probing.reactions = 0;
      const driver = drive({ counter: CounterFeature }, { foundation: TwoSlots, document });
      expect(failedMessages(driver).join()).toMatch(/matches 0 elements/); // the slot was never found
      const lines = driver.root.trace.flatMap((
        entry
      ) => (entry.type === "effects" ? entry.report : []));
      expect(lines.find((line) => line.label === "materialize body/lost/c")).toMatchObject({
        outcome: "not-attempted",
        admitted: true
      });
      driver.send("counter", "increment");
      expect(Probing.reactions).toBe(1); // only the View of #main is alive
      driver.send("counter", "increment");
      expect(Probing.reactions).toBe(2); // recomposed, created again, destroyed again: never reacts
      expect(driver.failures()).toEqual([]); // effects failed, no unit did
    });

    class MainFirst extends Foundation {
      get composers() {
        return {
          main: { slot: "#main", composer: ProbingComposer },
          lost: { slot: "#nowhere", composer: ProbingComposer }
        } as const;
      }
    }

    it("C.3 — a failing slot does not deprive its sibling, whatever the declaration order", () => {
      for (const foundation of [TwoSlots, MainFirst]) {
        resetDOM();
        document.body.innerHTML = `<div id="main"></div>`;
        const driver = drive({ counter: CounterFeature }, { foundation, document });
        const outcomes = driver.root.trace.flatMap((
          entry
        ) => (entry.type === "effects"
          ? entry.report.map((line) => `${line.label}:${line.outcome}`)
          : [])
        );
        expect(outcomes).toEqual(expect.arrayContaining([
          "materialize body/lost:failed",
          "materialize body/lost/c:not-attempted", // the View of the failing slot lies below it
          "materialize body/main:engaged",
          "materialize body/main/c:engaged"
        ]));
        expect(document.querySelector("#main [data-ui='label']")!.textContent).toBe("0");
        driver.send("counter", "increment");
        expect(document.querySelector("#main [data-ui='label']")!.textContent).toBe("1");
        expect(driver.failures()).toEqual([]);
      }
    });
  });
});
