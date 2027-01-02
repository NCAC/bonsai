/**
 * Gate of the rendering guide — the interface (docs/guides/RENDERING-GUIDE.md):
 * the same list of tasks projected at the three levels, `getUI` in `onCreated`
 * and the handlers (N1), a template written by hand (N2), a compiled Pug
 * template (N3). The sections opened by `// ───` appear as they are in the guide.
 */

import {
  bind,
  bindLocal,
  type TCreatedContext,
  type TFact,
  type TFactContext,
  type TFeatureContract,
  type TProjectionTemplate,
  type TUIContract,
  type TViewCallbacks,
  type TViewContract,
  type TViewTemplates,
  ui,
  View
} from "@bonsai/core";
import type { TFilter } from "./guide.rendering.domain";
import { TasksFeature } from "./guide.rendering.domain";
import { GuideRenderingTaskListTemplate } from "./guide.rendering.task-list.template";

// ─── 1. Level 1: getUI in onCreated and in the handlers ────────────────────

/** The tasks: the View listens to their changes and queries the number left. */
const remainingFeatures = {
  tasks: {
    feature: TasksFeature,
    listens: ["changed"] as const,
    triggers: [] as const,
    queries: ["remaining"] as const
  }
} satisfies TFeatureContract;
type TRemainingFeatures = typeof remainingFeatures;

/** The only element the View writes: the counter. */
const remainingUi = { count: ui<HTMLElement>()([]) } satisfies TUIContract;
type TRemainingUi = typeof remainingUi;

/** The contract: the Features and the UI above. */
type TRemainingContract = TViewContract<TRemainingFeatures, TRemainingUi>;

/** Shows the number of tasks left, written by getUI. */
export class RemainingView extends View<TRemainingContract>
  implements TViewCallbacks<TRemainingContract>
{
  get features() {
    return remainingFeatures;
  }
  get uiEvents() {
    return remainingUi;
  }
  get uiElements() {
    return { count: "[data-ui='count']" };
  }
  override get markup() {
    return `<p>Reste <strong data-ui="count">0</strong> tâche(s)</p>`;
  }

  // At its creation, the View reads the state of the domain and writes it (ADR-47)…
  onCreated(context: TCreatedContext<TRemainingContract>): void {
    this.#show(context.query("tasks:remaining", null));
  }

  // … then the handler of the Event writes each change.
  onTasksChangedEvent({ remaining }: { remaining: number }): void {
    this.#show(remaining);
  }

  #show(remaining: number): void {
    this.getUI("count").text(String(remaining));
  }
}

// ─── 2. Level 2: a template written by hand ────────────────────────────────

/** The text of a counter: created, adopted on a DOM rendered beforehand, then projected. */
const remainingText: TProjectionTemplate<number, HTMLElement> = {
  // SPA: the content created from the data, inserted in the element of the key.
  create: (remaining) => document.createTextNode(`${remaining} à faire`),
  // Hydration: the element rendered by the server is adopted as it is.
  setup: (element) => element,
  // Each projection writes only what changes.
  project: (element, remaining) => {
    const text = `${remaining} à faire`;
    if (element.textContent !== text) element.textContent = text;
  }
};

/** The tasks, for the number left. */
const summaryFeatures = {
  tasks: {
    feature: TasksFeature,
    listens: ["changed"] as const,
    triggers: [] as const,
    queries: ["remaining"] as const
  }
} satisfies TFeatureContract;
type TSummaryFeatures = typeof summaryFeatures;

/** The element that the template fills. */
const summaryUi = { summary: ui<HTMLElement>()([]) } satisfies TUIContract;
type TSummaryUi = typeof summaryUi;

/** The contract: the Features and the UI above. */
type TSummaryContract = TViewContract<TSummaryFeatures, TSummaryUi>;

/** The key of the binding is a UI key: the template fills the element `summary`. */
const summaryTemplates = {
  summary: bind<TSummaryContract>()({
    template: remainingText,
    query: "tasks:remaining", // read at creation, then on each Event of `on`
    params: null,
    on: ["tasks:changed"]
  })
} as const;
type TSummaryTemplates = typeof summaryTemplates;

/** Shows the number of tasks left, projected by its template. */
export class SummaryView extends View<TSummaryContract>
  implements TViewCallbacks<TSummaryContract, TSummaryTemplates>
{
  get features() {
    return summaryFeatures;
  }
  get uiEvents() {
    return summaryUi;
  }
  get uiElements() {
    return { summary: "[data-ui='summary']" };
  }
  override get markup() {
    return `<p data-ui="summary"></p>`;
  }
  override get templates(): TViewTemplates<TSummaryContract> {
    return summaryTemplates;
  }
}

// ─── 3. Level 3: a compiled Pug template ───────────────────────────────────

/** The data of the Pug template (`//- @data`): what `select` prepares. */
export type TTaskListData = {
  readonly empty: boolean;
  readonly tasks: readonly {
    readonly id: string;
    readonly title: string;
    readonly mark: string;
    readonly state: "done" | "open";
  }[];
};

/** The tasks: the View adds and toggles them, and lists them by filter. */
const listFeatures = {
  tasks: {
    feature: TasksFeature,
    listens: ["changed"] as const,
    triggers: ["add", "toggle"] as const,
    queries: ["list"] as const
  }
} satisfies TFeatureContract;
type TListFeatures = typeof listFeatures;

/** The list, its buttons, and the form that adds a task. */
const listUi = {
  list: ui<HTMLElement>()([]),
  toggle: ui<HTMLButtonElement>()(["click"], { data: ["itemId"] }),
  filter: ui<HTMLButtonElement>()(["click"], { data: ["filter"] }),
  title: ui<HTMLInputElement>()(["input"], { capture: ["value"] }),
  form: ui<HTMLFormElement>()(["submit"], { cancelDefault: ["submit"] })
} satisfies TUIContract;
type TListUi = typeof listUi;

/** The filter and the title being typed: a presentation state, not the domain's. */
type TListLocal = { filter: TFilter; title: string };

/** The contract, with the local state. */
type TListContract = TViewContract<TListFeatures, TListUi, Record<never, never>, TListLocal>;

/** `bindLocal`: the binding also reads the local state, and runs again when `filter` changes. */
const listTemplates = {
  list: bindLocal<TListContract>()({
    template: GuideRenderingTaskListTemplate,
    query: "tasks:list",
    params: (_params, local) => ({ filter: local.filter }),
    local: ["filter"],
    on: ["tasks:changed"],
    // `select` derives the presentation, without any effect (A4.d).
    select: (tasks) => ({
      empty: tasks.length === 0,
      tasks: tasks.map((task) => ({
        id: task.id,
        title: task.title,
        mark: task.done ? "✓" : "○",
        state: task.done ? ("done" as const) : ("open" as const)
      }))
    })
  })
} as const;
type TListTemplates = typeof listTemplates;

/** The list of the tasks, its filter, and the form that adds one. */
export class TaskListView extends View<TListContract>
  implements TViewCallbacks<TListContract, TListTemplates>
{
  get features() {
    return listFeatures;
  }
  get uiEvents() {
    return listUi;
  }
  get uiElements() {
    return {
      list: "[data-ui='list']",
      toggle: "button.toggle",
      filter: "button[data-filter]",
      title: "input[name='title']",
      form: "form"
    };
  }
  override get markup() {
    return `<form><input name="title"><button type="submit">Ajouter</button></form>` +
      `<button type="button" data-filter="all">Toutes</button>` +
      `<button type="button" data-filter="open">À faire</button>` +
      `<div data-ui="list"></div>`;
  }
  override get templates(): TViewTemplates<TListContract> {
    return listTemplates;
  }
  override get localState(): TListLocal {
    return { filter: "all", title: "" };
  }

  // The title is kept in the local state as it is typed.
  onTitleInput(fact: TFact<never, "value">, context: TFactContext<TListContract>): void {
    context.updateLocal((draft) => {
      draft.title = fact.value.trim();
    });
  }
  onFormSubmit(_fact: TFact, context: TFactContext<TListContract>): void {
    context.trigger("tasks:add", { title: context.local.title });
  }
  // The task clicked is the element `data-item-id` that holds the button (capture, ADR-23).
  onToggleClick(fact: TFact<"itemId">, context: TFactContext<TListContract>): void {
    if (fact.data.itemId !== null) context.trigger("tasks:toggle", { id: fact.data.itemId });
  }
  onFilterClick(fact: TFact<"filter">, context: TFactContext<TListContract>): void {
    const filter = fact.data.filter;
    if (filter === "all" || filter === "open") {
      context.updateLocal((draft) => {
        draft.filter = filter;
      });
    }
  }
}
