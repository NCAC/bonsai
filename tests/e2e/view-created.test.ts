/**
 * Gate de l'ADR-47 — `onCreated`, la première projection d'une View :
 *
 *   - une View créée alors que le domaine a déjà un état l'affiche aussitôt,
 *     sans attendre un Event ;
 *   - la View d'abord, puis ses Behaviors ; `updateLocal` y relance les
 *     callbacks N1 de l'état local ;
 *   - une erreur fait échouer l'unité du créateur, qui n'écrit rien (G7) ;
 *   - `getUI` n'écrit que ce qui change : réécrire le HTML d'un serveur ne le
 *     modifie pas (H4).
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

// ─── Domaine : un compteur ──────────────────────────────────────────────────

type TCounterChannel = {
  commands: { add: undefined };
  events: { changed: { count: number } };
  queries: { count: { params: null; result: number } };
};
class CounterEntity extends Entity<{ count: number }, "counter:add"> {
  protected defineInitialState() {
    return { count: 0 };
  }
}
const counterDependencies = {} as const satisfies TFeatureDependencies;
class CounterFeature
  extends Feature<CounterEntity, TCounterChannel, "counter", typeof counterDependencies>
  implements TFeatureCallbacks<TCounterChannel, CounterEntity, typeof counterDependencies>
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
    context: TFeatureContext<TCounterChannel, CounterEntity, typeof counterDependencies>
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

// ─── Interface ─────────────────────────────────────────────────────────────

const order: string[] = [];

const panelFeatures = {
  counter: { feature: CounterFeature, listens: ["changed"], triggers: [], queries: ["count"] }
} as const;
const panelUi = {
  count: ui<HTMLElement>()([]),
  badge: ui<HTMLElement>()([])
} satisfies TUIContract;
type TPanelContract = TViewContract<typeof panelFeatures, typeof panelUi, {}, { shown: number }>;

/** Tracé : la Behavior écrit après la View. */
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

/** Compose le panneau à partir de deux ajouts : il naît avec un état déjà là. */
const composerFeatures = {
  counter: { feature: CounterFeature, listens: ["changed"], queries: ["count"] }
} as const;
const composerViews = { panel: PanelView } as const;
type TShowContract = TComposerContract<typeof composerFeatures, typeof composerViews>;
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

const addUi = { add: ui<HTMLButtonElement>()(["click"]) } satisfies TUIContract;
const addFeatures = {
  counter: { feature: CounterFeature, listens: [], triggers: ["add"], queries: [] }
} as const;
type TAddContract = TViewContract<typeof addFeatures, typeof addUi>;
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
const addViews = { add: AddView } as const;
class AddComposer extends Composer<TComposerContract<{}, typeof addViews>> {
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

class Page extends Foundation {
  get composers() {
    return {
      add: { slot: "#add", composer: AddComposer },
      panel: { slot: "#panel", composer: ShowComposer }
    } as const;
  }
}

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
  it("une View créée alors que le domaine a un état l'affiche aussitôt, sans attendre un Event", () => {
    start();
    expect($("#panel").textContent).toBe("");
    $("button").click();
    $("button").click();
    // Le panneau naît au second ajout : onCreated lit la Query, pas le markup.
    expect($(".Panel-count").textContent).toBe("2");
    $("button").click();
    expect($(".Panel-count").textContent).toBe("3");
  });

  it("la View d'abord, puis ses Behaviors ; updateLocal relance les callbacks N1", () => {
    start();
    $("button").click();
    $("button").click();
    expect(order).toEqual(["view", "behavior"]);
    expect($(".Panel-badge").textContent).toBe("vu 2");
  });

  it("G7 — une erreur dans onCreated fait échouer l'unité du créateur, qui n'écrit rien", () => {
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
        throw new Error("échec à la création");
      }
    }
    const views = { failing: Failing } as const;
    class FailingComposer extends Composer<TComposerContract<{}, typeof views>> {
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
    expect(cause).toMatch(/échec à la création/);
    expect($("#panel").innerHTML).toBe("");
  });
});

// ─── getUI n'écrit que ce qui change ────────────────────────────────────────

describe("Gate ADR-47 — getUI n'écrit que ce qui change", () => {
  const cardUi = { title: ui<HTMLElement>()([]) } satisfies TUIContract;
  let value = "Bonsai";
  class CardView extends View<TViewContract<{}, typeof cardUi>> {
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
  class CardComposer extends Composer<TComposerContract<{}, typeof views>> {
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
  /** Le HTML d'un autre serveur, déjà dans l'état que la View projette. */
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

  it("réécrire les valeurs déjà en place ne produit aucune mutation", () => {
    value = "Bonsai";
    document.body.innerHTML = SERVER;
    expect(mutationsAtStart()).toEqual([]);
  });

  it("une valeur différente est écrite, et seulement elle", () => {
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
