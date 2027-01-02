/**
 * Test — the values of a form control are captured with the fact (C.5, I39,
 * ADR-44): read on the element of the key in the preamble, detached from the
 * host, given to the handler; never re-read.
 *
 * @jest-environment jsdom
 */

import {
  Composer,
  type TComposeContext,
  type TComposerContract,
  type TComposition
} from "@bonsai/composer";
import { Foundation } from "@bonsai/foundation";
import { type TFact, type TViewCallbacks, type TViewContract, ui, View } from "@bonsai/view";
import { beforeEach, describe, expect, it } from "@jest/globals";
import { resetDOM } from "../../../helpers/dom-setup";
import { drive } from "../../../helpers/drive";

const formEvents = {
  name: ui<HTMLInputElement>()(["input"], { capture: ["value"] }),
  terms: ui<HTMLInputElement>()(["change"], { capture: ["checked", "value"] }),
  size: ui<HTMLSelectElement>()(["change"], { capture: ["value"] }),
  note: ui<HTMLTextAreaElement>()(["input"], { capture: ["value"] }),
  form: ui<HTMLFormElement>()(["submit"], { cancelDefault: ["submit"] })
};
type TFormEvents = typeof formEvents;
type TFormContract = TViewContract<{}, TFormEvents>;

/** What the handlers received, in order. */
const received: unknown[] = [];

class FormView extends View<TFormContract> implements TViewCallbacks<TFormContract> {
  get features() {
    return {};
  }
  get uiEvents() {
    return formEvents;
  }
  get uiElements() {
    return {
      name: "input[name=name]",
      terms: "input[name=terms]",
      size: "select",
      note: "textarea",
      form: "form"
    };
  }
  get markup() {
    return `<form>
      <input name="name" value="">
      <label><input type="checkbox" name="terms" value="yes"><span>I agree</span></label>
      <select><option value="s">S</option><option value="m">M</option></select>
      <textarea></textarea>
      <button>Send</button>
    </form>`;
  }
  onNameInput(fact: TFact<never, "value">): void {
    received.push({ key: "name", value: fact.value });
  }
  onTermsChange(fact: TFact<never, "checked" | "value">): void {
    received.push({ key: "terms", checked: fact.checked, value: fact.value });
  }
  onSizeChange(fact: TFact<never, "value">): void {
    received.push({ key: "size", value: fact.value });
  }
  onNoteInput(fact: TFact<never, "value">): void {
    received.push({ key: "note", value: fact.value });
  }
  onFormSubmit(fact: TFact): void {
    received.push({ key: "form", fact });
  }
}

const views = { form: FormView };
type TViews = typeof views;
type TPageContract = TComposerContract<Record<string, never>, TViews>;
class PageComposer extends Composer<TPageContract> {
  get features() {
    return {};
  }
  get views() {
    return views;
  }
  resolve(_context: TComposeContext<TPageContract>): TComposition<TPageContract> {
    return [{ view: "form", key: "form" }];
  }
}
class Page extends Foundation {
  get composers() {
    return { main: { slot: "#main", composer: PageComposer } } as const;
  }
}

const element = <TElement extends Element>(selector: string): TElement =>
  document.querySelector(selector) as unknown as TElement;
const fire = (target: Element, type: string): void => {
  target.dispatchEvent(new Event(type, { bubbles: true, cancelable: true }));
};

describe("C.5, I39 — values of a form control captured with the fact (ADR-44)", () => {
  beforeEach(() => {
    resetDOM();
    document.body.innerHTML = `<div id="main"></div>`;
    received.length = 0;
    drive({}, { foundation: Page, document });
  });

  it("an input carries its value, captured when the fact is admitted", () => {
    const input = element<HTMLInputElement>("input[name=name]");
    input.value = "Ada";
    fire(input, "input");
    input.value = "changed afterwards"; // the fact keeps what was captured (C.5)
    expect(received).toEqual([{ key: "name", value: "Ada" }]);
  });

  it("a checkbox carries checked and value, read on the element of its key", () => {
    const box = element<HTMLInputElement>("input[name=terms]");
    box.checked = true;
    fire(box, "change");
    box.checked = false;
    fire(box, "change");
    expect(received).toEqual([
      { key: "terms", checked: true, value: "yes" },
      { key: "terms", checked: false, value: "yes" }
    ]);
  });

  it("a select and a textarea carry their value", () => {
    const select = element<HTMLSelectElement>("select");
    select.value = "m";
    fire(select, "change");
    const note = element<HTMLTextAreaElement>("textarea");
    note.value = "deliver at noon";
    fire(note, "input");
    expect(received).toEqual([
      { key: "size", value: "m" },
      { key: "note", value: "deliver at noon" }
    ]);
  });

  it("a key that captures nothing carries no value, and the submit's default stays cancelled (D20)", () => {
    const event = new Event("submit", { bubbles: true, cancelable: true });
    element("form").dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    const fact = (received[0] as { fact: Record<string, unknown> }).fact;
    expect(fact).toEqual({ type: "submit", ui: "form", data: {} });
  });
});

describe("Declarations of a capture refused at description (ADR-44)", () => {
  /** The cause of the failed startup of a page whose View declares `entry`. */
  const startWith = (entry: object): string => {
    class Declared extends FormView {
      override get uiEvents() {
        return { ...formEvents, name: entry } as never;
      }
    }
    class DeclaredComposer extends PageComposer {
      override get views() {
        return { form: Declared } as never;
      }
    }
    class DeclaredPage extends Foundation {
      get composers() {
        return { main: { slot: "#main", composer: DeclaredComposer } } as const;
      }
    }
    resetDOM();
    document.body.innerHTML = `<div id="main"></div>`;
    try {
      drive({}, { foundation: DeclaredPage, document });
    } catch (error) {
      return String((error as { cause?: unknown }).cause ?? error);
    }
    return "";
  };

  it("a name that is not a value of a form control is refused (INVALID_CAPTURE)", () => {
    expect(startWith({ events: ["input"], capture: ["files"] })).toMatch(/INVALID_CAPTURE/);
  });

  it("a capture without any event is refused: no fact would carry it", () => {
    expect(startWith({ events: [], capture: ["value"] })).toMatch(/DATA_WITHOUT_EVENT/);
  });
});
