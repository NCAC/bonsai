/**
 * Gate of ADR-47 — `onCreated`, the first projection of a View:
 *
 *   - a View created while the domain already has a state shows it at once,
 *     without waiting for an Event;
 *   - the View first, then its Behaviors; `updateLocal` there runs the N1
 *     callbacks of the local state;
 *   - an error fails the unit of the creator, which writes nothing (G7);
 *   - `getUI` writes only what changes: rewriting the HTML of a server does
 *     not modify it (H4).
 *
 * @jest-environment jsdom
 */

import {
  Application,
  Behavior,
  Composer,
  Entity,
  Feature,
  Foundation,
  type TBehaviorContract,
  type TChannelToken,
  type TComposeContext,
  type TComposerContract,
  type TComposition,
  type TCreatedContext,
  type TFact,
  type TFactContext,
  type TFeatureCallbacks,
  type TFeatureContext,
  type TFeatureDependencies,
  type TLocalUpdate,
  type TUIContract,
  type TViewCallbacks,
  type TViewContract,
  ui,
  View
} from "@bonsai/core";
import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import { resetDOM } from "../helpers/dom-setup";

// ─── 1. The domain: a counter ──────────────────────────────────────────────

type TCounterChannel = {
  commands: { add: undefined };
  events: { changed: { count: number } };
  queries: { count: { params: null; result: number } };
};
/** The state: a count. */
class CounterEntity extends Entity<{ count: number }, "counter:add"> {
  protected defineInitialState() {
    return { count: 0 };
  }
}
/** The counter depends on no other Feature. */
const counterDependencies = {} as const satisfies TFeatureDependencies;
type TCounterDependencies = typeof counterDependencies;
/** The counter: `add` increments it and emits the new count. */
class CounterFeature
  extends Feature<CounterEntity, TCounterChannel, "counter", TCounterDependencies>
  implements TFeatureCallbacks<TCounterChannel, CounterEntity, TCounterDependencies>
{
  static readonly channel: TChannelToken<TCounterChannel, "counter"> = {
    namespace: "counter",
    events: ["changed"]
  };
  get dependencies() {
    return counterDependencies;
  }
  protected get Entity() {
    return CounterEntity;
  }
  onAddCommand(
    _payload: undefined,
    context: TFeatureContext<TCounterChannel, CounterEntity, TCounterDependencies>
  ): void {
    context.mutate("counter:add", (draft) => {
      draft.count += 1;
    });
    context.emit("changed", { count: this.entity.state.count });
  }
  onCountQuery(): number {
    return this.entity.state.count;
  }
}

// ─── 2. The interface ──────────────────────────────────────────────────────

const order: string[] = [];

/** The counter: the panel listens to it and queries it. */
const panelFeatures = {
  counter: { feature: CounterFeature, listens: ["changed"], triggers: [], queries: ["count"] }
} as const;
type TPanelFeatures = typeof panelFeatures;
/** The count, and the badge written from the local state. */
const panelUi = {
  count: ui<HTMLElement>()([]),
  badge: ui<HTMLElement>()([])
} satisfies TUIContract;
type TPanelUi = typeof panelUi;
/** The contract, with a local state: the count shown. */
type TPanelContract = TViewContract<TPanelFeatures, TPanelUi, {}, { shown: number }>;

/** Traced: the Behavior writes after the View. */
class Tracing extends Behavior<TBehaviorContract<{}, {}>> {
  get features() {
    return {};
  }
  get uiEvents() {
    return {};
  }
  get uiElements() {
    return {};
  }
  onCreated(): void {
    order.push("behavior");
  }
}

/** The panel: writes the count at creation and on each change. */
class PanelView extends View<TPanelContract> implements TViewCallbacks<TPanelContract> {
  get features() {
    return panelFeatures;
  }
  get uiEvents() {
    return panelUi;
  }
  get uiElements() {
    return { count: ".Panel-count", badge: ".Panel-badge" };
  }
  override get markup() {
    return `<p class="Panel"><strong class="Panel-count">0</strong><em class="Panel-badge"></em></p>`;
  }
  override get localState() {
    return { shown: 0 };
  }
  override get behaviors() {
    return [Tracing];
  }
  onCreated(context: TCreatedContext<TPanelContract>): void {
    order.push("view");
    const count = context.query("counter:count", null);
    this.#show(count);
    context.updateLocal((draft) => {
      draft.shown = count;
    });
  }
  onCounterChangedEvent({ count }: { count: number }): void {
    this.#show(count);
  }
  onLocalShownUpdated({ actual }: TLocalUpdate<number>): void {
    this.getUI("badge").text(`vu ${actual}`);
  }
  #show(count: number): void {
    this.getUI("count").text(String(count));
  }
}

/** Composes the panel from two additions on: it is born with a state already there. */
const composerFeatures = {
  counter: { feature: CounterFeature, listens: ["changed"], queries: ["count"] }
} as const;
type TComposerFeatures = typeof composerFeatures;
/** The only View of the slot. */
const composerViews = { panel: PanelView } as const;
type TComposerViews = typeof composerViews;
/** The contract of the Composer. */
type TShowContract = TComposerContract<TComposerFeatures, TComposerViews>;
/** Composes the panel from two additions on. */
class ShowComposer extends Composer<TShowContract> {
  get features() {
    return composerFeatures;
  }
  get views() {
    return composerViews;
  }
  resolve(context: TComposeContext<TShowContract>): TComposition<TShowContract> {
    return context.query("counter:count", null) >= 2 ? [{ view: "panel", key: "panel" }] : [];
  }
}

/** The button that adds one. */
const addUi = { add: ui<HTMLButtonElement>()(["click"]) } satisfies TUIContract;
type TAddUi = typeof addUi;
/** The counter: the button commands `add`. */
const addFeatures = {
  counter: { feature: CounterFeature, listens: [], triggers: ["add"], queries: [] }
} as const;
type TAddFeatures = typeof addFeatures;
/** The contract of the button. */
type TAddContract = TViewContract<TAddFeatures, TAddUi>;
/** The button. */
class AddView extends View<TAddContract> implements TViewCallbacks<TAddContract> {
  get features() {
    return addFeatures;
  }
  get uiEvents() {
    return addUi;
  }
  get uiElements() {
    return { add: "button" };
  }
  override get markup() {
    return `<button type="button">+1</button>`;
  }
  onAddClick(_fact: TFact, context: TFactContext<TAddContract>): void {
    context.trigger("counter:add", undefined);
  }
}
/** The only View of its slot. */
const addViews = { add: AddView } as const;
type TAddViews = typeof addViews;
/** Always composes the button. */
class AddComposer extends Composer<TComposerContract<{}, TAddViews>> {
  get features() {
    return {};
  }
  get views() {
    return addViews;
  }
  resolve() {
    return [{ view: "add", key: "add" }] as const;
  }
}

/** The page: the button, then the panel. */
class Page extends Foundation {
  get composers() {
    return {
      add: { slot: "#add", composer: AddComposer },
      panel: { slot: "#panel", composer: ShowComposer }
    } as const;
  }
}

// ─── Test harness ───────────────────────────────────────────────────────────
let app: Application | null = null;
const start = (foundation: new () => Foundation = Page): Application => {
  app = new Application({ features: { counter: CounterFeature }, foundation, document });
  app.start();
  return app;
};
const $ = (selector: string): HTMLElement => document.querySelector(selector) as HTMLElement;

beforeEach(() => {
  resetDOM();
  document.body.innerHTML = `<div id="add"></div><div id="panel"></div>`;
  order.length = 0;
});
afterEach(() => {
  app?.stop();
  app = null;
});

describe("Gate ADR-47 — onCreated", () => {
  it("a View created while the domain has a state shows it at once, without waiting for an Event", () => {
    start();
    expect($("#panel").textContent).toBe("");
    $("button").click();
    $("button").click();
    // The panel is born at the second addition: onCreated reads the Query, not the markup.
    expect($(".Panel-count").textContent).toBe("2");
    $("button").click();
    expect($(".Panel-count").textContent).toBe("3");
  });

  it("the View first, then its Behaviors; updateLocal runs the N1 callbacks", () => {
    start();
    $("button").click();
    $("button").click();
    expect(order).toEqual(["view", "behavior"]);
    expect($(".Panel-badge").textContent).toBe("vu 2");
  });

  it("G7 — an error in onCreated fails the unit of the creator, which writes nothing", () => {
    class Failing extends View<TViewContract<{}, {}>> {
      get features() {
        return {};
      }
      get uiEvents() {
        return {};
      }
      get uiElements() {
        return {};
      }
      override get markup() {
        return `<p>jamais écrit</p>`;
      }
      onCreated(): void {
        throw new Error("failure at creation");
      }
    }
    const views = { failing: Failing } as const;
    type TViews = typeof views;
    class FailingComposer extends Composer<TComposerContract<{}, TViews>> {
      get features() {
        return {};
      }
      get views() {
        return views;
      }
      resolve() {
        return [{ view: "failing", key: "failing" }] as const;
      }
    }
    class FailingPage extends Foundation {
      get composers() {
        return { panel: { slot: "#panel", composer: FailingComposer } } as const;
      }
    }
    let cause = "";
    try {
      start(FailingPage);
    } catch (error) {
      cause = String((error as Error).cause);
    }
    expect(cause).toMatch(/failure at creation/);
    expect($("#panel").innerHTML).toBe("");
  });
});

// ─── 3. getUI writes only what changes ─────────────────────────────────────

describe("Gate ADR-47 — getUI writes only what changes", () => {
  const cardUi = { title: ui<HTMLElement>()([]) } satisfies TUIContract;
  type TCardUi = typeof cardUi;
  let value = "Bonsai";
  class CardView extends View<TViewContract<{}, TCardUi>> {
    get features() {
      return {};
    }
    get uiEvents() {
      return cardUi;
    }
    get uiElements() {
      return { root: ".Card", title: ".Card-title" };
    }
    onCreated(): void {
      const title = this.getUI("title");
      title.text(value);
      title.attribute("data-state", "ready");
      title.toggleClass("Card-title--lead", true);
      title.visible(true);
      title.style("color", "red");
    }
  }
  const views = { card: CardView } as const;
  type TViews = typeof views;
  class CardComposer extends Composer<TComposerContract<{}, TViews>> {
    get features() {
      return {};
    }
    get views() {
      return views;
    }
    resolve() {
      return [{ view: "card", key: "card" }] as const;
    }
  }
  class CardPage extends Foundation {
    get composers() {
      return { card: { slot: "#card", composer: CardComposer } } as const;
    }
  }
  /** The HTML of another server, already in the state the View projects. */
  const SERVER = `<div id="card"><article class="Card">` +
    `<h2 class="Card-title Card-title--lead" data-state="ready" style="color: red;">Bonsai</h2>` +
    `</article></div>`;

  const mutationsAtStart = (): MutationRecord[] => {
    const observer = new MutationObserver(() => undefined);
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      characterData: true
    });
    start(CardPage);
    const records = observer.takeRecords();
    observer.disconnect();
    return records;
  };

  it("rewriting the values already in place produces no mutation", () => {
    value = "Bonsai";
    document.body.innerHTML = SERVER;
    expect(mutationsAtStart()).toEqual([]);
  });

  it("a different value is written, and only it", () => {
    value = "Bonsaï 1.0";
    document.body.innerHTML = SERVER.replace(" style=\"color: red;\"", " style=\"display: none;\"");
    const records = mutationsAtStart();
    const title = $(".Card-title");
    expect(title.textContent).toBe("Bonsaï 1.0");
    expect(title.style.display).toBe("");
    expect(title.style.color).toBe("red");
    expect(records.map((record) => record.type).sort()).toEqual([
      "attributes",
      "attributes",
      "childList"
    ]);
  });
});
