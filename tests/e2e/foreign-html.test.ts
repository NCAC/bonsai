/**
 * Gate of ADR-46 — Bonsai animates regions of a page that another server
 * rendered, without any attribute of Bonsai in that HTML:
 *
 *   - each View adopts the element that `uiElements.root` and the `root` of its
 *     entry designate, in the slot; the HTML is not modified (zero mutation);
 *   - several instances of the same View live in a slot, one per element;
 *   - the facts, `getUI` and the destruction act on the adopted element;
 *   - what is ambiguous or contradictory is refused.
 *
 * @jest-environment jsdom
 */

import {
  Application,
  Behavior,
  Composer,
  Foundation,
  type TComposeContext,
  type TComposerContract,
  type TComposition,
  type TFact,
  type TViewClass,
  type TViewContract,
  ui,
  View
} from "@bonsai/core";
import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import { resetDOM } from "../helpers/dom-setup";
import { FieldsFeature, type TField } from "./foreign-html.domain";
import { FieldsComposer, MediaFieldView, TextFieldView } from "./foreign-html.interface";
type TApplicationClass = typeof Application;

/** The HTML of another server: no attribute of Bonsai. */
const SERVER_HTML = `
<form class="EditForm" id="fields">
  <div class="TextField" data-field-id="title">
    <label>Titre</label><input class="TextField-input" value="Bonsai"><span class="TextField-count">6</span>
    <button class="TextField-remove" type="button">Retirer</button>
  </div>
  <figure class="MediaField" data-field-id="cover"><img src="cover.png" alt=""></figure>
  <div class="TextField" data-field-id="summary">
    <label>Résumé</label><input class="TextField-input" value=""><span class="TextField-count">0</span>
    <button class="TextField-remove" type="button">Retirer</button>
  </div>
  <p class="EditForm-help">Aide rendue par le serveur.</p>
</form>`;

/** The state of the domain that matches the HTML of the server. */
const FIELDS: readonly TField[] = [
  { id: "title", type: "text", value: "Bonsai" },
  { id: "cover", type: "media", value: "cover.png" },
  { id: "summary", type: "text", value: "" }
];

/** A Foundation whose slot `#fields` holds the given Composer. */
const pageWith = (composer: abstract new () => Composer<any>) =>
  class Page extends Foundation {
    get composers() {
      return { fields: { slot: "#fields", composer } } as const;
    }
  };

/** The trace entries, to collect the failures. */
type TTrace = NonNullable<ConstructorParameters<TApplicationClass>[0]>["onTrace"];
type TTraceEntry = Parameters<NonNullable<TTrace>>[0];

// ─── Test harness: start an Application, collect its failures, drive the DOM ─
let app: Application | null = null;
let failures: string[] = [];
const start = (composer: abstract new () => Composer<any> = FieldsComposer): Application => {
  app = new Application({
    features: { fields: FieldsFeature },
    foundation: pageWith(composer),
    document,
    onTrace: (entry: TTraceEntry) => {
      if (entry.type === "unit-failed") failures.push(String(entry.error));
      if (entry.type === "effects") {
        for (const line of entry.report) {
          if (line.outcome === "failed") failures.push(String(line.error));
        }
      }
    }
  });
  app.start({ serverState: { fields: { fields: FIELDS } } });
  return app;
};
/** The error that made the startup fail (§2.5). */
const startupCause = (composer: abstract new () => Composer<any>): string => {
  try {
    start(composer);
  } catch (error) {
    return String((error as Error).cause);
  }
  throw new Error("the startup did not fail");
};
const $ = <TElement extends Element>(selector: string): TElement =>
  document.querySelector(selector) as unknown as TElement;
const type = (selector: string, value: string): void => {
  const input = $<HTMLInputElement>(selector);
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
};

beforeEach(() => {
  resetDOM();
  document.body.innerHTML = SERVER_HTML;
  failures = [];
});
afterEach(() => {
  app?.stop();
  app = null;
});

describe("Gate ADR-46 — HTML rendered by another server", () => {
  it("adopts each field without modifying the HTML: no attribute, no node, no text", () => {
    const before = Array.from(document.querySelectorAll("#fields *"));
    const observer = new MutationObserver(() => undefined);
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      characterData: true
    });
    start();
    const mutations = observer.takeRecords();
    observer.disconnect();
    expect(failures).toEqual([]);
    expect(mutations).toEqual([]);
    expect(Array.from(document.querySelectorAll("#fields *"))).toEqual(before);
    expect(document.querySelector("[data-bonsai-part]")).toBeNull();
  });

  it("each instance of the same View animates its own element", () => {
    start();
    type("[data-field-id='summary'] input", "Un framework");
    expect($("[data-field-id='summary'] .TextField-count").textContent).toBe("12");
    expect($("[data-field-id='title'] .TextField-count").textContent).toBe("6");
    type("[data-field-id='title'] input", "Bonsaï 1.0");
    expect($("[data-field-id='title'] .TextField-count").textContent).toBe("10");
    expect(failures).toEqual([]);
  });

  it("root designates the adopted element: a click anywhere in the field, getUI(\"root\") writes on it", () => {
    start();
    $<HTMLElement>("[data-field-id='title'] label").click();
    expect($("[data-field-id='title']").getAttribute("data-state")).toBe("active");
    expect($("[data-field-id='summary']").hasAttribute("data-state")).toBe(false);
  });

  it("a field removed from the domain takes its element away; the others and the HTML of the server stay", () => {
    start();
    $<HTMLElement>("[data-field-id='title'] .TextField-remove").click();
    expect(document.querySelector("[data-field-id='title']")).toBeNull();
    expect($("[data-field-id='cover']")).not.toBeNull();
    expect($(".EditForm-help").textContent).toBe("Aide rendue par le serveur.");
    type("[data-field-id='summary'] input", "ok");
    expect($("[data-field-id='summary'] .TextField-count").textContent).toBe("2");
  });

  it("a View alone in its slot needs only its own selector", () => {
    start(composing({ media: MediaFieldView }, () => [
      { view: "media", key: "cover", params: { fieldId: "cover" } }
    ]));
    expect(failures).toEqual([]);
    expect(document.querySelectorAll("#fields .MediaField")).toHaveLength(1);
  });

  it("an element the server did not render: ROOT_ELEMENT_NOT_FOUND, the View does not exist", () => {
    $("[data-field-id='summary']").remove();
    start();
    expect(failures).toEqual([
      expect.stringMatching(
        /ROOT_ELEMENT_NOT_FOUND.*root "\.TextField \+ \[data-field-id="summary"\]" of "summary" matches 0 free elements/
      )
    ]);
    type("[data-field-id='title'] input", "ok");
    expect($("[data-field-id='title'] .TextField-count").textContent).toBe("2");
  });
});

// ─── What is refused ───────────────────────────────────────────────────────

/** A Composer that always composes the same list of entries. */
type TCatalogue = Readonly<Record<string, TViewClass>>;
/** The contract of a Composer over any catalogue of Views. */
type TFixedContract = TComposerContract<{}, TCatalogue>;

function composing(views: TCatalogue, entries: () => readonly object[]) {
  return class Fixed extends Composer<TFixedContract> {
    get features() {
      return {};
    }
    get views() {
      return views;
    }
    resolve(_context: TComposeContext<TFixedContract>) {
      return entries() as TComposition<TFixedContract>;
    }
  };
}

/** A View without a root, for the refusals. */
class PlainView extends View<TViewContract<{}, {}>> {
  get features() {
    return {};
  }
  get uiEvents() {
    return {};
  }
  get uiElements() {
    return {};
  }
}

describe("Gate ADR-46 — refusals", () => {
  it("a View with a root composed twice without a root in its entries: AMBIGUOUS_ROOT", () => {
    expect(
      startupCause(composing({ text: TextFieldView }, () => [
        { view: "text", key: "a", params: { fieldId: "title" } },
        { view: "text", key: "b", params: { fieldId: "summary" } }
      ]))
    ).toMatch(/AMBIGUOUS_ROOT.*View "text" is composed 2 times/);
  });

  it("a root in an entry for a View that declares none: INVALID_ROOT", () => {
    expect(
      startupCause(
        composing({ plain: PlainView }, () => [{ view: "plain", key: "p", root: ".TextField" }])
      )
    ).toMatch(/INVALID_ROOT.*entry "p" .* gives a root to View "plain"/);
  });

  it("two entries that designate the same element: the second finds no free element", () => {
    start(composing({ text: TextFieldView }, () => [
      { view: "text", key: "a", params: { fieldId: "title" }, root: "[data-field-id='title']" },
      { view: "text", key: "b", params: { fieldId: "title" }, root: "[data-field-id='title']" }
    ]));
    expect(failures).toEqual([
      expect.stringMatching(/ROOT_ELEMENT_NOT_FOUND.*of "b" matches 0 free/)
    ]);
  });

  it("markup and uiElements.root together: INVALID_ROOT", () => {
    class Both extends View<TViewContract<{}, {}>> {
      get features() {
        return {};
      }
      get uiEvents() {
        return {};
      }
      get uiElements() {
        return { root: ".TextField" };
      }
      override get markup() {
        return "<p></p>";
      }
    }
    expect(startupCause(composing({ both: Both }, () => [{ view: "both", key: "b" }])))
      .toMatch(/INVALID_ROOT.*Both declares both markup and uiElements\.root/);
  });

  it("a Behavior that gives root a selector: INVALID_ROOT", () => {
    class Selecting extends Behavior<TViewContract<{}, {}>> {
      get features() {
        return {};
      }
      get uiEvents() {
        return {};
      }
      get uiElements() {
        return { root: ".TextField" };
      }
    }
    class WithBehavior extends PlainView {
      override get behaviors() {
        return [Selecting];
      }
    }
    expect(startupCause(composing({ view: WithBehavior }, () => [{ view: "view", key: "v" }])))
      .toMatch(/INVALID_ROOT.*Behavior Selecting of WithBehavior gives root a selector/);
  });
});

// ─── root without a selector, and reconciliation ───────────────────────────

describe("Gate ADR-46 — root without a selector, reconciliation", () => {
  it("without a selector, root designates the element Bonsai created: its facts, its value, getUI", () => {
    const seen: string[] = [];
    const rootUi = { root: ui<HTMLInputElement>()(["input"], { capture: ["value"] }) };
    type TRootUi = typeof rootUi;
    class Created extends View<TViewContract<{}, TRootUi>> {
      get features() {
        return {};
      }
      get uiEvents() {
        return rootUi;
      }
      get uiElements() {
        return {};
      }
      onRootInput(fact: TFact<never, "value">): void {
        seen.push(fact.ui ?? "", fact.value);
        this.getUI("root").text("vu");
      }
    }
    document.body.innerHTML = `<div id="fields"></div>`;
    start(composing({ created: Created }, () => [{ view: "created", key: "c" }]));
    const part = $<HTMLElement>("[data-bonsai-part='c']");
    Object.defineProperty(
      part,
      "value",
      { value: "saisi" }
    );
    part.dispatchEvent(new Event("input", { bubbles: true }));
    expect(seen).toEqual(["root", "saisi"]);
    expect(part.textContent).toBe("vu");
  });

  it("a root of an entry that changes recreates the instance on its new element; unchanged, it stays", () => {
    let target = "title";
    const views = { text: TextFieldView };
    type TViews = typeof views;
    const composerFeatures = {
      fields: { feature: FieldsFeature, listens: ["changed"], queries: [] }
    } as const;
    type TComposerFeatures = typeof composerFeatures;
    type TContract = TComposerContract<TComposerFeatures, TViews>;
    class Moving extends Composer<TContract> {
      get features() {
        return composerFeatures;
      }
      get views() {
        return views;
      }
      resolve(_context: TComposeContext<TContract>): TComposition<TContract> {
        return [{
          view: "text",
          key: "moving",
          params: { fieldId: "title" },
          root: `[data-field-id='${target}']`
        }];
      }
    }
    start(Moving);
    $<HTMLElement>("[data-field-id='title'] label").click();
    type("[data-field-id='title'] input", "abc");
    // The same root: the instance stays, and so does its element.
    expect($("[data-field-id='title']").getAttribute("data-state")).toBe("active");
    target = "summary";
    type("[data-field-id='title'] input", "abcd");
    // A new root: the former instance leaves with its element, the new one adopts its own.
    expect(document.querySelector("[data-field-id='title']")).toBeNull();
    $<HTMLElement>("[data-field-id='summary'] label").click();
    expect($("[data-field-id='summary']").getAttribute("data-state")).toBe("active");
    expect(failures).toEqual([]);
  });

  it("G7 — a View that fails at its creation cancels the recomposition: the instance keeps its element", () => {
    let broken = false;
    const brokenUi = { fields: ui<HTMLElement>()(["click"]) };
    type TBrokenUi = typeof brokenUi;
    // Its slot key is also a UI key: its initialization fails (D13).
    class Broken extends View<TViewContract<{}, TBrokenUi>> {
      get features() {
        return {};
      }
      get uiEvents() {
        return brokenUi;
      }
      get uiElements() {
        return { fields: ".fields" };
      }
      override get markup() {
        return `<div class="fields"></div>`;
      }
      override get composers() {
        return { fields: { slot: ".fields", composer: FieldsComposer } };
      }
      onFieldsClick(): void {}
    }
    const views = { text: TextFieldView, broken: Broken };
    type TViews = typeof views;
    const composerFeatures = {
      fields: { feature: FieldsFeature, listens: ["changed"], queries: [] }
    } as const;
    type TComposerFeatures = typeof composerFeatures;
    type TContract = TComposerContract<TComposerFeatures, TViews>;
    class Switching extends Composer<TContract> {
      get features() {
        return composerFeatures;
      }
      get views() {
        return views;
      }
      resolve(_context: TComposeContext<TContract>): TComposition<TContract> {
        return broken
          ? [{ view: "broken", key: "broken" }]
          : [{
            view: "text",
            key: "title",
            params: { fieldId: "title" },
            root: "[data-field-id='title']"
          }];
      }
    }
    start(Switching);
    broken = true;
    type("[data-field-id='title'] input", "x");
    expect(failures).toEqual([expect.stringMatching(/SLOT_KEY_COLLISION/)]);
    // The recomposition is cancelled: the field keeps its instance, which still responds.
    $<HTMLElement>("[data-field-id='title'] label").click();
    expect($("[data-field-id='title']").getAttribute("data-state")).toBe("active");
  });
});
