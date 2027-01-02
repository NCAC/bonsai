/** Fixtures shared by the tests of tests/unit/domain/view-local/ (ADR-17). */
import {
  Composer,
  type TComposeContext,
  type TComposerContract,
  type TComposition
} from "@bonsai/composer";
import type { TFeatureContract } from "@bonsai/feature";
import { Foundation } from "@bonsai/foundation";
import {
  bindLocal,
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

export const features = {
  list: {
    feature: ListFeature,
    listens: ["renamed"] as const,
    triggers: ["rename"] as const,
    queries: ["label"] as const
  }
} satisfies TFeatureContract;
type TFeatures = typeof features;
export const uiEvents = {
  label: ui<HTMLElement>()([]),
  title: ui<HTMLElement>()([]),
  steps: ui<HTMLElement>()([]),
  next: ui<HTMLButtonElement>()(["click"]),
  upper: ui<HTMLButtonElement>()(["click"]),
  noop: ui<HTMLButtonElement>()(["click"]),
  fail: ui<HTMLButtonElement>()(["click"]),
  keep: ui<HTMLButtonElement>()(["click"]),
  submit: ui<HTMLButtonElement>()(["click"])
} satisfies TUIContract;
type TUiEvents = typeof uiEvents;
export const uiElements = {
  label: "[data-ui='label']",
  title: "[data-ui='title']",
  steps: "[data-ui='steps']",
  next: "[data-ui='next']",
  upper: "[data-ui='upper']",
  noop: "[data-ui='noop']",
  fail: "[data-ui='fail']",
  keep: "[data-ui='keep']",
  submit: "[data-ui='submit']"
} satisfies TUIElements<TUiEvents>;

export type TWizardLocal = { step: number; upper: boolean; errors: string[] };
export type TContract = TViewContract<
  TFeatures,
  TUiEvents,
  { start?: number },
  TWizardLocal
>;

// ─── Hand-written templates ──────────────────────────────────────────────────

/** Calls of the template functions, per test. */
export const calls: string[] = [];

export const TextTemplate = (name: string): TProjectionTemplate<string, { text: Text }> => ({
  create(value) {
    calls.push(`${name}.create:${value}`);
    return document.createTextNode(value);
  },
  setup(container) {
    return { text: container.firstChild as Text };
  },
  project(nodes, value) {
    calls.push(`${name}.project:${value}`);
    nodes.text.data = value;
  }
});

export const templates = {
  title: bindLocal<TContract>()({
    template: TextTemplate("title"),
    query: "list:label",
    params: (_viewParams, local) => ({ upper: local.upper }),
    on: ["list:renamed"],
    local: ["upper"],
    select: (label, local) => `${label}${local.upper ? "!" : ""}`
  }),
  steps: bindLocal<TContract>()({
    template: TextTemplate("steps"),
    local: ["step", "errors"],
    select: (local) => `${local.step}:${local.errors.join("|")}`
  })
} as const;
type TTemplates = typeof templates;

/** Observation points of the Views under test, reset per test. */
export const seen: {
  updates: Array<{ key: string } & TLocalUpdate<unknown>>;
  factKeys?: string[];
  eventKeys?: string[];
  callbackKeys?: string[];
  kept?: TFactContext<TContract>;
  frozen?: boolean;
  loop: boolean;
  fail: boolean;
} = { updates: [], loop: false, fail: false };

export class WizardView extends View<TContract> implements TViewCallbacks<TContract, TTemplates> {
  get features() {
    return features;
  }
  get uiEvents() {
    return uiEvents;
  }
  get uiElements() {
    return uiElements;
  }
  get markup() {
    return [
      `<b data-ui="label"></b><h1 data-ui="title"></h1><p data-ui="steps"></p>`,
      ...["next", "upper", "noop", "fail", "keep", "submit"].map((key) =>
        `<button data-ui="${key}">${key}</button>`
      )
    ].join("");
  }
  override get localState(): TWizardLocal {
    return { step: this.params.start ?? 0, upper: false, errors: [] };
  }
  override get templates(): TViewTemplates<TContract> {
    return templates;
  }

  onNextClick(_fact: TFact, context: TFactContext<TContract>): void {
    seen.factKeys = Object.keys(context).sort();
    context.updateLocal((draft) => {
      draft.step += 1;
    });
    context.updateLocal((draft) => {
      draft.step += 1;
    });
  }
  onUpperClick(_fact: TFact, context: TFactContext<TContract>): void {
    context.updateLocal((draft) => {
      draft.upper = !context.local.upper;
    });
  }
  onNoopClick(_fact: TFact, context: TFactContext<TContract>): void {
    context.updateLocal((draft) => {
      draft.step = context.local.step;
    });
  }
  onFailClick(_fact: TFact, context: TFactContext<TContract>): void {
    context.updateLocal((draft) => {
      draft.step = 99;
      draft.errors.push("lost");
    });
    throw new Error("the handler fails after its update");
  }
  onKeepClick(_fact: TFact, context: TFactContext<TContract>): void {
    seen.kept = context;
    seen.frozen = Object.isFrozen(context.local) && Object.isFrozen(context.local.errors);
  }
  onSubmitClick(_fact: TFact, context: TFactContext<TContract>): void {
    context.trigger("list:rename", `step ${context.local.step}`);
  }
  onListRenamedEvent(_payload: null, context: TEventContext<TContract>): void {
    seen.eventKeys = Object.keys(context).sort();
    context.updateLocal((draft) => {
      draft.errors.push("renamed");
    });
  }
  onLocalStepUpdated(
    update: TLocalUpdate<number>,
    context: TLocalContext<TContract>
  ): void {
    seen.updates.push({ key: "step", ...update });
    seen.callbackKeys = Object.keys(context).sort();
    this.getUI("label").text(`step ${update.actual} (${context.local.step})`);
    if (seen.loop) seen.kept!.updateLocal((draft) => void (draft.step = 0));
  }
  onLocalErrorsUpdated(update: TLocalUpdate<readonly string[]>): void {
    seen.updates.push({ key: "errors", ...update });
  }
}

// ─── Harness ─────────────────────────────────────────────────────────────────

export const mount = (
  ViewClass: typeof View<TContract> = WizardView,
  params: { start?: number } = {},
  views: { current: number } = { current: 1 }
) => {
  const composerFeatures = {
    list: { feature: ListFeature, listens: ["renamed"] as const, queries: [] as const }
  };
  type TComposerFeatures = typeof composerFeatures;
  const composerViews = { wizard: ViewClass as typeof WizardView };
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
      return [{ view: "wizard", key: `w${views.current}`, params }];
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
