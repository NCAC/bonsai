/** Fixtures shared by the tests of tests/unit/domain/view-templates/. */
import {
  Composer,
  type TComposeContext,
  type TComposerContract,
  type TComposition
} from "@bonsai/composer";
import { Entity } from "@bonsai/entity";
import { BonsaiError } from "@bonsai/error";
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
  bind,
  type TEventContext,
  type TFact,
  type TFactContext,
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

// ─── A small domain: a list of items with a label ───────────────────────────

export type TItem = { id: string; quantity: number };
export type TListState = { items: TItem[]; label: string };

export class ListEntity extends Entity<TListState, "list:addItem" | "list:setLabel"> {
  protected defineInitialState(): TListState {
    return { items: [{ id: "a", quantity: 1 }], label: "start" };
  }
}
export type TListChannel = {
  commands: { add: TItem; rename: string; touch: null; fail: null };
  events: { added: { id: string }; renamed: null; touched: null };
  queries: {
    items: { params: null; result: readonly TItem[] };
    label: { params: { upper: boolean }; result: string };
  };
};
export const listFeatureDependencies = {} as const satisfies TFeatureDependencies;

export type TListFeatureDependencies = typeof listFeatureDependencies;

export class ListFeature extends Feature<ListEntity, TListChannel, "list", TListFeatureDependencies>
  implements TFeatureCallbacks<TListChannel, ListEntity, TListFeatureDependencies>
{
  static readonly channel: TChannelToken<TListChannel, "list"> = {
    namespace: "list",
    events: ["added", "renamed", "touched"]
  };
  get dependencies() {
    return listFeatureDependencies;
  }
  protected get Entity() {
    return ListEntity;
  }
  onAddCommand(item: TItem, context: TFeatureContext<TListChannel, ListEntity>): void {
    context.mutate("list:addItem", (draft) => {
      draft.items.push(item);
    });
    context.emit("added", { id: item.id });
  }
  onRenameCommand(label: string, context: TFeatureContext<TListChannel, ListEntity>): void {
    context.mutate("list:setLabel", (draft) => {
      draft.label = label;
    });
    context.emit("renamed", null);
  }
  /** Emits without changing anything: the projected output stays equal. */
  onTouchCommand(_payload: null, context: TFeatureContext<TListChannel, ListEntity>): void {
    context.emit("touched", null);
  }
  onFailCommand(): void {}
  onItemsQuery(): readonly TItem[] {
    counts.items++;
    return this.entity.state.items;
  }
  onLabelQuery(params: { upper: boolean }): string {
    counts.label++;
    return params.upper ? this.entity.state.label.toUpperCase() : this.entity.state.label;
  }
}

export const features = {
  list: {
    feature: ListFeature,
    listens: ["added", "renamed", "touched"] as const,
    triggers: ["add", "rename", "touch"] as const,
    queries: ["items", "label"] as const
  }
} satisfies TFeatureContract;
type TFeatures = typeof features;
export const uiEvents = {
  items: ui<HTMLElement>()([]),
  title: ui<HTMLElement>()([]),
  footer: ui<HTMLElement>()([]),
  flash: ui<HTMLElement>()([]),
  add: ui<HTMLButtonElement>()(["click"])
} satisfies TUIContract;
type TUiEvents = typeof uiEvents;
export const uiElements = {
  items: "[data-ui='items']",
  title: "[data-ui='title']",
  footer: "[data-ui='footer']",
  flash: "[data-ui='flash']",
  add: "[data-ui='add']"
} satisfies TUIElements<TUiEvents>;
export type TContract = TViewContract<TFeatures, TUiEvents, { upper?: boolean }>;

// ─── Hand-written templates (the Pug compiler comes with lot 4) ──────────────

/** Calls of the template functions, per test. */
export const calls: string[] = [];
export const counts = { items: 0, label: 0 };

export const ItemsTemplate: TProjectionTemplate<readonly string[], { list: HTMLElement }> = {
  create(ids) {
    calls.push(`items.create:${ids.join(",")}`);
    const list = document.createElement("ul");
    list.textContent = ids.join(",");
    return list;
  },
  setup(container) {
    calls.push("items.setup");
    return { list: container.querySelector("ul") as HTMLElement };
  },
  project(nodes, ids) {
    calls.push(`items.project:${ids.join(",")}`);
    nodes.list.textContent = ids.join(",");
  }
};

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

export const FooterTemplate: TProjectionTemplate<undefined> = {
  create() {
    calls.push("footer.create");
    const element = document.createElement("b");
    element.textContent = "static";
    return element;
  },
  setup() {
    return null;
  },
  project() {
    calls.push("footer.project");
  }
};

export const templates = {
  items: bind<TContract>()({
    template: ItemsTemplate,
    query: "list:items",
    params: null,
    on: ["list:added", "list:touched"],
    select: (items) => items.map((item) => item.id)
  }),
  title: bind<TContract>()({
    template: TextTemplate("title"),
    query: "list:label",
    params: (viewParams) => ({ upper: viewParams.upper === true }),
    on: ["list:renamed", "list:touched"]
  }),
  footer: { template: FooterTemplate }
} as const;
type TTemplates = typeof templates;

export const seen: { handled: string[] } = { handled: [] };

export class ListView extends View<TContract> implements TViewCallbacks<TContract, TTemplates> {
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
    return `<div data-ui="items"></div><h1 data-ui="title"></h1><p data-ui="flash"></p><footer data-ui="footer"></footer><button data-ui="add">+</button>`;
  }
  override get templates(): TViewTemplates<TContract> {
    return templates;
  }

  onAddClick(_fact: TFact, context: TFactContext<TContract>): void {
    context.trigger("list:add", { id: "b", quantity: 2 });
  }
  // Optional (cited in an `on`): runs before the pass, may still project on a free key.
  onListAddedEvent(payload: { id: string }, _context: TEventContext<TContract>): void {
    seen.handled.push(`added:${payload.id}`);
    calls.push("handler.added");
    this.getUI("flash").text(`${payload.id} added`);
  }
}

/** Handles every Event, for variants whose bindings cite fewer of them. */
export class HandledView extends ListView {
  onListRenamedEvent(): void {}
  onListTouchedEvent(): void {}
}

// ─── Harness ─────────────────────────────────────────────────────────────────

export const mount = (
  ViewClass: typeof ListView,
  params: { upper?: boolean } = { upper: true }
) => {
  const composerFeatures = {
    list: { feature: ListFeature, listens: [] as const, queries: [] as const }
  };
  type TComposerFeatures = typeof composerFeatures;
  const composerViews = { list: ViewClass };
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
      return [{ view: "list", key: "l", params }];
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

/** Startup wraps the cause of a refused description (§2.5). */
export const startupError = (run: () => unknown): BonsaiError | undefined => {
  try {
    run();
  } catch (error) {
    return ((error as { cause?: unknown }).cause ?? error) as BonsaiError;
  }
  return undefined;
};
