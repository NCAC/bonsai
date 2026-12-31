/**
 * Gate du guide du rendu — le domaine (docs/guides/RENDERING-GUIDE.md) : une
 * liste de tâches, sa Feature et son Channel. Les sections marquées `// ───`
 * figurent telles quelles dans le guide.
 */

import {
  Entity,
  Feature,
  type TChannelToken,
  type TFeatureCallbacks,
  type TFeatureContext,
  type TFeatureDependencies
} from "@bonsai/core";

// ─── Domaine : les tâches ───────────────────────────────────────────────────

export type TTask = { readonly id: string; readonly title: string; readonly done: boolean };
export type TFilter = "all" | "open";

export type TTasksChannel = {
  commands: { add: { title: string }; toggle: { id: string } };
  events: { changed: { remaining: number } };
  queries: {
    list: { params: { filter: TFilter }; result: readonly TTask[] };
    remaining: { params: null; result: number };
  };
};

type TTasksState = { tasks: TTask[] };

export class TasksEntity extends Entity<TTasksState, "tasks:add" | "tasks:toggle"> {
  protected defineInitialState(): TTasksState {
    return { tasks: [] };
  }
}

const tasksDependencies = {} as const satisfies TFeatureDependencies;
type TTasksContext = TFeatureContext<TTasksChannel, TasksEntity, typeof tasksDependencies>;

export class TasksFeature
  extends Feature<TasksEntity, TTasksChannel, "tasks", typeof tasksDependencies>
  implements TFeatureCallbacks<TTasksChannel, TasksEntity, typeof tasksDependencies>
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

  onListQuery({ filter }: { filter: TFilter }): readonly TTask[] {
    const { tasks } = this.entity.state;
    return filter === "all" ? tasks : tasks.filter((task) => !task.done);
  }

  onRemainingQuery(): number {
    return this.entity.state.tasks.filter((task) => !task.done).length;
  }
}
