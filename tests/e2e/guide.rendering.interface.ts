/**
 * Gate du guide du rendu — l'interface (docs/guides/RENDERING-GUIDE.md) : la
 * même liste de tâches projetée aux trois niveaux, `getUI` dans un handler (N1),
 * un template écrit à la main (N2), un template Pug compilé (N3). Les sections
 * marquées `// ───` figurent telles quelles dans le guide.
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

// ─── Niveau 1 : getUI dans un handler ───────────────────────────────────────

const remainingFeatures = {
  tasks: {
    feature: TasksFeature,
    listens: ["changed"] as const,
    triggers: [] as const,
    queries: ["remaining"] as const
  }
} satisfies TFeatureContract;
const remainingUi = { count: ui<HTMLElement>()([]) } satisfies TUIContract;
type TRemainingContract = TViewContract<typeof remainingFeatures, typeof remainingUi>;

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
  // N1 : à la création, la View lit l'état du domaine et l'écrit (ADR-47)…
  onCreated(context: TCreatedContext<TRemainingContract>): void {
    this.#show(context.query("tasks:remaining", null));
  }
  // … puis le handler de l'Event écrit chaque changement.
  onTasksChangedEvent({ remaining }: { remaining: number }): void {
    this.#show(remaining);
  }
  #show(remaining: number): void {
    this.getUI("count").text(String(remaining));
  }
}

// ─── Niveau 2 : un template écrit à la main ─────────────────────────────────

/** Le texte d'un compteur : créé, adopté sur un DOM pré-rendu, puis projeté. */
const remainingText: TProjectionTemplate<number, HTMLElement> = {
  // SPA : le contenu créé depuis les données, inséré dans l'élément de la clé.
  create: (remaining) => document.createTextNode(`${remaining} à faire`),
  // Hydratation : l'élément rendu par le serveur est adopté tel quel.
  setup: (element) => element,
  // Chaque projection écrit seulement ce qui change.
  project: (element, remaining) => {
    const text = `${remaining} à faire`;
    if (element.textContent !== text) element.textContent = text;
  }
};

const summaryFeatures = {
  tasks: {
    feature: TasksFeature,
    listens: ["changed"] as const,
    triggers: [] as const,
    queries: ["remaining"] as const
  }
} satisfies TFeatureContract;
const summaryUi = { summary: ui<HTMLElement>()([]) } satisfies TUIContract;
type TSummaryContract = TViewContract<typeof summaryFeatures, typeof summaryUi>;

const summaryTemplates = {
  // La clé du binding est une clé UI : le template remplit l'élément `summary`.
  summary: bind<TSummaryContract>()({
    template: remainingText,
    query: "tasks:remaining", // lue à la création, puis à chaque Event de `on`
    params: null,
    on: ["tasks:changed"]
  })
} as const;

export class SummaryView extends View<TSummaryContract>
  implements TViewCallbacks<TSummaryContract, typeof summaryTemplates>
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

// ─── Niveau 3 : un template Pug compilé ─────────────────────────────────────

/** Les données du template Pug (`//- @data`) : ce que `select` prépare. */
export type TTaskListData = {
  readonly empty: boolean;
  readonly tasks: readonly {
    readonly id: string;
    readonly title: string;
    readonly mark: string;
    readonly state: "done" | "open";
  }[];
};

const listFeatures = {
  tasks: {
    feature: TasksFeature,
    listens: ["changed"] as const,
    triggers: ["add", "toggle"] as const,
    queries: ["list"] as const
  }
} satisfies TFeatureContract;

const listUi = {
  list: ui<HTMLElement>()([]),
  toggle: ui<HTMLButtonElement>()(["click"], { data: ["itemId"] }),
  filter: ui<HTMLButtonElement>()(["click"], { data: ["filter"] }),
  title: ui<HTMLInputElement>()(["input"], { capture: ["value"] }),
  form: ui<HTMLFormElement>()(["submit"], { cancelDefault: ["submit"] })
} satisfies TUIContract;

type TListLocal = { filter: TFilter; title: string };
type TListContract = TViewContract<
  typeof listFeatures,
  typeof listUi,
  Record<never, never>,
  TListLocal
>;

const listTemplates = {
  // `bindLocal` : le binding lit aussi l'état local, et se rejoue quand `filter` change.
  list: bindLocal<TListContract>()({
    template: GuideRenderingTaskListTemplate,
    query: "tasks:list",
    params: (_params, local) => ({ filter: local.filter }),
    local: ["filter"],
    on: ["tasks:changed"],
    // `select` dérive la présentation, sans effet (A4.d).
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

export class TaskListView extends View<TListContract>
  implements TViewCallbacks<TListContract, typeof listTemplates>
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

  onTitleInput(fact: TFact<never, "value">, context: TFactContext<TListContract>): void {
    context.updateLocal((draft) => {
      draft.title = fact.value.trim();
    });
  }
  onFormSubmit(_fact: TFact, context: TFactContext<TListContract>): void {
    context.trigger("tasks:add", { title: context.local.title });
  }
  // La tâche cliquée est l'élément `data-item-id` qui contient le bouton (capture, ADR-23).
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
