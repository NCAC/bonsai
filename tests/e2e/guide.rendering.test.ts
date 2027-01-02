/**
 * Gate — the examples of the rendering guide run as it shows them
 * (docs/guides/RENDERING-GUIDE.md, ADR-22, ADR-26): `getUI` in `onCreated` and
 * the handlers (N1), a template written by hand (N2), a compiled Pug template
 * (N3), `bind` and `bindLocal`, and the adoption of a DOM rendered by the server
 * (ADR-39).
 *
 * @jest-environment jsdom
 */

import {
  Application,
  Composer,
  Foundation,
  type TComposeContext,
  type TComposerContract,
  type TComposition,
  type TViewClass
} from "@bonsai/core";
import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { resetDOM } from "../helpers/dom-setup";
import { TasksFeature } from "./guide.rendering.domain";
import { RemainingView, SummaryView, TaskListView } from "./guide.rendering.interface";

/** A Composer that always shows one View. */
function single(ViewClass: TViewClass) {
  const views = { only: ViewClass };
  type TViews = typeof views;
  return class Single extends Composer<TComposerContract<{}, TViews>> {
    get features() {
      return {};
    }
    get views() {
      return views;
    }
    resolve(_context: TComposeContext<TComposerContract<{}, TViews>>) {
      return [{ view: "only", key: "only" }] as TComposition<TComposerContract<{}, TViews>>;
    }
  };
}

/** The page: one slot per level of the guide. */
class Page extends Foundation {
  get composers() {
    return {
      remaining: { slot: "#remaining", composer: single(RemainingView) },
      summary: { slot: "#summary", composer: single(SummaryView) },
      list: { slot: "#list", composer: single(TaskListView) }
    } as const;
  }
}

/** The HTML of the page before any View. */
const SHELL = `<div id="remaining"></div><div id="summary"></div><div id="list"></div>`;

// ─── Test harness: start an Application, drive the DOM ─────────────────────
let app: Application | null = null;
const start = (serverState?: Record<string, unknown>): Application => {
  app = new Application({
    features: { tasks: TasksFeature },
    foundation: Page,
    document,
    onTrace: null
  });
  app.start(serverState === undefined ? {} : { serverState });
  return app;
};
const $ = <TElement extends Element>(selector: string): TElement =>
  document.querySelector(selector) as unknown as TElement;
const text = (selector: string): string => $(selector).textContent ?? "";
const titles = (): string[] =>
  Array.from(document.querySelectorAll("#list li .title"), (each) => each.textContent ?? "");
const click = (selector: string): void => {
  $<HTMLElement>(selector).dispatchEvent(new MouseEvent("click", { bubbles: true }));
};
const add = (title: string): void => {
  const field = $<HTMLInputElement>("#list input[name='title']");
  field.value = title;
  field.dispatchEvent(new Event("input", { bubbles: true }));
  $("#list form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
};

beforeEach(() => {
  resetDOM();
  document.body.innerHTML = SHELL;
});
afterEach(() => {
  app?.stop();
  app = null;
});

describe("Rendering guide — N1: getUI in onCreated and the handlers", () => {
  it("onCreated writes the state of the domain at creation; then the handler writes", () => {
    start({ tasks: { tasks: [{ id: "t1", title: "Arroser l'érable", done: false }] } });
    // Without waiting for an Event: the markup said 0, the domain says 1.
    expect(text("#remaining [data-ui='count']")).toBe("1");
    add("Tailler le genévrier");
    expect(text("#remaining [data-ui='count']")).toBe("2");
  });
});

describe("Rendering guide — N2: a template written by hand", () => {
  it("the Query is read at creation, then run again by the Events of `on`", () => {
    start();
    expect(text("#summary [data-ui='summary']")).toBe("0 à faire");
    add("Tailler le genévrier");
    add("Rempoter le ficus");
    expect(text("#summary [data-ui='summary']")).toBe("2 à faire");
  });
});

describe("Rendering guide — N3: a compiled Pug template", () => {
  it("the list follows the domain; `if` shows the empty state", () => {
    start();
    expect(text("#list .empty")).toBe("Rien à faire.");
    add("Arroser l'érable");
    add("Tailler le genévrier");
    expect(titles()).toEqual(["Arroser l'érable", "Tailler le genévrier"]);
    expect($("#list .empty")).toBeNull();
  });

  it("each item is reconciled by its key: a change rewrites the same node", () => {
    start();
    add("Arroser l'érable");
    add("Tailler le genévrier");
    const second = $("#list li[data-item-id='t2']");
    click("#list li[data-item-id='t2'] button.toggle");
    expect($("#list li[data-item-id='t2']")).toBe(second);
    expect(second.getAttribute("data-state")).toBe("done");
    expect(text("#list li[data-item-id='t2'] .toggle")).toBe("✓");
    expect(text("#summary [data-ui='summary']")).toBe("1 à faire");
  });

  it("bindLocal runs the binding again when the local state changes, without an Event", () => {
    start();
    add("Arroser l'érable");
    add("Tailler le genévrier");
    click("#list li[data-item-id='t1'] button.toggle");
    click("#list button[data-filter='open']");
    expect(titles()).toEqual(["Tailler le genévrier"]);
    click("#list button[data-filter='all']");
    expect(titles()).toEqual(["Arroser l'érable", "Tailler le genévrier"]);
  });
});

describe("Rendering guide — hydration: adopting the DOM of the server", () => {
  it("the client adopts the rendered parts without rewriting a single node", () => {
    // "The server": the same Application renders the page, then stops.
    start({ tasks: { tasks: [{ id: "t1", title: "Arroser l'érable", done: false }] } });
    const serverHtml = document.body.innerHTML;
    app!.stop();
    app = null;
    document.body.innerHTML = serverHtml;

    const before = $("#list li[data-item-id='t1']");
    const mutations: MutationRecord[] = [];
    const observer = new MutationObserver((records) => mutations.push(...records));
    observer.observe(document.body, { subtree: true, childList: true, characterData: true });
    start({ tasks: { tasks: [{ id: "t1", title: "Arroser l'érable", done: false }] } });
    observer.disconnect();
    mutations.push(...observer.takeRecords());

    expect(mutations).toEqual([]);
    expect($("#list li[data-item-id='t1']")).toBe(before);
    expect(text("#summary [data-ui='summary']")).toBe("1 à faire");
    // The adopted parts are alive.
    click("#list li[data-item-id='t1'] button.toggle");
    expect(text("#summary [data-ui='summary']")).toBe("0 à faire");
  });
});

describe("Rendering guide — the guide shows the code of this gate", () => {
  /** The sections of a file, each one opened by a `// ─── Title ───` line. */
  const sections = (file: string): string[] =>
    readFileSync(join(__dirname, file), "utf8")
      .split(/\n\/\/ ─── .+? ─+\n/)
      .slice(1)
      .map((section) => section.trim());
  /** Whitespace-insensitive: the formatter lays out arguments differently in Markdown. */
  const code = (source: string): string => source.replace(/\s+/g, "");
  const guide = code(
    readFileSync(join(__dirname, "../../docs/guides/RENDERING-GUIDE.md"), "utf8")
  );

  it("each section of the interface and of the domain appears in the guide", () => {
    for (const file of ["guide.rendering.interface.ts", "guide.rendering.domain.ts"]) {
      for (const section of sections(file)) {
        expect(guide).toContain(code(section));
      }
    }
  });

  it("the Pug template appears in the guide", () => {
    const pug = readFileSync(join(__dirname, "guide.rendering.task-list.template.pug"), "utf8");
    expect(guide).toContain(code(pug));
  });
});
