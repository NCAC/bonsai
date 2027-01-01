/**
 * Gate — les exemples du guide du rendu s'exécutent tels qu'il les montre
 * (docs/guides/RENDERING-GUIDE.md, ADR-22, ADR-26) : `getUI` dans un handler
 * (N1), template écrit à la main (N2), template Pug compilé (N3), `bind` et
 * `bindLocal`, et l'adoption d'un DOM rendu par le serveur (ADR-39).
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
  return class Single extends Composer<TComposerContract<{}, typeof views>> {
    get features() {
      return {};
    }
    get views() {
      return views;
    }
    resolve(_context: TComposeContext<TComposerContract<{}, typeof views>>) {
      return [{ view: "only", key: "only" }] as TComposition<TComposerContract<{}, typeof views>>;
    }
  };
}

class Page extends Foundation {
  get composers() {
    return {
      remaining: { slot: "#remaining", composer: single(RemainingView) },
      summary: { slot: "#summary", composer: single(SummaryView) },
      list: { slot: "#list", composer: single(TaskListView) }
    } as const;
  }
}

const SHELL = `<div id="remaining"></div><div id="summary"></div><div id="list"></div>`;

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

describe("Guide du rendu — N1 : getUI dans onCreated et les handlers", () => {
  it("onCreated écrit l'état du domaine à la création ; ensuite le handler écrit", () => {
    start({ tasks: { tasks: [{ id: "t1", title: "Arroser l'érable", done: false }] } });
    // Sans attendre un Event : le markup disait 0, le domaine dit 1.
    expect(text("#remaining [data-ui='count']")).toBe("1");
    add("Tailler le genévrier");
    expect(text("#remaining [data-ui='count']")).toBe("2");
  });
});

describe("Guide du rendu — N2 : un template écrit à la main", () => {
  it("la Query est lue à la création, puis relancée par les Events de `on`", () => {
    start();
    expect(text("#summary [data-ui='summary']")).toBe("0 à faire");
    add("Tailler le genévrier");
    add("Rempoter le ficus");
    expect(text("#summary [data-ui='summary']")).toBe("2 à faire");
  });
});

describe("Guide du rendu — N3 : un template Pug compilé", () => {
  it("la liste suit le domaine ; `if` montre l'état vide", () => {
    start();
    expect(text("#list .empty")).toBe("Rien à faire.");
    add("Arroser l'érable");
    add("Tailler le genévrier");
    expect(titles()).toEqual(["Arroser l'érable", "Tailler le genévrier"]);
    expect($("#list .empty")).toBeNull();
  });

  it("chaque élément est réconcilié par sa clé : un changement réécrit le même nœud", () => {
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

  it("bindLocal rejoue le binding quand l'état local change, sans Event", () => {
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

describe("Guide du rendu — hydratation : adopter le DOM du serveur", () => {
  it("le client adopte les parts rendues sans réécrire un seul nœud", () => {
    // « Le serveur » : la même Application rend la page, puis s'arrête.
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
    // Les parts adoptées sont vivantes.
    click("#list li[data-item-id='t1'] button.toggle");
    expect(text("#summary [data-ui='summary']")).toBe("0 à faire");
  });
});

describe("Guide du rendu — le guide montre le code de cette gate", () => {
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

  it("chaque section de l'interface et du domaine figure dans le guide", () => {
    for (const file of ["guide.rendering.interface.ts", "guide.rendering.domain.ts"]) {
      for (const section of sections(file)) {
        expect(guide).toContain(code(section));
      }
    }
  });

  it("le template Pug figure dans le guide", () => {
    const pug = readFileSync(join(__dirname, "guide.rendering.task-list.template.pug"), "utf8");
    expect(guide).toContain(code(pug));
  });
});
