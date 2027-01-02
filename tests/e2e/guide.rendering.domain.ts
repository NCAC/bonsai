/**
 * Gate of the rendering guide — the domain (docs/guides/RENDERING-GUIDE.md): a
 * list of tasks, its Feature and its Channel. The section opened by `// ───`
 * appears as it is in the guide.
 */

import {
  Entity,
  Feature,
  type TChannelToken,
  type TFeatureCallbacks,
  type TFeatureContext,
  type TFeatureDependencies
} from "@bonsai/core";

// ─── The domain: the tasks ─────────────────────────────────────────────────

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
