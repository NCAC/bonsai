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

import { type TUIContract, type TUIEntry, ui, View } from "@bonsai/view";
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

// ─── Tests Jest factices — la vraie preuve est compile-time ─────────────────

describe("View contract — compile-time enforcement (ADR-14)", () => {
  it("ADR-15 : HasNoDuplicates — doublons dans events[] → erreur compile (I90)", () => {
    void _duplicates_ko;
    void _duplicates_ok;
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
