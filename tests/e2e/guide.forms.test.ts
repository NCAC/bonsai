/**
 * Gate — les exemples du guide des formulaires s'exécutent tels qu'il les
 * montre (docs/guides/FORMS-GUIDE.md, ADR-25) : état de saisie local (ADR-17),
 * valeur capturée avec le fait (ADR-44), soumission seule en Command (D18).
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
import { beforeEach, describe, expect, it } from "@jest/globals";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { resetDOM } from "../helpers/dom-setup";
import {
  CheckoutFeature,
  ContactFeature,
  NewsletterFeature,
  RegistrationFeature
} from "./guide.forms.domain";
import {
  CheckoutComposer,
  ContactPageView,
  NewsletterView,
  RegistrationView
} from "./guide.forms.interface";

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
      newsletter: { slot: "#newsletter", composer: single(NewsletterView) },
      contact: { slot: "#contact", composer: single(ContactPageView) },
      checkout: { slot: "#checkout", composer: CheckoutComposer },
      registration: { slot: "#registration", composer: single(RegistrationView) }
    } as const;
  }
}

let app: Application;
const $ = <TElement extends Element>(selector: string): TElement =>
  document.querySelector(selector) as unknown as TElement;
const type = (selector: string, value: string): void => {
  const field = $<HTMLInputElement>(selector);
  field.value = value;
  field.dispatchEvent(new Event("input", { bubbles: true }));
};
/** `visible()` projects `style.display` (never the `hidden` attribute). */
const shown = (selector: string): boolean => $<HTMLElement>(selector).style.display !== "none";
const submit = (selector: string): boolean => {
  const event = new Event("submit", { bubbles: true, cancelable: true });
  $(selector).dispatchEvent(event);
  return event.defaultPrevented;
};

beforeEach(() => {
  resetDOM();
  document.body.innerHTML =
    `<div id="newsletter"></div><div id="contact"></div><div id="checkout"></div><div id="registration"></div>`;
  app = new Application({
    foundation: Page,
    features: {
      newsletter: NewsletterFeature,
      contact: ContactFeature,
      checkout: CheckoutFeature,
      registration: RegistrationFeature
    },
    document,
    onTrace: null
  });
  app.start();
});

describe("Guide des formulaires — pattern B : l'état de saisie dans la View", () => {
  it("la saisie reste locale et se projette ; seule la soumission valide commande", () => {
    type("#newsletter [data-ui='emailInput']", "ada");
    expect($("#newsletter [data-ui='errorMsg']").textContent).toBe("Email invalide");
    expect($("#newsletter [data-ui='emailInput']").getAttribute("data-state")).toBe("invalid");
    expect(submit("#newsletter [data-ui='form']")).toBe(true); // D20 : défaut annulé par déclaration
    expect(shown("#newsletter [data-ui='successMsg']")).toBe(false);

    type("#newsletter [data-ui='emailInput']", "ada@example.org");
    expect($("#newsletter [data-ui='emailInput']").getAttribute("data-state")).toBe("valid");
    submit("#newsletter [data-ui='form']");
    expect(shown("#newsletter [data-ui='successMsg']")).toBe(true);
  });
});

describe("Guide des formulaires — pattern C : un Behavior réutilisable", () => {
  it("le Behavior valide avec ses paramètres et commande lui-même depuis la soumission", () => {
    type("#contact [data-ui='contactName']", "A");
    expect($("#contact [data-ui='contactNameError']").textContent).toBe("Nom trop court");
    type("#contact [data-ui='contactName']", "Ada");
    type("#contact [data-ui='contactEmail']", "ada@example.org");
    type("#contact [data-ui='contactMessage']", "court"); // minMessage: 10, par with()
    submit("#contact [data-ui='contactForm']");
    expect($("#contact [data-ui='contactMessageError']").textContent).toBe("Message trop court");
    expect(shown("#contact [data-ui='successMsg']")).toBe(false);

    type("#contact [data-ui='contactMessage']", "un message assez long");
    submit("#contact [data-ui='contactForm']");
    expect(shown("#contact [data-ui='successMsg']")).toBe(true);
  });
});

describe("Guide des formulaires — pattern D : wizard en étapes", () => {
  it("l'étape validée passe par l'Entity, et le Composer montre l'étape suivante", () => {
    $<HTMLButtonElement>("#checkout button").click(); // champs vides : rien ne part
    expect($("#checkout [name=address]")).not.toBeNull();
    type("#checkout [name=address]", "1 rue des Lilas");
    type("#checkout [name=city]", "Lyon");
    type("#checkout [name=zip]", "69001");
    $<HTMLButtonElement>("#checkout button").click();
    expect($("#checkout [name=address]")).toBeNull();
    expect($("#checkout").textContent).toContain("Paiement");
  });
});

describe("Guide des formulaires — §5 : validation contre le domaine", () => {
  it("une Query synchrone dans le handler de saisie dit si le nom est pris", () => {
    type("#registration input", "ad");
    expect($("#registration em").textContent).toBe("Min. 3 caractères");
    type("#registration input", "grace");
    expect($("#registration em").textContent).toBe("Ce nom est déjà pris");
    type("#registration input", "hopper");
    expect($("#registration em").textContent).toBe("");
  });
});

describe("Guide des formulaires — le guide montre le code de cette gate", () => {
  /** Sections of a source of the gate, by their `// ─── Name — …` marker. */
  const sections = (file: string): string[] =>
    readFileSync(join(__dirname, file), "utf8").split(/\n\/\/ ─── .+? ─+\n/).slice(1).map((
      section
    ) => section.trim());
  // Blancs ignorés : le formateur range les arguments d'un fichier .ts un par ligne (S9),
  // et ceux d'un bloc Markdown sur une ligne ; le code, lui, doit être le même.
  const code = (text: string): string => text.replace(/\s+/g, "");
  const guide = code(readFileSync(join(__dirname, "../../docs/guides/FORMS-GUIDE.md"), "utf8"));

  it("chaque section de l'interface figure dans le guide", () => {
    for (const section of sections("guide.forms.interface.ts")) {
      expect(guide).toContain(code(section));
    }
  });

  it("le domaine des patterns B et D figure dans le guide", () => {
    const [newsletter, , checkout] = sections("guide.forms.domain.ts");
    expect(guide).toContain(code(newsletter!));
    expect(guide).toContain(code(checkout!));
  });
});
