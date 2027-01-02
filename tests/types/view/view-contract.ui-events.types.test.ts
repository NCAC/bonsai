/**
 * Type tests — interface events declared by `ui<TElement>()(events)` (ADR-15)
 *
 * These tests do **not** run: a `@ts-expect-error` that no longer raises
 * an error fails `pnpm tsc:check:tests`.
 *
 * Covers:
 *   - I90 (ADR-15): duplicates in events[] — HasNoDuplicates returns never.
 *   - I89, I91 (ADR-15): TEventsFor<TElement> — events inconsistent with the
 *     subtype of the element are a compile error; the HTMLElement fallback is permissive.
 *   - D20: `cancelDefault` is limited to the events declared by the key.
 *
 * @jest-environment node
 */

import {
  type ExtractElement,
  type TFact,
  type TFactContext,
  type TUIContract,
  type TUIEntry,
  type TViewCallbacks,
  type TViewContract,
  ui,
  View
} from "@bonsai/view";
import { describe, it } from "@jest/globals";

// ─── ADR-15 — HasNoDuplicates: duplicates in events[] → never ─────────────

// ❌ A duplicate → HasNoDuplicates<TEvents> extends false → a type parameter of never (I90).
// @ts-expect-error — "submit" appears twice → never.
const _duplicates_ko = ui<HTMLFormElement>()(["submit", "submit"]);

// ✅ No duplicate → it compiles.
const _duplicates_ok = ui<HTMLFormElement>()(["submit", "reset"]);

// ─── ADR-15 — TEventsFor<TElement>: semantic restriction by subtype ────────────

// ✅ Positive cases — events consistent with the declared subtype.
// The check is that these lines compile without an error.
const _semantic_button_ok = ui<HTMLButtonElement>()([
  "click",
  "mouseenter",
  "keydown"
]); // TUIBaseEvents ✅
const _semantic_input_ok = ui<HTMLInputElement>()(["change", "input", "focus"]); // TUIFormValueEvents ✅
const _semantic_video_ok = ui<HTMLVideoElement>()(["play", "pause", "ended"]); // TUIMediaEvents ✅
const _semantic_div_ok = ui<HTMLDivElement>()(["scroll", "click"]); // TUIScrollEvents ✅
const _semantic_generic_ok = ui<HTMLElement>()(["scroll", "click", "keydown"]); // TUIBaseEvents | TUIScrollEvents ✅

// ❌ Negative cases — events semantically inconsistent with the subtype.
// @ts-expect-error — "change" is not in TUIBaseEvents (an HTMLButtonElement carries no value — I89, I91).
const _semantic_ko_1 = ui<HTMLButtonElement>()(["change"]);

// @ts-expect-error — "scroll" is not in TUIBaseEvents | TUIFormValueEvents (HTMLInputElement — I91).
const _semantic_ko_2 = ui<HTMLInputElement>()(["scroll"]);

// @ts-expect-error — "play" is not in TUIBaseEvents (HTMLButtonElement — I91).
const _semantic_ko_3 = ui<HTMLButtonElement>()(["play"]);

// ─── D20: the declared cancellation of the default action ──────────────────

const _cancel_ok = ui<HTMLAnchorElement>()(["click"], { cancelDefault: ["click"] });
const _cancel_ok_entry: TUIEntry<HTMLAnchorElement, readonly ["click"]> = _cancel_ok;

// @ts-expect-error — "keydown" is not an event declared by the key (D20).
const _cancel_ko_undeclared = ui<HTMLAnchorElement>()(["click"], { cancelDefault: ["keydown"] });

// @ts-expect-error — "clic" is not an event (I89).
const _cancel_ko_typo = ui<HTMLAnchorElement>()(["click"], { cancelDefault: ["clic"] });

const _cancel_contract = {
  go: ui<HTMLAnchorElement>()(["click"], { cancelDefault: ["click"] })
} satisfies TUIContract;

// ─── I89, I91 — a View contract gathers the entries of every element ───────

// ✅ A form: value, submission, toggle, media — each entry keeps the events of its element.
const formEvents = {
  field: ui<HTMLInputElement>()(["input", "change"]),
  form: ui<HTMLFormElement>()(["submit"], { cancelDefault: ["submit"] }),
  more: ui<HTMLDetailsElement>()(["toggle"]),
  clip: ui<HTMLVideoElement>()(["ended"]),
  editor: ui<HTMLElement>()(["input"]) // élément générique (contenteditable) : union large (I91)
} satisfies TUIContract;
type TFormEvents = typeof formEvents;
type TFormContract = TViewContract<{}, TFormEvents>;

// ✅ The required handlers follow the events of each entry (I84).
class FormView extends View<TFormContract> implements TViewCallbacks<TFormContract> {
  get features() {
    return {};
  }
  get uiEvents() {
    return formEvents;
  }
  get uiElements() {
    return {
      field: "input",
      form: "form",
      more: "details",
      clip: "video",
      editor: "[contenteditable]"
    };
  }
  onFieldInput(_fact: TFact, _context: TFactContext<TFormContract>): void {}
  onFieldChange(_fact: TFact, _context: TFactContext<TFormContract>): void {}
  onFormSubmit(_fact: TFact, _context: TFactContext<TFormContract>): void {}
  onMoreToggle(_fact: TFact, _context: TFactContext<TFormContract>): void {}
  onClipEnded(_fact: TFact, _context: TFactContext<TFormContract>): void {}
  onEditorInput(_fact: TFact, _context: TFactContext<TFormContract>): void {}
}

// @ts-expect-error — onFormSubmit is missing: the handler of a declared event is required (I84).
class FormViewMissing extends View<TFormContract> implements TViewCallbacks<TFormContract> {
  get features() {
    return {};
  }
  get uiEvents() {
    return formEvents;
  }
  get uiElements() {
    return {
      field: "input",
      form: "form",
      more: "details",
      clip: "video",
      editor: "[contenteditable]"
    };
  }
  onFieldInput(): void {}
  onFieldChange(): void {}
  onMoreToggle(): void {}
  onClipEnded(): void {}
  onEditorInput(): void {}
}

// ✅ getUI keeps the element of each entry of the contract.
type TEquals<TLeft, TRight> = [TLeft] extends [TRight] ? ([TRight] extends [TLeft] ? true : false)
  : false;
const _field_element: TEquals<ExtractElement<TFormContract["ui"]["field"]>, HTMLInputElement> =
  true;
const _form_element: TEquals<ExtractElement<TFormContract["ui"]["form"]>, HTMLFormElement> = true;

// ─── ADR-44 — capture of the values of a form control ──────────────────────

const captureEvents = {
  name: ui<HTMLInputElement>()(["input"], { capture: ["value"] }),
  terms: ui<HTMLInputElement>()(["change"], { capture: ["checked"] }),
  plain: ui<HTMLInputElement>()(["input"])
} satisfies TUIContract;
type TCaptureEvents = typeof captureEvents;
type TCaptureContract = TViewContract<{}, TCaptureEvents>;
type TNameHandler = TViewCallbacks<TCaptureContract>["onNameInput"];
type TTermsHandler = TViewCallbacks<TCaptureContract>["onTermsChange"];
type TPlainHandler = TViewCallbacks<TCaptureContract>["onPlainInput"];

// ✅ The fact carries, typed, the values that its key captures.
const _value: TEquals<Parameters<TNameHandler>[0]["value"], string> = true;
const _checked: TEquals<Parameters<TTermsHandler>[0]["checked"], boolean> = true;
// @ts-expect-error — without capture, the fact carries no value (ADR-44).
type _no_value = Parameters<TPlainHandler>[0]["value"];

// @ts-expect-error — a div has no value to capture (TCaptureFor).
const _capture_div = ui<HTMLDivElement>()(["click"], { capture: ["value"] });
// @ts-expect-error — a select has no checked state.
const _capture_select = ui<HTMLSelectElement>()(["change"], { capture: ["checked"] });

// @ts-expect-error — a container (div) has no value: "input" stays refused to it (I91).
const _container_ko = ui<HTMLDivElement>()(["input"]);

// ─── Placeholder Jest tests — the real proof is at compile time ────────────

describe("View contract — compile-time enforcement (ADR-14)", () => {
  it("ADR-15: HasNoDuplicates — duplicates in events[] are a compile error (I90)", () => {
    void _duplicates_ko;
    void _duplicates_ok;
  });

  it("I89, I91: a View contract gathers input, submit, toggle, media and the generic element", () => {
    void FormView;
    void FormViewMissing;
    void _container_ko;
    void _field_element;
    void _form_element;
    void _value;
    void _checked;
    void _capture_div;
    void _capture_select;
  });

  it("D20: cancelDefault is limited to the events declared by the key", () => {
    void _cancel_ok;
    void _cancel_ok_entry;
    void _cancel_ko_undeclared;
    void _cancel_ko_typo;
    void _cancel_contract;
  });

  it("ADR-15: TEventsFor<TElement> — semantic restriction by subtype (I89, I91)", () => {
    void _semantic_button_ok;
    void _semantic_input_ok;
    void _semantic_video_ok;
    void _semantic_div_ok;
    void _semantic_generic_ok;
    void _semantic_ko_1;
    void _semantic_ko_2;
    void _semantic_ko_3;
  });
});

// Keeps TypeScript from dropping the unused declarations under some strict settings.
export type _Pin =
  | typeof _duplicates_ko
  | typeof _duplicates_ok
  | typeof _semantic_button_ok
  | typeof _semantic_input_ok
  | typeof _semantic_video_ok
  | typeof _semantic_div_ok
  | typeof _semantic_generic_ok
  | typeof _semantic_ko_1
  | typeof _semantic_ko_2
  | typeof _semantic_ko_3;
