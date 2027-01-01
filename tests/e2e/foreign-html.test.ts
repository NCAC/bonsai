/**
 * Gate de l'ADR-46 — Bonsai anime des régions d'une page qu'un autre serveur a
 * rendue, sans aucun attribut propre à Bonsai dans ce HTML :
 *
 *   - chaque View adopte l'élément que désignent `uiElements.root` et le `root`
 *     de son entrée, dans le slot ; le HTML n'est pas modifié (zéro mutation) ;
 *   - plusieurs instances d'une même View vivent dans un slot, une par élément ;
 *   - les faits, `getUI` et la destruction agissent sur l'élément adopté ;
 *   - ce qui est ambigu ou contradictoire est refusé.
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

/** Le HTML d'un autre serveur : aucun attribut de Bonsai. */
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

const FIELDS: readonly TField[] = [
  { id: "title", type: "text", value: "Bonsai" },
  { id: "cover", type: "media", value: "cover.png" },
  { id: "summary", type: "text", value: "" }
];

const pageWith = (composer: abstract new () => Composer<any>) =>
  class Page extends Foundation {
    get composers() {
      return { fields: { slot: "#fields", composer } } as const;
    }
  };

type TTrace = NonNullable<ConstructorParameters<typeof Application>[0]>["onTrace"];
type TTraceEntry = Parameters<NonNullable<TTrace>>[0];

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
/** L'erreur qui a fait échouer le démarrage (§2.5). */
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

describe("Gate ADR-46 — un HTML rendu par un autre serveur", () => {
  it("adopte chaque champ sans modifier le HTML : ni attribut, ni nœud, ni texte", () => {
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

  it("chaque instance d'une même View anime son propre élément", () => {
    start();
    type("[data-field-id='summary'] input", "Un framework");
    expect($("[data-field-id='summary'] .TextField-count").textContent).toBe("12");
    expect($("[data-field-id='title'] .TextField-count").textContent).toBe("6");
    type("[data-field-id='title'] input", "Bonsaï 1.0");
    expect($("[data-field-id='title'] .TextField-count").textContent).toBe("10");
    expect(failures).toEqual([]);
  });

  it("root désigne l'élément adopté : un clic n'importe où dans le champ, getUI(\"root\") y écrit", () => {
    start();
    $<HTMLElement>("[data-field-id='title'] label").click();
    expect($("[data-field-id='title']").getAttribute("data-state")).toBe("active");
    expect($("[data-field-id='summary']").hasAttribute("data-state")).toBe(false);
  });

  it("un champ retiré du domaine emporte son élément ; les autres et le HTML du serveur restent", () => {
    start();
    $<HTMLElement>("[data-field-id='title'] .TextField-remove").click();
    expect(document.querySelector("[data-field-id='title']")).toBeNull();
    expect($("[data-field-id='cover']")).not.toBeNull();
    expect($(".EditForm-help").textContent).toBe("Aide rendue par le serveur.");
    type("[data-field-id='summary'] input", "ok");
    expect($("[data-field-id='summary'] .TextField-count").textContent).toBe("2");
  });

  it("une View unique dans son slot n'a besoin que de son propre sélecteur", () => {
    start(composing({ media: MediaFieldView }, () => [
      { view: "media", key: "cover", params: { fieldId: "cover" } }
    ]));
    expect(failures).toEqual([]);
    expect(document.querySelectorAll("#fields .MediaField")).toHaveLength(1);
  });

  it("un élément que le serveur n'a pas rendu : ROOT_ELEMENT_NOT_FOUND, la View n'existe pas", () => {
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

// ─── Ce qui est refusé ──────────────────────────────────────────────────────

/** Un Composer qui compose toujours la même liste d'entrées. */
function composing(views: Readonly<Record<string, TViewClass>>, entries: () => readonly object[]) {
  return class Fixed extends Composer<TComposerContract<{}, typeof views>> {
    get features() {
      return {};
    }
    get views() {
      return views;
    }
    resolve(_context: TComposeContext<TComposerContract<{}, typeof views>>) {
      return entries() as TComposition<TComposerContract<{}, typeof views>>;
    }
  };
}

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

describe("Gate ADR-46 — refus", () => {
  it("une View à root composée deux fois sans root d'entrée : AMBIGUOUS_ROOT", () => {
    expect(
      startupCause(composing({ text: TextFieldView }, () => [
        { view: "text", key: "a", params: { fieldId: "title" } },
        { view: "text", key: "b", params: { fieldId: "summary" } }
      ]))
    ).toMatch(/AMBIGUOUS_ROOT.*View "text" is composed 2 times/);
  });

  it("un root d'entrée pour une View qui n'en déclare pas : INVALID_ROOT", () => {
    expect(
      startupCause(
        composing({ plain: PlainView }, () => [{ view: "plain", key: "p", root: ".TextField" }])
      )
    ).toMatch(/INVALID_ROOT.*entry "p" .* gives a root to View "plain"/);
  });

  it("deux entrées qui désignent le même élément : la seconde ne trouve pas d'élément libre", () => {
    start(composing({ text: TextFieldView }, () => [
      { view: "text", key: "a", params: { fieldId: "title" }, root: "[data-field-id='title']" },
      { view: "text", key: "b", params: { fieldId: "title" }, root: "[data-field-id='title']" }
    ]));
    expect(failures).toEqual([
      expect.stringMatching(/ROOT_ELEMENT_NOT_FOUND.*of "b" matches 0 free/)
    ]);
  });

  it("markup et uiElements.root ensemble : INVALID_ROOT", () => {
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

  it("un Behavior qui donne un sélecteur à root : INVALID_ROOT", () => {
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

// ─── root sans sélecteur, et réconciliation ─────────────────────────────────

describe("Gate ADR-46 — root sans sélecteur, réconciliation", () => {
  it("sans sélecteur, root désigne l'élément créé par Bonsai : ses faits, sa valeur, getUI", () => {
    const seen: string[] = [];
    const rootUi = { root: ui<HTMLInputElement>()(["input"], { capture: ["value"] }) };
    class Created extends View<TViewContract<{}, typeof rootUi>> {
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

  it("un root d'entrée qui change recrée l'instance sur son nouvel élément ; inchangé, elle reste", () => {
    let target = "title";
    const views = { text: TextFieldView };
    const composerFeatures = {
      fields: { feature: FieldsFeature, listens: ["changed"], queries: [] }
    } as const;
    type TContract = TComposerContract<typeof composerFeatures, typeof views>;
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
    // Même root : l'instance reste, son élément aussi.
    expect($("[data-field-id='title']").getAttribute("data-state")).toBe("active");
    target = "summary";
    type("[data-field-id='title'] input", "abcd");
    // Nouveau root : l'ancienne instance part avec son élément, la nouvelle adopte le sien.
    expect(document.querySelector("[data-field-id='title']")).toBeNull();
    $<HTMLElement>("[data-field-id='summary'] label").click();
    expect($("[data-field-id='summary']").getAttribute("data-state")).toBe("active");
    expect(failures).toEqual([]);
  });

  it("G7 — une View qui échoue à sa création annule la recomposition : l'instance garde son élément", () => {
    let broken = false;
    const brokenUi = { fields: ui<HTMLElement>()(["click"]) };
    // Sa clé de slot est aussi une clé UI : son initialisation échoue (D13).
    class Broken extends View<TViewContract<{}, typeof brokenUi>> {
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
    const composerFeatures = {
      fields: { feature: FieldsFeature, listens: ["changed"], queries: [] }
    } as const;
    type TContract = TComposerContract<typeof composerFeatures, typeof views>;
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
    // La recomposition est annulée : le champ garde son instance, qui répond toujours.
    $<HTMLElement>("[data-field-id='title'] label").click();
    expect($("[data-field-id='title']").getAttribute("data-state")).toBe("active");
  });
});
