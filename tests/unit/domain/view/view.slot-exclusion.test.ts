/**
 * Test — the content of a slot is subtracted from the part of the View that
 * holds it (I32, I38, I40, I99, ADR-41): resolution, writes and facts.
 *
 * @jest-environment jsdom
 */

import {
  Composer,
  type TComposeContext,
  type TComposerContract,
  type TComposition
} from "@bonsai/composer";
import type { TFeatureContract } from "@bonsai/feature";
import { Foundation } from "@bonsai/foundation";
import { holdsAttributedContent, ownerPartOf } from "@bonsai/kernel";
import {
  type TEventContext,
  type TFact,
  type TFactContext,
  type TViewCallbacks,
  type TViewContract,
  ui,
  View
} from "@bonsai/view";
import { beforeEach, describe, expect, it } from "@jest/globals";
import { resetDOM } from "../../../helpers/dom-setup";
import { drive, type TDrive } from "../../../helpers/drive";
import { CounterFeature } from "./view.fixtures";

// ─── The inner View: a button and a title of the same class as the outer one ──

const innerFeatures = {
  counter: {
    feature: CounterFeature,
    listens: [] as const,
    triggers: ["increment"] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;
type TInnerFeatures = typeof innerFeatures;
const innerUiEvents = { button: ui<HTMLButtonElement>()(["click"]) };
type TInnerUiEvents = typeof innerUiEvents;
type TInnerContract = TViewContract<TInnerFeatures, TInnerUiEvents>;

class InnerView extends View<TInnerContract> implements TViewCallbacks<TInnerContract> {
  get features() {
    return innerFeatures;
  }
  get uiEvents() {
    return innerUiEvents;
  }
  get uiElements() {
    return { button: "button" };
  }
  get markup() {
    return `<h2 class="title">Inner</h2><i class="inner-only">i</i><button>go</button>`;
  }
  onButtonClick(_fact: TFact, context: TFactContext<TInnerContract>): void {
    context.trigger("counter:increment", null);
  }
}

const innerViews = { inner: InnerView };
type TInnerViews = typeof innerViews;
type TInnerSlotContract = TComposerContract<Record<string, never>, TInnerViews>;
class InnerComposer extends Composer<TInnerSlotContract> {
  get features() {
    return {};
  }
  get views() {
    return innerViews;
  }
  resolve(_context: TComposeContext<TInnerSlotContract>): TComposition<TInnerSlotContract> {
    return [{ view: "inner", key: "inner" }];
  }
}

// ─── The outer View: the slot comes first, so a document-wide lookup would hit the inner title ──

const outerFeatures = {
  counter: {
    feature: CounterFeature,
    listens: ["countChanged"] as const,
    triggers: [] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;
type TOuterFeatures = typeof outerFeatures;
const outerUiEvents = {
  title: ui<HTMLElement>()([]),
  box: ui<HTMLElement>()([]),
  holder: ui<HTMLElement>()(["click"]),
  ghost: ui<HTMLElement>()([])
};
type TOuterUiEvents = typeof outerUiEvents;
type TOuterContract = TViewContract<TOuterFeatures, TOuterUiEvents>;

/** What the outer View does on the next Event, and what it saw. */
const outer: { action: (view: OuterView) => void; clicks: number } = {
  action: () => undefined,
  clicks: 0
};

class OuterView extends View<TOuterContract> implements TViewCallbacks<TOuterContract> {
  get features() {
    return outerFeatures;
  }
  get uiEvents() {
    return outerUiEvents;
  }
  get uiElements() {
    return { title: ".title", box: "section", holder: "#inner-slot", ghost: ".inner-only" };
  }
  get markup() {
    return `<section><div id="inner-slot"></div></section><h2 class="title">Outer</h2>`;
  }
  override get composers() {
    return { inner: { slot: "#inner-slot", composer: InnerComposer } } as const;
  }
  onHolderClick(): void {
    outer.clicks += 1;
  }
  onCounterCountChangedEvent(
    _payload: { count: number },
    _context: TEventContext<TOuterContract>
  ): void {
    outer.action(this);
  }
  /** Gives the tests the handler-only API. */
  ui<TKey extends keyof TOuterContract["ui"] & string>(key: TKey) {
    return this.getUI(key);
  }
}

const outerViews = { outer: OuterView };
type TOuterViews = typeof outerViews;
type TOuterSlotContract = TComposerContract<Record<string, never>, TOuterViews>;
class OuterComposer extends Composer<TOuterSlotContract> {
  get features() {
    return {};
  }
  get views() {
    return outerViews;
  }
  resolve(_context: TComposeContext<TOuterSlotContract>): TComposition<TOuterSlotContract> {
    return [{ view: "outer", key: "outer" }];
  }
}
class Page extends Foundation {
  get composers() {
    return { main: { slot: "#main", composer: OuterComposer } } as const;
  }
}

const element = (selector: string): HTMLElement => document.querySelector(selector) as HTMLElement;
const outerTitle = () => element("[data-bonsai-part='outer'] > h2");
const innerTitle = () => element("[data-bonsai-part='inner'] > h2");

/** Clicks the inner button: the Command, then the Event that runs `outer.action`. */
const run = (action: (view: OuterView) => void): void => {
  outer.action = action;
  element("button").click();
};

/** Effect lines that failed, with their error code. */
const failedEffects = (driven: TDrive): string[] =>
  driven.root.trace.flatMap((entry) =>
    entry.type === "effects"
      ? entry.report.filter((line) => line.outcome === "failed").map((line) =>
        String((line.error as { code?: string }).code)
      )
      : []
  );

describe("Slot content excluded from the part of the View (ADR-41)", () => {
  let driven: TDrive;

  beforeEach(() => {
    resetDOM();
    document.body.innerHTML = `<div id="main"></div>`;
    outer.action = () => undefined;
    outer.clicks = 0;
    driven = drive({ counter: CounterFeature }, { foundation: Page, document });
  });

  it("I40 — getUI designates the View's own element, never the same selector in a slot's content", () => {
    run((view) => view.ui("title").text("Changed"));
    expect(outerTitle().textContent).toBe("Changed");
    expect(innerTitle().textContent).toBe("Inner");
  });

  it("I40 — a selector that matches only in a slot's content is not found, and the error says why", () => {
    run((view) => view.ui("ghost").text("x"));
    expect(failedEffects(driven)).toEqual(["UI_ELEMENT_NOT_FOUND"]);
    const error = driven.root.trace.flatMap((entry) =>
      entry.type === "effects" ? entry.report.map((line) => line.error) : []
    ).find((each) => each !== undefined) as { suggestion: string };
    expect(error.suggestion).toContain("inside the content of a slot");
    expect(element(".inner-only").textContent).toBe("i");
  });

  it("I40 — the slot element itself stays the View's: its attributes, classes and visibility", () => {
    run((view) => {
      view.ui("holder").toggleClass("open", true);
      view.ui("holder").attribute("aria-busy", "false");
      view.ui("box").visible(true);
    });
    expect(element("#inner-slot").className).toBe("open");
    expect(element("#inner-slot").getAttribute("aria-busy")).toBe("false");
    expect(innerTitle().textContent).toBe("Inner");
  });

  it("I32 — text() on an element that holds the slot fails in the handler, and the unit is undone (G7)", () => {
    run((view) => {
      view.ui("title").text("never engaged");
      view.ui("box").text("boom");
    });
    const failure = driven.failures().at(-1)!;
    expect(String(failure.error)).toContain("ATTRIBUTED_CONTENT");
    expect(String(failure.error)).toContain("ui.box.text()");
    expect(outerTitle().textContent).toBe("Outer");
    expect(innerTitle().textContent).toBe("Inner");
  });

  it("I32 — text() on the slot element itself is refused just the same", () => {
    run((view) => view.ui("holder").text("boom"));
    expect(String(driven.failures().at(-1)!.error)).toContain("ATTRIBUTED_CONTENT");
    expect(innerTitle().textContent).toBe("Inner");
  });

  it("I40 — a fact on the slot element itself is admitted by the View that holds it", () => {
    element("#inner-slot").click();
    expect(outer.clicks).toBe(1);
  });

  it("I40 — a fact in the slot's content is the child View's, never the holder's", () => {
    element("button").click();
    expect(outer.clicks).toBe(0);
    expect(driven.ask("counter", "count")).toBe(1);
  });

  it("I99 — ownership read by the kernel: slot to its holder, content to the child, outside to none", () => {
    const slot = element("#inner-slot");
    expect(ownerPartOf(slot)).toBe(element("[data-bonsai-part='outer']"));
    expect(ownerPartOf(element("button"))).toBe(element("#inner-slot > [data-bonsai-part]"));
    // The Foundation's slot: its holder is not a part, so no part owns it.
    expect(ownerPartOf(element("#main"))).toBeNull();
    expect(ownerPartOf(document.body)).toBeNull();
    expect(holdsAttributedContent(slot)).toBe(true);
    expect(holdsAttributedContent(element("section"))).toBe(true);
    expect(holdsAttributedContent(outerTitle())).toBe(false);
  });
});
