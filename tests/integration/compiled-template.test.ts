/**
 * Test — a View rendered by a compiled Pug template (strate 1c, lot 4, ADR-22)
 *
 * `todo-list.template.pug` is compiled by `pnpm pug` into the versioned
 * `todo-list.template.ts`. The View binds it to a declared Query (ADR-26):
 * the template is created with the View, re-projected after each Event of
 * `on`, its list reconciled by key and its conditional zone switched, while
 * a click on a row is admitted with the key of the row captured (ADR-23).
 *
 * @jest-environment jsdom
 */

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
import type { TChannelToken } from "@bonsai/kernel";
import {
  bind,
  type TFact,
  type TFactContext,
  type TUIContract,
  type TUIElements,
  type TViewCallbacks,
  type TViewContract,
  type TViewTemplates,
  ui,
  View
} from "@bonsai/view";
import { beforeEach, describe, expect, it } from "@jest/globals";
import { compilePug } from "@tools/pug-compiler/src/pug-compiler.compile";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { TodoListTemplate } from "../fixtures/templates/todo-list.template";
import type { TTodo } from "../fixtures/templates/todo.types";
import { resetDOM } from "../helpers/dom-setup";
import { drive } from "../helpers/drive";

const FIXTURE = join(__dirname, "../fixtures/templates/todo-list.template.pug");

class TodoEntity extends Entity<{ todos: TTodo[] }, "todo:removeItem" | "todo:toggleItem"> {
  protected defineInitialState() {
    return {
      todos: [
        { id: "t1", title: "one", done: false },
        { id: "t2", title: "two", done: true },
        { id: "t3", title: "three", done: false }
      ]
    };
  }
}
type TTodoChannel = {
  commands: { remove: { id: string }; toggle: { id: string } };
  events: { itemsChanged: null };
  queries: { todos: { params: null; result: readonly TTodo[] } };
};
const todoFeatureDependencies = {} as const satisfies TFeatureDependencies;

type TTodoFeatureDependencies = typeof todoFeatureDependencies;

class TodoFeature extends Feature<TodoEntity, TTodoChannel, "todo", TTodoFeatureDependencies>
  implements TFeatureCallbacks<TTodoChannel, TodoEntity, TTodoFeatureDependencies>
{
  static readonly channel: TChannelToken<TTodoChannel, "todo"> = {
    namespace: "todo",
    events: ["itemsChanged"]
  };
  get dependencies() {
    return todoFeatureDependencies;
  }
  protected get Entity() {
    return TodoEntity;
  }
  onRemoveCommand(
    payload: { id: string },
    context: TFeatureContext<TTodoChannel, TodoEntity>
  ): void {
    context.mutate("todo:removeItem", (draft) => {
      draft.todos = draft.todos.filter((todo) => todo.id !== payload.id);
    });
    context.emit("itemsChanged", null);
  }
  onToggleCommand(
    payload: { id: string },
    context: TFeatureContext<TTodoChannel, TodoEntity>
  ): void {
    context.mutate("todo:toggleItem", (draft) => {
      const todo = draft.todos.find((todo) => todo.id === payload.id);
      if (todo !== undefined) todo.done = !todo.done;
    });
    context.emit("itemsChanged", null);
  }
  onTodosQuery(): readonly TTodo[] {
    return this.entity.state.todos;
  }
}

const features = {
  todo: {
    feature: TodoFeature,
    listens: ["itemsChanged"] as const,
    triggers: ["remove", "toggle"] as const,
    queries: ["todos"] as const
  }
} satisfies TFeatureContract;
type TFeatures = typeof features;
const uiEvents = {
  list: ui<HTMLDivElement>()([]),
  remove: ui<HTMLButtonElement>()(["click"], { data: ["itemId"] }),
  title: ui<HTMLElement>()(["click"], { data: ["itemId"] })
} satisfies TUIContract;
type TUiEvents = typeof uiEvents;
const uiElements = {
  list: "[data-ui='list']",
  remove: ".remove",
  title: ".title"
} satisfies TUIElements<TUiEvents>;
type TContract = TViewContract<TFeatures, TUiEvents>;

const templates = {
  list: bind<TContract>()({
    template: TodoListTemplate,
    query: "todo:todos",
    params: null,
    on: ["todo:itemsChanged"],
    select: (todos) => ({ todos })
  })
} as const;
type TTemplates = typeof templates;

class TodoView extends View<TContract> implements TViewCallbacks<TContract, TTemplates> {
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
    return `<div data-ui="list"></div>`;
  }
  override get templates(): TViewTemplates<TContract> {
    return templates;
  }

  onRemoveClick(fact: TFact<"itemId">, context: TFactContext<TContract>): void {
    if (fact.data.itemId !== null) context.trigger("todo:remove", { id: fact.data.itemId });
  }
  onTitleClick(fact: TFact<"itemId">, context: TFactContext<TContract>): void {
    if (fact.data.itemId !== null) context.trigger("todo:toggle", { id: fact.data.itemId });
  }
}

const mount = () => {
  const composerFeatures = {
    todo: { feature: TodoFeature, listens: [] as const, queries: [] as const }
  };
  type TComposerFeatures = typeof composerFeatures;
  const composerViews = { todo: TodoView };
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
      return [{ view: "todo", key: "t" }];
    }
  }
  class Page extends Foundation {
    get composers() {
      return { main: { slot: "#main", composer: Host } } as const;
    }
  }
  return drive({ todo: TodoFeature }, { foundation: Page, document });
};

const rows = () =>
  Array.from(document.querySelectorAll("li")).map((item) =>
    `${item.getAttribute("data-item-id")}:${item.getAttribute("data-state")}:${
      item.querySelector("s") === null ? "" : "~"
    }${item.querySelector(".title")!.textContent}`
  );
const row = (id: string) => document.querySelector(`li[data-item-id='${id}']`) as HTMLElement;

describe("A View rendered by a compiled Pug template", () => {
  beforeEach(() => {
    resetDOM();
    document.body.innerHTML = `<div id="main"></div>`;
  });

  it("the versioned module is the compilation of the template (pnpm pug:check)", () => {
    const generated = compilePug(readFileSync(FIXTURE, "utf-8"), { filename: FIXTURE });
    expect(readFileSync(FIXTURE.replace(/\.pug$/, ".ts"), "utf-8")).toBe(generated);
  });

  it("creation projects the result of the Query through select", () => {
    const driver = mount();
    expect(rows()).toEqual(["t1:open:one", "t2:done:~two", "t3:open:three"]);
    expect(document.querySelector("ul")!.getAttribute("data-count")).toBe("3");
    expect(driver.failures()).toEqual([]);
  });

  it("an Event re-projects: the zone of the item switches, the other rows keep their nodes", () => {
    const driver = mount();
    const [firstRow, secondRow, thirdRow] = ["t1", "t2", "t3"].map(row);
    (row("t1").querySelector(".title") as HTMLElement).click();
    expect(rows()).toEqual(["t1:done:~one", "t2:done:~two", "t3:open:three"]);
    expect([row("t1"), row("t2"), row("t3")]).toEqual([firstRow, secondRow, thirdRow]);
    expect(driver.failures()).toEqual([]);
  });

  it("removing an item reconciles the list by key", () => {
    const driver = mount();
    const third = row("t3");
    (row("t2").querySelector(".remove") as HTMLElement).click();
    expect(rows()).toEqual(["t1:open:one", "t3:open:three"]);
    expect(row("t3")).toBe(third);
    expect(document.querySelector("ul")!.getAttribute("data-count")).toBe("2");
    expect(driver.failures()).toEqual([]);
  });
});
