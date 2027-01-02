/**
 * Type tests — a compiled Pug template is typed by its `//- @data`
 * (strate 1c, lot 4, ADR-22, ADR-26)
 *
 * The compiler copies the declared type into the generated module and
 * TypeScript checks every expression of the template against it; `bind<TContract>()`
 * then checks that the output of `select` is that type.
 *
 * @jest-environment node
 */

import type { TFeatureContract } from "@bonsai/feature";
import { type TChannelToken } from "@bonsai/kernel";
import {
  bind,
  type TProjectionTemplate,
  type TUIContract,
  type TViewContract,
  ui
} from "@bonsai/view";
import { describe, it } from "@jest/globals";
import {
  TodoListTemplate,
  type TTodoListTemplateData
} from "../../fixtures/templates/todo-list.template";
import type { TTodo, TTodoListData } from "../../fixtures/templates/todo.types";

type TTodoChannel = {
  readonly commands: Record<string, never>;
  readonly events: { itemsChanged: null };
  readonly queries: {
    todos: { params: null; result: readonly TTodo[] };
    count: { params: null; result: number };
  };
};
class TodoFeature {
  static readonly channel: TChannelToken<TTodoChannel, "todo"> = { namespace: "todo" };
}
const features = {
  todo: {
    feature: TodoFeature,
    listens: ["itemsChanged"] as const,
    triggers: [] as const,
    queries: ["todos", "count"] as const
  }
} satisfies TFeatureContract;
type TFeatures = typeof features;
const uiEvents = { list: ui<HTMLElement>()([]) } satisfies TUIContract;
type TUiEvents = typeof uiEvents;
type TSlotContract = TViewContract<TFeatures, TUiEvents>;

// The exported data type is the declared one.
const _data: TTodoListTemplateData = { todos: [] } satisfies TTodoListData;
const _template: TProjectionTemplate<TTodoListData> = TodoListTemplate;

const _ok = bind<TSlotContract>()({
  template: TodoListTemplate,
  query: "todo:todos",
  params: null,
  on: ["todo:itemsChanged"],
  select: (todos) => ({ todos })
});

const _ko_shape = bind<TSlotContract>()({
  template: TodoListTemplate,
  query: "todo:todos",
  params: null,
  on: ["todo:itemsChanged"],
  // @ts-expect-error — the template reads { todos }, not the bare array
  select: (todos) => todos
});

// @ts-expect-error — without select, the result of todo:count (number) is not the data of the template
const _ko_query = bind<TSlotContract>()({
  template: TodoListTemplate,
  query: "todo:count",
  params: null,
  on: ["todo:itemsChanged"]
});

const _ko_item = bind<TSlotContract>()({
  template: TodoListTemplate,
  query: "todo:todos",
  params: null,
  on: ["todo:itemsChanged"],
  // @ts-expect-error — an item without `done`, read by the template
  select: (todos) => ({ todos: todos.map(({ id, title }) => ({ id, title })) })
});

describe("compiled template types (strate 1c, lot 4)", () => {
  it("compile-time checks only", () => {
    void [_data, _template, _ok, _ko_shape, _ko_query, _ko_item];
  });
});
