# Guide pratique — Le rendu dans une View

> **Comment une View affiche le domaine : écrire depuis un handler (`getUI`), déclarer
> un template dans `get templates()`, compiler un template Pug, et adopter le HTML
> rendu par le serveur.**

> 🟢 **Guide exécutable, aligné sur l'API livrée (31 décembre 2026).** Chaque exemple est
> extrait tel quel de la gate `tests/e2e/guide.rendering.*`, qui le fait tourner dans une
> Application réelle et vérifie que ce guide montre bien son code. Décisions :
> [ADR-22](../adr/ADR-22-pdr.md) (projection DOM réactive), [ADR-26](../adr/ADR-26-souscription-view.md)
> (Query et Events d'un template), [ADR-23](../adr/ADR-23-listes.md) (capture),
> [ADR-17](../adr/ADR-17-local-state.md) (état local), [ADR-39](../adr/ADR-39-hydratation-mise-en-oeuvre.md)
> (hydratation). Référence complète : [5-rendu.md](../spec/5-rendu.md) et
> [view.md §4](../spec/4-couche-concrete/view.md#4-projection--getui). Les exemples
> s'importent de `@bonsai/core`. En cas d'écart, la [théorie](../theorie.md) prévaut.

## TL;DR

| Besoin | Niveau | Outil |
| --- | --- | --- |
| Écrire un texte, un attribut, une classe, dès la création puis à chaque Event | **N1** | `this.getUI(clé)` dans `onCreated` et dans le handler de l'Event |
| Déclarer une zone nourrie par une Query et relancée par des Events | **N2** | `get templates()` + `bind<TContract>()` + un `TProjectionTemplate` |
| Afficher une liste ou des branches | **N3** | un template Pug compilé, lié de la même façon |
| Faire dépendre l'affichage d'un état de présentation (filtre, onglet) | N2 / N3 | `bindLocal<TContract>()` et `local` |
| Reprendre une page rendue par le serveur | tous | `start({ serverState })` : les templates adoptent les nœuds (`setup`) |

> **Règle fondamentale** : un template **déclare** d'où viennent ses données (une Query)
> et ce qui les rafraîchit (des Events, ou l'état local). Le framework l'exécute : à la
> création, puis à chaque Event, toujours comme un **effet** engagé après la validation de
> l'unité (C.3). Un handler n'appelle jamais `project()` lui-même.

## Table des matières

1. [Le domaine de l'exemple](#1-le-domaine-de-lexemple)
2. [N1 — `getUI` dans `onCreated` et les handlers](#2-n1--getui-dans-oncreated-et-les-handlers)
3. [N2 — un template écrit à la main](#3-n2--un-template-écrit-à-la-main)
4. [N3 — un template Pug compilé](#4-n3--un-template-pug-compilé)
5. [Hydratation : adopter le HTML du serveur](#5-hydratation--adopter-le-html-du-serveur)
6. [Règles et pièges](#6-règles-et-pièges)

---

## 1. Le domaine de l'exemple

Une liste de tâches : ajouter, cocher, lire la liste filtrée et le nombre restant. Chaque
changement émet `tasks:changed`. Les trois Views de ce guide affichent ce même domaine,
chacune à un niveau.

```typescript
/** A task. */
export type TTask = { readonly id: string; readonly title: string; readonly done: boolean };
/** The filter of the list: all the tasks, or only those left. */
export type TFilter = "all" | "open";

/** The Channel: add and toggle a task; `changed` with the number left; two Queries. */
export type TTasksChannel = {
  commands: { add: { title: string }; toggle: { id: string } };
  events: { changed: { remaining: number } };
  queries: {
    list: { params: { filter: TFilter }; result: readonly TTask[] };
    remaining: { params: null; result: number };
  };
};

/** The state: the tasks, in the order they were added. */
type TTasksState = { tasks: TTask[] };

/** The Entity of the tasks. */
export class TasksEntity extends Entity<TTasksState, "tasks:add" | "tasks:toggle"> {
  protected defineInitialState(): TTasksState {
    return { tasks: [] };
  }
}

/** The tasks depend on no other Feature. */
const tasksDependencies = {} as const satisfies TFeatureDependencies;
type TTasksDependencies = typeof tasksDependencies;
/** What a handler of the Feature receives. */
type TTasksContext = TFeatureContext<TTasksChannel, TasksEntity, TTasksDependencies>;

/** The tasks: adds, toggles, lists, counts. */
export class TasksFeature extends Feature<TasksEntity, TTasksChannel, "tasks", TTasksDependencies>
  implements TFeatureCallbacks<TTasksChannel, TasksEntity, TTasksDependencies>
{
  static readonly channel: TChannelToken<TTasksChannel, "tasks"> = {
    namespace: "tasks",
    events: ["changed"]
  };
  get dependencies() {
    return tasksDependencies;
  }
  protected get Entity() {
    return TasksEntity;
  }

  // Commands: each change of the list emits the number of tasks left.
  onAddCommand({ title }: { title: string }, context: TTasksContext): void {
    if (title === "") return;
    const id = `t${this.entity.state.tasks.length + 1}`;
    context.mutate("tasks:add", (draft) => {
      draft.tasks.push({ id, title, done: false });
    });
    context.emit("changed", { remaining: this.onRemainingQuery() });
  }

  onToggleCommand({ id }: { id: string }, context: TTasksContext): void {
    context.mutate("tasks:toggle", (draft) => {
      const task = draft.tasks.find((each) => each.id === id);
      if (task !== undefined) task.done = !task.done;
    });
    context.emit("changed", { remaining: this.onRemainingQuery() });
  }

  // Queries: read only, synchronous.
  onListQuery({ filter }: { filter: TFilter }): readonly TTask[] {
    const { tasks } = this.entity.state;
    return filter === "all" ? tasks : tasks.filter((task) => !task.done);
  }

  onRemainingQuery(): number {
    return this.entity.state.tasks.filter((task) => !task.done).length;
  }
}
```

## 2. N1 — `getUI` dans `onCreated` et les handlers

Le plus direct : la View lit l'état du domaine à sa création, dans `onCreated`, puis écoute l'Event
et écrit chaque changement. Dans les deux cas, elle écrit avec `getUI` : l'écriture est un effet
préparé, engagé après la validation de l'unité.

```typescript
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
```

### Points clés

- **`onCreated` donne la bonne valeur dès la création** ([ADR-47](../adr/ADR-47-creation-de-la-view.md)).
  Sans lui, le compteur afficherait le `0` du `markup` jusqu'au premier Event, même si le
  domaine a déjà des tâches : une View créée pendant la navigation serait fausse à sa naissance.
- Son contexte est celui d'un Event : `query`, pas de `trigger` (une création n'est pas un fait
  de l'utilisateur, D18).
- **`getUI` n'écrit que ce qui change.** Réécrire à la création le texte qu'un serveur a déjà
  rendu ne modifie rien : l'hydratation reste sans mutation.
- `getUI` ne s'utilise que dans `onCreated` et les handlers ; une clé sans élément dans la part
  est une erreur.
- **N1 ou N2 ?** Un texte, un attribut, une classe : N1. Une liste à clés, une branche, une
  structure qui se crée ou se retire : N2 ou N3.
- Le `markup` est du HTML **statique**, écrit à la création : il ne lit ni le
  domaine ni les paramètres de création. Dans Bonsai, « template » désigne toujours ce qui
  projette des données : `get templates()` et le `template` d'un binding.

## 3. N2 — un template écrit à la main

La View **déclare** une zone dans `get templates()` : la clé est une clé UI, et le binding dit
quel template la remplit, avec quelle Query, relancée par quels Events.

```typescript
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
```

### Anatomie d'un `TProjectionTemplate`

| Fonction | Appelée | Rôle |
| --- | --- | --- |
| `create(data)` | à la création de la View, en SPA | crée le contenu ; il est inséré dans l'élément de la clé |
| `setup(element)` | à la création, sur une part rendue par le serveur | adopte les nœuds existants, rend leurs références |
| `project(nodes, data)` | à chaque Event de `on` (et changement de `local`) | écrit seulement ce qui change |

### Les champs d'un binding (`bind<TContract>()`)

| Champ | Obligatoire | Rôle |
| --- | --- | --- |
| `template` | oui | le `TProjectionTemplate` qui remplit la zone |
| `query` | non | `"namespace:query"`, parmi les `queries` déclarées ; sans elle, le template est statique |
| `params` | avec `query` | une valeur, ou une fonction des paramètres de création de la View |
| `on` | avec `query` | les Events qui relancent la Query, parmi les `listens` déclarés ; **jamais vide** |
| `select` | non | dérivation de présentation **pure** du résultat (A4.d) ; le template reçoit sa valeur |

`bind<TContract>()` infère tout du contrat : une Query ou un Event non déclaré, des `params`
du mauvais type, ou un `select` dont le résultat ne convient pas au template ne compilent pas.

### Points clés

- `implements TViewCallbacks<TContract, typeof summaryTemplates>` dispense de handler les
  Events cités dans un `on` : le binding les traite. Les autres Events écoutés exigent un
  handler (I82).
- La Query est lue **à la création**, comme le fait `onCreated` en N1 ; le binding la relance
  ensuite de lui-même, sans handler.
- `project` garde ses écritures (`if (… !== text)`) : une projection sans changement n'écrit
  rien, ce qui rend aussi l'hydratation silencieuse.

## 4. N3 — un template Pug compilé

Pour une liste ou des branches, on écrit le template en Pug. Le compilateur
(`tools/pug-compiler`) en génère le `TProjectionTemplate` : `each` devient une
`ProjectionList` réconciliée par clé, `if` une `ProjectionSwitch`.

```pug
//- @data import("./guide.rendering.interface").TTaskListData

ul(data-ui="items")
  each task in tasks
    li(data-item-id=task.id data-state=task.state)
      button.toggle(type="button")= task.mark
      span.title= task.title
if empty
  p.empty Rien à faire.
```

```bash
pnpm pug tests/e2e/guide.rendering.task-list.template.pug   # écrit guide.rendering.task-list.template.ts
pnpm pug:check                                              # vérifie qu'aucun template généré n'est périmé
```

- `//- @data` déclare le type des données ; le code généré le vérifie en mode `strict`.
- Le nom exporté se déduit du fichier : `guide.rendering.task-list.template.pug` →
  `GuideRenderingTaskListTemplate`.
- `data-item-id` est la **clé** de la liste : un élément dont la clé reste est réécrit sur place,
  jamais recréé.

La View le lie comme au N2. Ici avec `bindLocal`, parce que le filtre affiché est un état de
présentation de la View, pas du domaine :

```typescript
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
```

### Points clés

- **`bindLocal`** : `local` nomme les clés de l'état local qui rejouent le binding ; `params` et
  `select` reçoivent l'état local. Changer de filtre relance la Query sans aucun Event.
- **L'élément cliqué d'une liste** s'identifie par capture : la clé `toggle` déclare
  `data: ["itemId"]`, et le fait porte la valeur `data-item-id` de l'élément qui contient le
  bouton (ADR-23). Le handler ne lit jamais le DOM.
- **`select`** prépare exactement le type du template (`TTaskListData`) : des valeurs
  d'affichage (`mark`, `state`), aucune logique métier.

## 5. Hydratation : adopter le HTML du serveur

Quand le HTML vient du serveur (rendu par la même Application, ou par un autre système
qui produit les mêmes parts `data-bonsai-part`), le client démarre avec l'état du domaine :

```typescript
app.start({ serverState: { tasks: { tasks: [{ id: "t1", title: "Arroser l'érable", done: false }] } } });
```

- Le noyau **adopte** les parts existantes au lieu de les recréer (H1).
- Chaque template appelle `setup` sur les nœuds rendus, puis projette : comme les données
  sont les mêmes, `project` n'écrit rien (H2 à H4). La gate le vérifie : **aucune mutation**
  du DOM au démarrage, et les nœuds de la liste sont les mêmes objets qu'avant.
- Les parts adoptées sont vivantes : un clic est admis et traité comme en SPA.
- En N1, `onCreated` réécrit les valeurs déjà rendues : `getUI` les compare et n'écrit rien.

## 6. Règles et pièges

| Règle | Pourquoi |
| --- | --- |
| Ne jamais appeler `project()` dans un handler pour une zone déclarée | le framework la projette ; deux écrivains divergeraient (5-rendu.md §2.2) |
| `on` n'est jamais vide quand il y a une `query` | une Query que rien ne relance figerait la zone ; pour des données statiques, citer l'Event qui les changerait |
| `select` est pure | elle s'exécute dans un effet de présentation ; pas d'écriture, pas de Command |
| Le `markup` statique ne lit pas les paramètres de création | `params` ne se lit que dans un handler ; ce qui en dépend passe par les `params` d'un binding |
| Un template ne remplit que la part de sa View | le contenu des slots appartient aux Views enfants (ADR-41) ; une branche qui retirerait un slot est refusée |
| La donnée de `select` a exactement le type du template | sinon TypeScript retombe sur une autre surcharge de `bind` et l'erreur ne désigne pas la propriété fautive : un littéral `"done"` inféré `string` suffit (`as const`) |

### Pour aller plus loin

- [5-rendu.md](../spec/5-rendu.md) : la projection DOM réactive, le compilateur Pug,
  `ProjectionList` et `ProjectionSwitch`, le contrat de rendu complet.
- [view.md §4.1](../spec/4-couche-concrete/view.md#41-rendu-déclaratif--get-templates) :
  `get templates()` dans la spécification de la View.
- [Guide des formulaires](FORMS-GUIDE.md) : l'état local et la capture des saisies.
- [view.md §4.2](../spec/4-couche-concrete/view.md#42-élément-rendu-par-un-autre-serveur--uielementsroot) :
  animer le HTML rendu par un autre serveur, avec `uiElements.root` à la place du `markup`
  (ADR-46).
