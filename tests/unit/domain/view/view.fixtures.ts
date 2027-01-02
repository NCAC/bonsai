/** Fixtures shared by the tests of tests/unit/domain/view/. */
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
import { drive } from "../../../helpers/drive";

// ─── A small domain: a counter ──────────────────────────────────────────────

export class CounterEntity extends Entity<{ count: number }, "counter:incrementCount"> {
  protected defineInitialState() {
    return { count: 0 };
  }
}
export type TCounterChannel = {
  commands: { increment: null };
  events: { countChanged: { count: number } };
  queries: { count: { params: null; result: number } };
};
export const counterFeatureDependencies = {} as const satisfies TFeatureDependencies;

export type TCounterFeatureDependencies = typeof counterFeatureDependencies;

export class CounterFeature
  extends Feature<CounterEntity, TCounterChannel, "counter", TCounterFeatureDependencies>
  implements TFeatureCallbacks<TCounterChannel, CounterEntity, TCounterFeatureDependencies>
{
  static readonly channel: TChannelToken<TCounterChannel, "counter"> = {
    namespace: "counter",
    events: ["countChanged"]
  };
  get dependencies() {
    return counterFeatureDependencies;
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

export const features = {
  counter: {
    feature: CounterFeature,
    listens: ["countChanged"] as const,
    triggers: ["increment"] as const,
    queries: ["count"] as const
  }
} satisfies TFeatureContract;
type TFeatures = typeof features;
export const uiEvents = {
  label: ui<HTMLElement>()([]),
  button: ui<HTMLButtonElement>()(["click"])
} satisfies TUIContract;
type TUiEvents = typeof uiEvents;
export const uiElements = {
  label: "[data-ui='label']",
  button: "[data-ui='button']"
} satisfies TUIElements<TUiEvents>;
export type TContract = TViewContract<TFeatures, TUiEvents>;

/** Observation points of the Views under test, reset per test. */
export const seen: {
  fact?: TFact;
  contextKeys?: string[];
  eventContextKeys?: string[];
  factCause?: TCausalContext;
  eventCause?: TCausalContext;
  paramsRead?: unknown;
  outside?: unknown;
} = {};

/** Reads of the declaration getters of CounterView (I81). */
export const declarationReads = { features: 0, uiEvents: 0, uiElements: 0 };

export class CounterView extends View<TContract> implements TViewCallbacks<TContract> {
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
  get markup() {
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

export const composerFeatures = {
  counter: { feature: CounterFeature, listens: [] as const, queries: [] as const }
};
type TComposerFeatures = typeof composerFeatures;
export const composerViews = { counter: CounterView };
type TComposerViews = typeof composerViews;
export type TSlotContract = TComposerContract<TComposerFeatures, TComposerViews>;
export class HostComposer extends Composer<TSlotContract> {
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
export class Page extends Foundation {
  get composers() {
    return { main: { slot: "#main", composer: HostComposer } } as const;
  }
}

/** Startup wraps the cause of a refused description (§2.5). */
export const startupCause = (run: () => unknown): string => {
  try {
    run();
  } catch (error) {
    return String(((error as { cause?: Error }).cause ?? (error as Error)).message);
  }
  return "no error";
};

export const page = () => drive({ counter: CounterFeature }, { foundation: Page, document });
