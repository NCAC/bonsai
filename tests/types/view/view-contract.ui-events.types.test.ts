/**
 * Tests de type — événements d'interface déclarés par `ui<TElement>()(events)` (ADR-15)
 *
 * Ces tests ne s'exécutent **pas** au runtime : un `@ts-expect-error` qui ne
 * déclenche plus d'erreur fait échouer `pnpm tsc:check:tests`.
 *
 * Couvre :
 *   - I90 (ADR-15) : doublons dans events[] → HasNoDuplicates retourne never.
 *   - I89/I91 (ADR-15) : TEventsFor<TElement> — events incohérents avec le
 *     sous-type d'élément → erreur compile ; fallback HTMLElement permissif.
 *   - D20 : `cancelDefault` limité aux événements déclarés de la clé.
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

// ─── ADR-15 — HasNoDuplicates : doublons dans events[] → never ────────────

// ❌ Doublon → HasNoDuplicates<TEvents> extends false → paramètre de type never (I90).
// @ts-expect-error — "submit" apparaît deux fois → never.
const _duplicates_ko = ui<HTMLFormElement>()(["submit", "submit"]);

// ✅ Pas de doublon → compilation normale.
const _duplicates_ok = ui<HTMLFormElement>()(["submit", "reset"]);

// ─── ADR-15 — TEventsFor<TElement> : restriction sémantique par sous-type ──────

// ✅ Cas positifs — events cohérents avec le sous-type déclaré.
// La vérification est que ces lignes compilent sans erreur.
const _semantic_button_ok = ui<HTMLButtonElement>()([
  "click",
  "mouseenter",
  "keydown"
]); // TUIBaseEvents ✅
const _semantic_input_ok = ui<HTMLInputElement>()(["change", "input", "focus"]); // TUIFormValueEvents ✅
const _semantic_video_ok = ui<HTMLVideoElement>()(["play", "pause", "ended"]); // TUIMediaEvents ✅
const _semantic_div_ok = ui<HTMLDivElement>()(["scroll", "click"]); // TUIScrollEvents ✅
const _semantic_generic_ok = ui<HTMLElement>()(["scroll", "click", "keydown"]); // TUIBaseEvents | TUIScrollEvents ✅

// ❌ Cas négatifs — events sémantiquement incohérents avec le sous-type.
// @ts-expect-error — "change" n'est pas dans TUIBaseEvents (HTMLButtonElement ne porte pas de valeur — I89/I91).
const _semantic_ko_1 = ui<HTMLButtonElement>()(["change"]);

// @ts-expect-error — "scroll" n'est pas dans TUIBaseEvents | TUIFormValueEvents (HTMLInputElement — I91).
const _semantic_ko_2 = ui<HTMLInputElement>()(["scroll"]);

// @ts-expect-error — "play" n'est pas dans TUIBaseEvents (HTMLButtonElement — I91).
const _semantic_ko_3 = ui<HTMLButtonElement>()(["play"]);

// ─── D20 : annulation déclarée de l'action par défaut ───────────────────────

const _cancel_ok = ui<HTMLAnchorElement>()(["click"], { cancelDefault: ["click"] });
const _cancel_ok_entry: TUIEntry<HTMLAnchorElement, readonly ["click"]> = _cancel_ok;

// @ts-expect-error — "keydown" n'est pas un événement déclaré de la clé (D20).
const _cancel_ko_undeclared = ui<HTMLAnchorElement>()(["click"], { cancelDefault: ["keydown"] });

// @ts-expect-error — "clic" n'est pas un événement (I89).
const _cancel_ko_typo = ui<HTMLAnchorElement>()(["click"], { cancelDefault: ["clic"] });

const _cancel_contract = {
  go: ui<HTMLAnchorElement>()(["click"], { cancelDefault: ["click"] })
} satisfies TUIContract;

// ─── I89/I91 — un contrat de View réunit les entrées de tous les éléments ───

// ✅ Un formulaire : valeur, soumission, bascule, média — chaque entrée garde les événements de son élément.
const formEvents = {
  field: ui<HTMLInputElement>()(["input", "change"]),
  form: ui<HTMLFormElement>()(["submit"], { cancelDefault: ["submit"] }),
  more: ui<HTMLDetailsElement>()(["toggle"]),
  clip: ui<HTMLVideoElement>()(["ended"]),
  editor: ui<HTMLElement>()(["input"]) // élément générique (contenteditable) : union large (I91)
} satisfies TUIContract;
type TFormContract = TViewContract<{}, typeof formEvents>;

// ✅ Les handlers exigés suivent les événements de chaque entrée (I84).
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

// @ts-expect-error — onFormSubmit manque : le handler d'un événement déclaré est exigé (I84).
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

// ✅ getUI garde l'élément de chaque entrée du contrat.
type TEquals<TLeft, TRight> = [TLeft] extends [TRight] ? ([TRight] extends [TLeft] ? true : false)
  : false;
const _field_element: TEquals<ExtractElement<TFormContract["ui"]["field"]>, HTMLInputElement> =
  true;
const _form_element: TEquals<ExtractElement<TFormContract["ui"]["form"]>, HTMLFormElement> = true;

// ─── ADR-44 — capture des valeurs d'un contrôle de formulaire ───────────────

const captureEvents = {
  name: ui<HTMLInputElement>()(["input"], { capture: ["value"] }),
  terms: ui<HTMLInputElement>()(["change"], { capture: ["checked"] }),
  plain: ui<HTMLInputElement>()(["input"])
} satisfies TUIContract;
type TCaptureContract = TViewContract<{}, typeof captureEvents>;
type TNameHandler = TViewCallbacks<TCaptureContract>["onNameInput"];
type TTermsHandler = TViewCallbacks<TCaptureContract>["onTermsChange"];
type TPlainHandler = TViewCallbacks<TCaptureContract>["onPlainInput"];

// ✅ Le fait porte, typées, les valeurs que sa clé capture.
const _value: TEquals<Parameters<TNameHandler>[0]["value"], string> = true;
const _checked: TEquals<Parameters<TTermsHandler>[0]["checked"], boolean> = true;
// @ts-expect-error — sans capture, le fait ne porte pas de valeur (ADR-44).
type _no_value = Parameters<TPlainHandler>[0]["value"];

// @ts-expect-error — un div n'a pas de valeur à capturer (TCaptureFor).
const _capture_div = ui<HTMLDivElement>()(["click"], { capture: ["value"] });
// @ts-expect-error — un select n'a pas d'état coché.
const _capture_select = ui<HTMLSelectElement>()(["change"], { capture: ["checked"] });

// @ts-expect-error — un conteneur (div) n'a pas de valeur : "input" lui reste refusé (I91).
const _container_ko = ui<HTMLDivElement>()(["input"]);

// ─── Tests Jest factices — la vraie preuve est compile-time ─────────────────

describe("View contract — compile-time enforcement (ADR-14)", () => {
  it("ADR-15 : HasNoDuplicates — doublons dans events[] → erreur compile (I90)", () => {
    void _duplicates_ko;
    void _duplicates_ok;
  });

  it("I89/I91 : un contrat de View réunit input, submit, toggle, média et l'élément générique", () => {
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

  it("D20 : cancelDefault limité aux événements déclarés de la clé", () => {
    void _cancel_ok;
    void _cancel_ok_entry;
    void _cancel_ko_undeclared;
    void _cancel_ko_typo;
    void _cancel_contract;
  });

  it("ADR-15 : TEventsFor<TElement> — restriction sémantique par sous-type (I89/I91)", () => {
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

// Empêche TS d'enlever les déclarations inutilisées dans certains réglages stricts.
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
