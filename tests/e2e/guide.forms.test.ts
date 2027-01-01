/**
 * Gate — the examples of the forms guide run as it shows them
 * (docs/guides/FORMS-GUIDE.md, ADR-25): a local state of the input (ADR-17),
 * the value captured with the fact (ADR-44), only the submission as a Command (D18).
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

/** The page: one slot per pattern of the guide. */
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

// ─── Test harness ───────────────────────────────────────────────────────────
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

describe("Forms guide — pattern B: the state of the input in the View", () => {
  it("the input stays local and is projected; only a valid submission commands", () => {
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

describe("Forms guide — pattern C: a reusable Behavior", () => {
  it("the Behavior validates with its parameters and commands itself from the submission", () => {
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

describe("Forms guide — pattern D: a wizard in steps", () => {
  it("the validated step goes through the Entity, and the Composer shows the next step", () => {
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

describe("Forms guide — §5: validation against the domain", () => {
  it("a synchronous Query in the handler of the input says whether the name is taken", () => {
    type("#registration input", "ad");
    expect($("#registration em").textContent).toBe("Min. 3 caractères");
    type("#registration input", "grace");
    expect($("#registration em").textContent).toBe("Ce nom est déjà pris");
    type("#registration input", "hopper");
    expect($("#registration em").textContent).toBe("");
  });
});

describe("Forms guide — the guide shows the code of this gate", () => {
  /** Sections of a source of the gate, by their `// ─── Name — …` marker. */
  const sections = (file: string): string[] =>
    readFileSync(join(__dirname, file), "utf8").split(/\n\/\/ ─── .+? ─+\n/).slice(1).map((
      section
    ) => section.trim());
  // Whitespace ignored: the formatter lays out the arguments of a .ts file one per
  // line (S9), and those of a Markdown block on one line; the code must be the same.
  const code = (text: string): string => text.replace(/\s+/g, "");
  const guide = code(readFileSync(join(__dirname, "../../docs/guides/FORMS-GUIDE.md"), "utf8"));

  it("each section of the interface appears in the guide", () => {
    for (const section of sections("guide.forms.interface.ts")) {
      expect(guide).toContain(code(section));
    }
  });

  it("the domain of the patterns B and D appears in the guide", () => {
    const [newsletter, , checkout] = sections("guide.forms.domain.ts");
    expect(guide).toContain(code(newsletter!));
    expect(guide).toContain(code(checkout!));
  });
});
