/** Fixtures shared by the tests of tests/unit/domain/behavior/ (strate 2b, ADR-21). */
import {
  Composer,
  type TComposeContext,
  type TComposerContract,
  type TComposition
} from "@bonsai/composer";
import type { TFeatureContract } from "@bonsai/feature";
import { Foundation } from "@bonsai/foundation";
import {
  Behavior,
  bindLocal,
  type TBehaviorCallbacks,
  type TBehaviorContract,
  type TEventContext,
  type TFact,
  type TFactContext,
  type TLocalContext,
  type TLocalUpdate,
  type TProjectionTemplate,
  type TUIContract,
  type TUIElements,
  type TViewCallbacks,
  type TViewContract,
  type TViewTemplates,
  ui,
  View
} from "@bonsai/view";
import { drive } from "../../../helpers/drive";
import { ListFeature } from "../view-templates/view-templates.fixtures";

/** What the parts did, in order, per test. */
export const log: string[] = [];
export const seen: { behaviorLocalKeys?: string[]; viewLocalKeys?: string[]; params?: unknown } =
  {};

export const TextTemplate = (name: string): TProjectionTemplate<string, { text: Text }> => ({
  create(value) {
    log.push(`${name}.create:${value}`);
    return document.createTextNode(value);
  },
  setup(container) {
    return { text: container.firstChild as Text };
  },
  project(nodes, value) {
    log.push(`${name}.project:${value}`);
    nodes.text.data = value;
  }
});

// ─── The Behavior: tracks clicks on an element the View also designates ─────

export const trackingFeatures = {
  list: {
    feature: ListFeature,
    listens: ["renamed"] as const,
    triggers: ["rename"] as const,
    queries: ["label"] as const
  }
} satisfies TFeatureContract;
export const trackingUi = {
  tracked: ui<HTMLButtonElement>()(["click"]),
  counter: ui<HTMLElement>()([]),
  badge: ui<HTMLElement>()([])
} satisfies TUIContract;
type TTrackingUi = typeof trackingUi;
export const trackingElements = {
  tracked: "[data-ui='next']",
  counter: "[data-ui='counter']",
  badge: "[data-ui='badge']"
} satisfies TUIElements<TTrackingUi>;
export type TTrackingContract = TBehaviorContract<
  typeof trackingFeatures,
  typeof trackingUi,
  { prefix: string },
  { clicks: number; step: string }
>;
export const trackingTemplates = {
  badge: bindLocal<TTrackingContract>()({
    template: TextTemplate("badge"),
    local: ["clicks"],
    select: (local) => `#${local.clicks}`
  })
} as const;
type TTrackingTemplates = typeof trackingTemplates;

export class TrackingBehavior extends Behavior<TTrackingContract>
  implements TBehaviorCallbacks<TTrackingContract, TTrackingTemplates>
{
  get features() {
    return trackingFeatures;
  }
  get uiEvents() {
    return trackingUi;
  }
  get uiElements() {
    return trackingElements;
  }
  override get localState() {
    // A key named like one of the View's local keys: the parts are confined.
    return { clicks: 0, step: "behavior" };
  }
  override get templates(): TViewTemplates<TTrackingContract> {
    return trackingTemplates;
  }
  onTrackedClick(fact: TFact, context: TFactContext<TTrackingContract>): void {
    log.push(`tracking:${fact.ui}`);
    seen.behaviorLocalKeys = Object.keys(context.local).sort();
    seen.params = this.params;
    context.updateLocal((draft) => {
      draft.clicks += 1;
    });
    context.trigger("list:rename", `${this.params.prefix}${context.local.clicks}`);
  }
  onListRenamedEvent(_payload: null, context: TEventContext<TTrackingContract>): void {
    log.push(`tracking:renamed:${context.query("list:label", { upper: false })}`);
  }
  onLocalClicksUpdated(
    update: TLocalUpdate<number>,
    _context: TLocalContext<TTrackingContract>
  ): void {
    log.push(`tracking:N1:${update.actual}`);
    this.getUI("counter").text(String(update.actual));
  }
}

// ─── The host View ──────────────────────────────────────────────────────────

export const viewFeatures = {
  list: {
    feature: ListFeature,
    listens: ["renamed"] as const,
    triggers: [] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;
type TViewFeatures = typeof viewFeatures;
export const viewUi = {
  next: ui<HTMLButtonElement>()(["click"]),
  fail: ui<HTMLButtonElement>()(["click"]),
  label: ui<HTMLElement>()([]),
  steps: ui<HTMLElement>()([])
} satisfies TUIContract;
type TViewUi = typeof viewUi;
export const viewElements = {
  next: "[data-ui='next']",
  fail: "[data-ui='fail']",
  label: "[data-ui='label']",
  steps: "[data-ui='steps']"
} satisfies TUIElements<TViewUi>;
export type TPanelContract = TViewContract<
  TViewFeatures,
  TViewUi,
  {},
  { step: number }
>;
export const viewTemplates = {
  steps: bindLocal<TPanelContract>()({
    template: TextTemplate("steps"),
    local: ["step"],
    select: (local) => `step ${local.step}`
  })
} as const;
type TViewTemplatesType = typeof viewTemplates;

export class PanelView extends View<TPanelContract>
  implements TViewCallbacks<TPanelContract, TViewTemplatesType>
{
  get features() {
    return viewFeatures;
  }
  get uiEvents() {
    return viewUi;
  }
  get uiElements() {
    return viewElements;
  }
  get markup() {
    return [
      `<button data-ui="next">next</button><button data-ui="fail">fail</button>`,
      `<b data-ui="label"></b><p data-ui="steps"></p><i data-ui="counter"></i><em data-ui="badge"></em>`
    ].join("");
  }
  override get localState() {
    return { step: 0 };
  }
  override get templates(): TViewTemplates<TPanelContract> {
    return viewTemplates;
  }
  override get behaviors() {
    return [TrackingBehavior.with({ prefix: "click " })] as const;
  }
  onNextClick(fact: TFact, context: TFactContext<TPanelContract>): void {
    log.push(`view:${fact.ui}`);
    seen.viewLocalKeys = Object.keys(context.local).sort();
    context.updateLocal((draft) => {
      draft.step += 1;
    });
  }
  onFailClick(_fact: TFact, context: TFactContext<TPanelContract>): void {
    context.updateLocal((draft) => {
      draft.step = 99;
    });
    throw new Error("the View fails after its update");
  }
  onListRenamedEvent(_payload: null, _context: TEventContext<TPanelContract>): void {
    log.push("view:renamed");
  }
  onLocalStepUpdated(update: TLocalUpdate<number>): void {
    log.push(`view:N1:${update.actual}`);
    this.getUI("label").text(`step ${update.actual}`);
  }
}

// ─── Harness ─────────────────────────────────────────────────────────────────

export const mount = (ViewClass: typeof PanelView = PanelView, views = { current: 1 }) => {
  const composerFeatures = {
    list: { feature: ListFeature, listens: ["renamed"] as const, queries: [] as const }
  };
  type TComposerFeatures = typeof composerFeatures;
  const composerViews = { panel: ViewClass };
  type TComposerViews = typeof composerViews;
  type TSlotContract = TComposerContract<TComposerFeatures, TComposerViews>;
  class Host extends Composer<TSlotContract> {
    get features() {
      return composerFeatures;
    }
    get views() {
      return composerViews;
    }
    resolve(_context: TComposeContext<TSlotContract>): TComposition<TSlotContract> {
      return [{ view: "panel", key: `p${views.current}` }];
    }
  }
  class Page extends Foundation {
    get composers() {
      return { main: { slot: "#main", composer: Host } } as const;
    }
  }
  return drive({ list: ListFeature }, { foundation: Page, document });
};

export const text = (key: string): string =>
  document.querySelector(`[data-ui='${key}']`)!.textContent ?? "";

export const click = (key: string): void =>
  (document.querySelector(`[data-ui='${key}']`) as HTMLElement).click();
