/**
 * Test — an interactive list: ProjectionList + delegation + captured item key
 * (strate 1c, lot 3, ADR-23)
 *
 * A click on a row's button is admitted by the View's part (one listener per
 * event type), carries the row key captured at admission (C.5), commands the
 * domain, and the Event re-runs the binding, which reconciles the list.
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
  ProjectionList,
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
import { beforeEach, describe, expect, it } from "@jest/globals";
import { resetDOM } from "../../helpers/dom-setup";
import { drive } from "../../helpers/drive";

type TTodo = { id: string; title: string };

class TodoEntity extends Entity<{ todos: TTodo[] }, "todo:removeItem" | "todo:reverseItems"> {
  protected defineInitialState() {
    return {
      todos: [{ id: "t1", title: "one" }, { id: "t2", title: "two" }, { id: "t3", title: "three" }]
    };
  }
}
type TTodoChannel = {
  commands: { remove: { id: string }; reverse: null };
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
  onReverseCommand(_payload: null, context: TFeatureContext<TTodoChannel, TodoEntity>): void {
    context.mutate("todo:reverseItems", (draft) => {
      draft.todos.reverse();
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
    triggers: ["remove", "reverse"] as const,
    queries: ["todos"] as const
  }
} satisfies TFeatureContract;
type TFeatures = typeof features;
const uiEvents = {
  list: ui<HTMLUListElement>()([]),
  remove: ui<HTMLButtonElement>()(["click"], { data: ["todoId", "missing"] }),
  reverse: ui<HTMLButtonElement>()(["click"])
} satisfies TUIContract;
type TUiEvents = typeof uiEvents;
const uiElements = {
  list: "[data-ui='list']",
  remove: ".remove",
  reverse: "[data-ui='reverse']"
} satisfies TUIElements<TUiEvents>;
type TContract = TViewContract<TFeatures, TUiEvents>;

type TRowNodes = { title: HTMLElement };
const row = (todo: TTodo): HTMLElement => {
  const item = document.createElement("li");
  item.setAttribute("data-todo-id", todo.id);
  item.innerHTML = `<span class="title">${todo.title}</span><button class="remove">x</button>`;
  return item;
};
const TodoListTemplate: TProjectionTemplate<readonly TTodo[], ProjectionList<TTodo, TRowNodes>> = {
  create: (todos) => {
    const list = document.createElement("ul");
    for (const todo of todos) list.append(row(todo));
    return list;
  },
  setup: (container) =>
    new ProjectionList<TTodo, TRowNodes>(container.querySelector("ul")!, {
      keyAttribute: "data-todo-id",
      key: (todo) => todo.id,
      create: row,
      setup: (element) => ({ title: element.querySelector(".title") as HTMLElement }),
      update: (nodes, todo) => {
        if (nodes.title.textContent !== todo.title) nodes.title.textContent = todo.title;
      }
    }),
  project: (list, todos) => list.reconcile(todos)
};

const templates = {
  list: bind<TContract>()({
    template: TodoListTemplate,
    query: "todo:todos",
    params: null,
    on: ["todo:itemsChanged"]
  })
} as const;
type TTemplates = typeof templates;

const facts: TFact<"todoId" | "missing">[] = [];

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
    return `<div data-ui="list"></div><button data-ui="reverse">⇅</button>`;
  }
  override get templates(): TViewTemplates<TContract> {
    return templates;
  }

  onRemoveClick(fact: TFact<"todoId" | "missing">, context: TFactContext<TContract>): void {
    facts.push(fact);
    if (fact.data.todoId !== null) context.trigger("todo:remove", { id: fact.data.todoId });
  }
  onReverseClick(_fact: TFact, context: TFactContext<TContract>): void {
    context.trigger("todo:reverse", null);
  }
}

const mount = (ViewClass: typeof TodoView = TodoView) => {
  const composerFeatures = {
    todo: { feature: TodoFeature, listens: [] as const, queries: [] as const }
  };
  type TComposerFeatures = typeof composerFeatures;
  const composerViews = { todo: ViewClass };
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

const ids = (): (string | null)[] =>
  Array.from(document.querySelectorAll("li[data-todo-id]")).map((element) =>
    element.getAttribute("data-todo-id")
  );
const removeButton = (id: string): HTMLElement =>
  document.querySelector(`[data-todo-id='${id}'] .remove`) as HTMLElement;

describe("Interactive list: ProjectionList + captured item key (ADR-23)", () => {
  beforeEach(() => {
    resetDOM();
    document.body.innerHTML = `<div id="main" data-todo-id="outside"></div>`;
    facts.length = 0;
  });

  it("C.5, I39 — the fact carries the key of the row, captured at admission; null for an absent attribute", () => {
    const driver = mount();
    removeButton("t2").click();
    expect(facts[0]).toEqual({
      type: "click",
      ui: "remove",
      data: { todoId: "t2", missing: null }
    });
    expect(Object.isFrozen(facts[0]!.data)).toBe(true);
    expect(ids()).toEqual(["t1", "t3"]);
    expect(driver.failures()).toEqual([]);
  });

  it("the captured value is detached: changing the attribute afterwards changes nothing", () => {
    mount();
    removeButton("t1").click();
    const fact = facts[0]!;
    document.querySelector("[data-todo-id='t2']")!.setAttribute("data-todo-id", "zz");
    expect(fact.data.todoId).toBe("t1");
  });

  it("reconciles in place: kept rows keep their element, a reversal moves them", () => {
    const driver = mount();
    const before = new Map(
      Array.from(document.querySelectorAll("li")).map((
        item
      ) => [item.getAttribute("data-todo-id"), item])
    );
    (document.querySelector("[data-ui='reverse']") as HTMLElement).click();
    expect(ids()).toEqual(["t3", "t2", "t1"]);
    for (const item of Array.from(document.querySelectorAll("li"))) {
      expect(item).toBe(before.get(item.getAttribute("data-todo-id")));
    }
    expect(driver.failures()).toEqual([]);
  });

  it("a carrier outside the part is not read: the value is null", () => {
    class Bare extends TodoView {
      override get markup() {
        return `<div data-ui="list"></div><button data-ui="reverse">⇅</button><button class="remove">x</button>`;
      }
    }
    mount(Bare);
    (document.querySelector("#main [data-bonsai-part] > .remove") as HTMLElement).click();
    expect(facts[0]!.data).toEqual({ todoId: null, missing: null });
  });

  describe("O2 — captures checked when the View is described", () => {
    const refused = (entries: TUIContract): BonsaiError | undefined => {
      class Bad extends TodoView {
        override get uiEvents() {
          return { ...uiEvents, ...entries } as typeof uiEvents;
        }
      }
      try {
        mount(Bad);
      } catch (error) {
        return ((error as { cause?: unknown }).cause ?? error) as BonsaiError;
      }
      return undefined;
    };

    it("DATA_WITHOUT_EVENT — a capture on a key that declares no event", () => {
      expect(refused({ list: ui<HTMLUListElement>()([], { data: ["todoId"] }) })!.code).toBe(
        "DATA_WITHOUT_EVENT"
      );
    });

    it.each(["todo-id", "TodoId", "item1", ""])("MALFORMED_DATA_NAME — %j", (name) => {
      expect(refused({ remove: ui<HTMLButtonElement>()(["click"], { data: [name] }) })!.code).toBe(
        "MALFORMED_DATA_NAME"
      );
    });
  });

  it("ui() keeps no empty option", () => {
    expect(ui<HTMLButtonElement>()(["click"], { data: [], cancelDefault: [] })).toEqual({
      events: ["click"]
    });
  });
});
