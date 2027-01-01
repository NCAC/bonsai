/**
 * TEST GATE — Strate 2 (2a + 2b) : local state, dual, with a Behavior
 *
 * Scenario (ADR-31, ADR-17, ADR-21):
 *
 *   - a `draft` Feature: `save` → `saved`, `reset` → `resetDone`; Queries
 *     `count` and `generation`;
 *   - a `FormView` with its part of the local state (`step`), projected in N1
 *     (callback on `label`) and in N2 (binding `local` on `steps`);
 *   - a `DraftBehavior.with({ limit })` with its own part (`saves`), projected
 *     in N1 (callback on `counter`) and in N2 (binding Query `draft:count`,
 *     re-run by its local key and by `draft:saved`), on its own keys;
 *   - the button is designated by a key of the View (`next`) and one of the
 *     Behavior (`save`): one admission, the View reacts, then the Behavior, which
 *     addresses `draft:save`; `draft:saved` reaches both;
 *   - beyond its limit the Behavior fails the unit: both parts are undone, the
 *     Command is never delivered;
 *   - `draft:reset` makes the Composer replace the View: both parts end with it,
 *     the new View starts again from both `localState`.
 *
 * No mock, a real DOM (jsdom), through Application.
 *
 * @jest-environment jsdom
 */

import { Application } from "@bonsai/application";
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
  type TFeatureContract,
  type TFeatureDependencies
} from "@bonsai/feature";
import { Foundation } from "@bonsai/foundation";
import type { TChannelToken } from "@bonsai/kernel";
import {
  Behavior,
  bindLocal,
  type TBehaviorCallbacks,
  type TBehaviorContract,
  type TEventContext,
  type TFact,
  type TFactContext,
  type TLocalUpdate,
  type TProjectionTemplate,
  type TViewCallbacks,
  type TViewContract,
  type TViewTemplates,
  ui,
  View
} from "@bonsai/view";
import { beforeEach, describe, expect, it } from "@jest/globals";
import { resetDOM } from "../helpers/dom-setup";

// ─── Domain ──────────────────────────────────────────────────────────────────

type TDraftState = { count: number; generation: number };
class DraftEntity extends Entity<TDraftState, "draft:addSave" | "draft:startOver"> {
  protected defineInitialState(): TDraftState {
    return { count: 0, generation: 1 };
  }
}
type TDraftChannel = {
  commands: { save: { step: number }; reset: null };
  events: { saved: { step: number }; resetDone: null };
  queries: {
    count: { params: null; result: number };
    generation: { params: null; result: number };
  };
};
const draftFeatureDependencies = {} as const satisfies TFeatureDependencies;

type TDraftFeatureDependencies = typeof draftFeatureDependencies;

class DraftFeature extends Feature<DraftEntity, TDraftChannel, "draft", TDraftFeatureDependencies>
  implements TFeatureCallbacks<TDraftChannel, DraftEntity, TDraftFeatureDependencies>
{
  static readonly channel: TChannelToken<TDraftChannel, "draft"> = {
    namespace: "draft",
    events: ["saved", "resetDone"]
  };
  get dependencies() {
    return draftFeatureDependencies;
  }
  protected get Entity() {
    return DraftEntity;
  }
  onSaveCommand(
    payload: { step: number },
    context: TFeatureContext<TDraftChannel, DraftEntity>
  ): void {
    commands.push(`save:${payload.step}`);
    context.mutate("draft:addSave", (draft) => void (draft.count += 1));
    context.emit("saved", payload);
  }
  onResetCommand(_payload: null, context: TFeatureContext<TDraftChannel, DraftEntity>): void {
    context.mutate("draft:startOver", (draft) => void (draft.generation += 1));
    context.emit("resetDone", null);
  }
  onCountQuery(): number {
    return this.entity.state.count;
  }
  onGenerationQuery(): number {
    return this.entity.state.generation;
  }
}

// ─── Interface ───────────────────────────────────────────────────────────────

const commands: string[] = [];
const order: string[] = [];

const Text: TProjectionTemplate<string, { text: Text }> = {
  create: (value) => document.createTextNode(value),
  setup: (container) => ({ text: container.firstChild as Text }),
  project: (nodes, value) => void (nodes.text.data = value)
};

// The Behavior: counts the saves it addresses, up to a limit given by value.
const draftFeatures = {
  draft: {
    feature: DraftFeature,
    listens: ["saved"] as const,
    triggers: ["save"] as const,
    queries: ["count"] as const
  }
} satisfies TFeatureContract;
type TDraftFeatures = typeof draftFeatures;
const draftUi = {
  save: ui<HTMLButtonElement>()(["click"]),
  counter: ui<HTMLElement>()([]),
  total: ui<HTMLElement>()([])
};
type TDraftUi = typeof draftUi;
type TDraftContract = TBehaviorContract<
  TDraftFeatures,
  TDraftUi,
  { limit: number },
  { saves: number }
>;
const draftTemplates = {
  total: bindLocal<TDraftContract>()({
    template: Text,
    query: "draft:count",
    params: null,
    on: ["draft:saved"],
    local: ["saves"],
    select: (count, local) => `${count} saved, ${local.saves} here`
  })
} as const;
type TDraftTemplates = typeof draftTemplates;
class DraftBehavior extends Behavior<TDraftContract>
  implements TBehaviorCallbacks<TDraftContract, TDraftTemplates>
{
  get features() {
    return draftFeatures;
  }
  get uiEvents() {
    return draftUi;
  }
  get uiElements() {
    return { save: "[data-ui='next']", counter: "[data-ui='counter']", total: "[data-ui='total']" };
  }
  override get localState() {
    return { saves: 0 };
  }
  override get templates(): TViewTemplates<TDraftContract> {
    return draftTemplates;
  }
  onSaveClick(_fact: TFact, context: TFactContext<TDraftContract>): void {
    order.push("behavior");
    context.updateLocal((draft) => void (draft.saves += 1));
    if (context.local.saves > this.params.limit) throw new Error("limit reached");
    context.trigger("draft:save", { step: context.local.saves });
  }
  onDraftSavedEvent(payload: { step: number }): void {
    order.push(`behavior:saved:${payload.step}`);
  }
  onLocalSavesUpdated({ actual }: TLocalUpdate<number>): void {
    this.getUI("counter").text(`${actual} by the Behavior`);
  }
}

// The View: a wizard step, its own part of the local state.
const formFeatures = {
  draft: {
    feature: DraftFeature,
    listens: ["saved"] as const,
    triggers: ["reset"] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;
type TFormFeatures = typeof formFeatures;
const formUi = {
  next: ui<HTMLButtonElement>()(["click"]),
  reset: ui<HTMLButtonElement>()(["click"]),
  label: ui<HTMLElement>()([]),
  steps: ui<HTMLElement>()([])
};
type TFormUi = typeof formUi;
type TFormContract = TViewContract<TFormFeatures, TFormUi, {}, { step: number }>;
const formTemplates = {
  steps: bindLocal<TFormContract>()({
    template: Text,
    local: ["step"],
    select: (local) => `step ${local.step}`
  })
} as const;
type TFormTemplates = typeof formTemplates;
class FormView extends View<TFormContract>
  implements TViewCallbacks<TFormContract, TFormTemplates>
{
  get features() {
    return formFeatures;
  }
  get uiEvents() {
    return formUi;
  }
  get uiElements() {
    return {
      next: "[data-ui='next']",
      reset: "[data-ui='reset']",
      label: "[data-ui='label']",
      steps: "[data-ui='steps']"
    };
  }
  get markup() {
    return `<button data-ui="next">next</button><button data-ui="reset">reset</button>` +
      `<b data-ui="label"></b><p data-ui="steps"></p>` +
      `<i data-ui="counter"></i><em data-ui="total"></em>`;
  }
  override get localState() {
    return { step: 0 };
  }
  override get templates(): TViewTemplates<TFormContract> {
    return formTemplates;
  }
  override get behaviors() {
    return [DraftBehavior.with({ limit: 2 })] as const;
  }
  onNextClick(_fact: TFact, context: TFactContext<TFormContract>): void {
    order.push("view");
    context.updateLocal((draft) => void (draft.step += 1));
  }
  onResetClick(_fact: TFact, context: TFactContext<TFormContract>): void {
    context.trigger("draft:reset", null);
  }
  onDraftSavedEvent(payload: { step: number }, _context: TEventContext<TFormContract>): void {
    order.push(`view:saved:${payload.step}`);
  }
  onLocalStepUpdated({ actual }: TLocalUpdate<number>): void {
    this.getUI("label").text(`at step ${actual}`);
  }
}

const composerFeatures = {
  draft: {
    feature: DraftFeature,
    listens: ["resetDone"] as const,
    queries: ["generation"] as const
  }
};
type TComposerFeatures = typeof composerFeatures;
const composerViews = { form: FormView };
type TComposerViews = typeof composerViews;
type TSlotContract = TComposerContract<TComposerFeatures, TComposerViews>;
class FormComposer extends Composer<TSlotContract> {
  get features() {
    return composerFeatures;
  }
  get views() {
    return composerViews;
  }
  resolve(context: TComposeContext<TSlotContract>): TComposition<TSlotContract> {
    return [{ view: "form", key: `form-${context.query("draft:generation", null)}` }];
  }
}
class Page extends Foundation {
  get composers() {
    return { main: { slot: "#main", composer: FormComposer } } as const;
  }
}

const start = (): void => {
  new Application({ foundation: Page, features: { draft: DraftFeature }, document, onTrace: null })
    .start();
};
const text = (key: string): string =>
  document.querySelector(`[data-ui='${key}']`)!.textContent ?? "";
const click = (key: string): void =>
  (document.querySelector(`[data-ui='${key}']`) as HTMLElement).click();

// ─── Gate ────────────────────────────────────────────────────────────────────

describe("🚪 GATE Strate 2 — local state, dual, with a Behavior [ADR-31]", () => {
  beforeEach(() => {
    resetDOM();
    document.body.innerHTML = `<div id="main"></div>`;
    commands.length = 0;
    order.length = 0;
  });

  it("creation: both parts start from their localState, in N2 (the View's binding, the Behavior's Query)", () => {
    start();
    expect(text("steps")).toBe("step 0");
    expect(text("total")).toBe("0 saved, 0 here");
    expect(text("label")).toBe("");
  });

  it("one click, two keys: the View then the Behavior; N1 and N2 of both parts; the Command and its Event", () => {
    start();
    click("next");
    expect(order).toEqual(["view", "behavior", "view:saved:1", "behavior:saved:1"]);
    expect(commands).toEqual(["save:1"]);
    expect(text("label")).toBe("at step 1"); // View, N1
    expect(text("steps")).toBe("step 1"); // View, N2
    expect(text("counter")).toBe("1 by the Behavior"); // Behavior, N1
    expect(text("total")).toBe("1 saved, 1 here"); // Behavior, N2: Query re-run by local and by saved
  });

  it("G7: a failing Behavior undoes both parts, and its Command is never delivered", () => {
    start();
    click("next");
    click("next");
    commands.length = 0;
    click("next"); // third save: beyond the limit given by with()
    expect(commands).toEqual([]);
    expect(text("steps")).toBe("step 2");
    expect(text("counter")).toBe("2 by the Behavior");
    expect(text("total")).toBe("2 saved, 2 here");
  });

  it("T3: the parts end with the View; the View created again starts from both localState", () => {
    start();
    click("next");
    expect(text("total")).toBe("1 saved, 1 here");
    click("reset"); // draft:reset → resetDone → the Composer replaces the View (new key)
    expect(text("steps")).toBe("step 0");
    expect(text("counter")).toBe("");
    expect(text("total")).toBe("1 saved, 0 here");
    click("next");
    expect(text("total")).toBe("2 saved, 1 here");
  });
});
