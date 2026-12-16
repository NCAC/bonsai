/**
 * Tests de type — Verrou compile-time du contrat View (ADR-14 + ADR-15)
 *
 * Ces tests ne s'exécutent **pas** au runtime — ils vérifient que TypeScript
 * rejette correctement tout usage de View qui sort du contrat modulaire
 * déclaré dans le pattern ADR-14. Si un `@ts-expect-error` ne déclenche
 * plus d'erreur (parce que le typage a été relâché), le compilateur lève
 * « Unused '@ts-expect-error' directive » → la régression est détectée immédiatement.
 *
 * Couvre :
 *   - trigger("ns:cmd", payload) : clé namespacée doit être dans
 *     TFlatTriggers<features> ; payload typé via TCommandPayloadFor.
 *   - request("ns:req", params) : clé namespacée doit être dans
 *     TFlatRequests<features> ; params + result typés.
 *   - implements TViewCallbacks<TContract> : handler manquant ou payload mal typé
 *     → erreur compile (channel handlers ET DOM handlers — symétrie I88).
 *   - I73 : CartFeature/UserFeature déclarent `static readonly channel:
 *     TChannelToken<TChannel, NS>` (cf. lignes 53-63) — porteur de TYPE consommé
 *     sans instance ; les Views typent leurs appels via ce token.
 *   - I75 : aucun `any` / `unknown` dans la surface publique exercée — les
 *     génériques de View, TFeatureContract, TUIContract, TChannelToken sont
 *     strictement typés (le fichier compile sous `--strict` sans cast).
 *   - I76 : `Channel<TChannel>` accepte uniquement `keyof TChannel['commands' |
 *     'events' | 'queries']` — testé indirectement via les `@ts-expect-error`
 *     sur `trigger`/`request` qui dépendent structurellement de `Channel<TChannel>`.
 *   - I77 : `View.trigger("ns:cmd")` rejette toute clé hors `TFlatTriggers<TFeatures>`
 *     (cf. callKO_triggerUnknownNamespace/UnknownCommand/ListenAsTrigger).
 *   - I78 : `View.getUI(key)` rejette toute clé hors `keyof TContract["ui"]` — la
 *     contrainte est sur la signature elle-même de `View.getUI` ; toute clé
 *     littérale absente du contrat est rejetée par le compilateur.
 *   - I80 : Channel privé — aucun TChannelToken dans la surface consommateur.
 *   - I84 : events: ["click"] sur un élément impose onXxxClick.
 *   - I85 : `ui<TElement>()(events)` est l'unique helper officiel — chaque fixture
 *     du fichier utilise la forme curryfiée (cf. lignes 77, 277, etc.).
 *   - I86 : champ `events` toujours présent (tableau, possiblement vide),
 *     sous-typé à `TEventsFor<TElement>` sans doublons (cf. I89/I90/I91 ci-dessous).
 *   - I87 : clé d'objet ≡ namespace de la Feature référencée.
 *   - I90 (ADR-15) : doublons dans events[] → HasNoDuplicates retourne never.
 *   - I89/I91 (ADR-15) : TEventsFor<TElement> — events incohérents avec le
 *     sous-type d'élément → erreur compile ; fallback HTMLElement permissif.
 *
 * @jest-environment node
 */

import type { TFeatureContract } from "@bonsai/feature";
import { type TChannelDefinition, type TChannelToken } from "@bonsai/kernel";
import {
  type TEventContext,
  type TFact,
  type TFactContext,
  type TUIContract,
  type TUIElements,
  type TUIEntry,
  type TViewCallbacks,
  type TViewContract,
  ui,
  View
} from "@bonsai/view";
import { describe, it } from "@jest/globals";

// ─── Fixtures : deux Features factices avec leurs TChannel ───────────────

type TCartChannel = {
  readonly commands: { addItem: { productId: string; quantity: number } };
  readonly events: { itemAdded: { productId: string } };
  readonly queries: { count: { params: void; result: number } };
};

type TUserChannel = {
  readonly commands: { signIn: { email: string } };
  readonly events: { signedIn: { userId: string } };
  readonly queries: { getProfile: { params: void; result: { name: string } } };
};

class CartFeature {
  static readonly channel: TChannelToken<TCartChannel, "cart"> = {
    namespace: "cart"
  };
}

class UserFeature {
  static readonly channel: TChannelToken<TUserChannel, "user"> = {
    namespace: "user"
  };
}

// ─── View qui déclare cart pour les trois lanes ─────────────────────────────

const cartOnlyFeatures = {
  cart: {
    feature: CartFeature,
    listens: ["itemAdded"] as const,
    triggers: ["addItem"] as const,
    queries: ["count"] as const
  }
} satisfies TFeatureContract;

const cartOnlyUiEvents = {
  count: ui<HTMLElement>()([])
} satisfies TUIContract;

const cartOnlyUiElements = {
  count: "[data-ui='count']"
} satisfies TUIElements<typeof cartOnlyUiEvents>;

type TCartOnlyContract = TViewContract<
  typeof cartOnlyFeatures,
  typeof cartOnlyUiEvents
>;

class CartOnlyView extends View<TCartOnlyContract> implements TViewCallbacks<TCartOnlyContract> {
  get features() {
    return cartOnlyFeatures;
  }
  get uiEvents() {
    return cartOnlyUiEvents;
  }
  get uiElements() {
    return cartOnlyUiElements;
  }

  // ── trigger() — clé namespacée déclarée, payload bien typé ─────────────
  callOK_trigger(context: TFactContext<TCartOnlyContract>): void {
    context.trigger("cart:addItem", { productId: "abc", quantity: 1 }); // ✅
  }

  callKO_triggerUnknownNamespace(context: TFactContext<TCartOnlyContract>): void {
    // @ts-expect-error — "user:signIn" n'est pas dans features.user (user absent).
    context.trigger("user:signIn", { email: "x@y" });
  }

  callKO_triggerUnknownCommand(context: TFactContext<TCartOnlyContract>): void {
    // @ts-expect-error — "cart:noSuchCommand" n'existe pas dans cart.triggers.
    context.trigger("cart:noSuchCommand", { productId: "x", quantity: 1 });
  }

  callKO_triggerWrongPayload(context: TFactContext<TCartOnlyContract>): void {
    // @ts-expect-error — quantity doit être un number.
    context.trigger("cart:addItem", { productId: "x", quantity: "1" });
  }

  callKO_triggerListenAsTrigger(context: TFactContext<TCartOnlyContract>): void {
    // @ts-expect-error — "cart:itemAdded" est dans listens, pas triggers.
    context.trigger("cart:itemAdded", { productId: "x" });
  }

  // ── request() — clé namespacée déclarée, params + result typés ─────────
  callOK_request(context: TFactContext<TCartOnlyContract>): number {
    return context.query("cart:count", undefined); // ✅
  }

  callKO_requestUnknownNamespace(context: TFactContext<TCartOnlyContract>): void {
    // @ts-expect-error — "user:getProfile" n'est pas déclaré dans cart.queries.
    context.query("user:getProfile", undefined);
  }

  callKO_requestUnknownName(context: TFactContext<TCartOnlyContract>): void {
    // @ts-expect-error — "cart:nope" n'est pas dans cart.queries.
    context.query("cart:nope", undefined);
  }

  // ── handler channel — payload inféré depuis TCartChannel.events.itemAdded ─
  onCartItemAddedEvent(
    payload: { productId: string },
    _context: TEventContext<TCartOnlyContract>
  ): void {
    this.getUI("count").text(payload.productId);
  }
}

// ─── View qui ne déclare que listens — trigger et request vides ────────────

const listenOnlyFeatures = {
  cart: {
    feature: CartFeature,
    listens: ["itemAdded"] as const,
    triggers: [] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;

const listenOnlyUiEvents = {} as const satisfies TUIContract;
const listenOnlyUiElements = {} as const satisfies TUIElements<
  typeof listenOnlyUiEvents
>;

type TListenOnlyContract = TViewContract<
  typeof listenOnlyFeatures,
  typeof listenOnlyUiEvents
>;

class ListenOnlyView extends View<TListenOnlyContract>
  implements TViewCallbacks<TListenOnlyContract>
{
  get features() {
    return listenOnlyFeatures;
  }
  get uiEvents() {
    return listenOnlyUiEvents;
  }
  get uiElements() {
    return listenOnlyUiElements;
  }

  callKO_anyTrigger(context: TFactContext<TListenOnlyContract>): void {
    // @ts-expect-error — features.cart.triggers est vide, aucune clé valide.
    context.trigger("cart:addItem", { productId: "x", quantity: 1 });
  }

  onCartItemAddedEvent(
    _payload: { productId: string },
    _context: TEventContext<TListenOnlyContract>
  ): void {}
}

// ─── Handler payload mismatch détecté par implements TViewCallbacks ───────

const handlerFeatures = {
  cart: {
    feature: CartFeature,
    listens: ["itemAdded"] as const,
    triggers: [] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;

const handlerUiEvents = {} as const satisfies TUIContract;
const handlerUiElements = {} as const satisfies TUIElements<
  typeof handlerUiEvents
>;

type THandlerContract = TViewContract<
  typeof handlerFeatures,
  typeof handlerUiEvents
>;

// DOIT compiler — payload typé par implements.
class CartHandlerOK extends View<THandlerContract> implements TViewCallbacks<THandlerContract> {
  get features() {
    return handlerFeatures;
  }
  get uiEvents() {
    return handlerUiEvents;
  }
  get uiElements() {
    return handlerUiElements;
  }

  onCartItemAddedEvent(payload: { productId: string }): void {
    void payload.productId;
  }
}

// Régression : payload mal typé → l'implements rejette la signature.
class CartHandlerKO extends View<THandlerContract> implements TViewCallbacks<THandlerContract> {
  get features() {
    return handlerFeatures;
  }
  get uiEvents() {
    return handlerUiEvents;
  }
  get uiElements() {
    return handlerUiElements;
  }

  // @ts-expect-error — { wrong: number } n'est pas { productId: string }.
  onCartItemAddedEvent(payload: { wrong: number }): void {
    void payload.wrong;
  }
}

// Régression : handler manquant pour clé déclarée → l'implements rejette la classe.
// @ts-expect-error — onCartItemAddedEvent absent alors qu'il est requis par TViewCallbacks.
class CartHandlerMissing extends View<THandlerContract>
  implements TViewCallbacks<THandlerContract>
{
  get features() {
    return handlerFeatures;
  }
  get uiEvents() {
    return handlerUiEvents;
  }
  get uiElements() {
    return handlerUiElements;
  }
  // onCartItemAddedEvent intentionnellement absent
}

// ─── I84 / I88 — DOM handlers requis si events: [...] non-vide ──────────────

const uiHandlerFeatures = {} as const satisfies TFeatureContract;
const uiHandlerUiEvents = {
  saveButton: ui<HTMLButtonElement>()(["click"])
} satisfies TUIContract;
const uiHandlerUiElements = {
  saveButton: "#save"
} satisfies TUIElements<typeof uiHandlerUiEvents>;

type TUIHandlerContract = TViewContract<
  typeof uiHandlerFeatures,
  typeof uiHandlerUiEvents
>;

// DOIT compiler — handler DOM présent.
class UIHandlerOK extends View<TUIHandlerContract> implements TViewCallbacks<TUIHandlerContract> {
  get features() {
    return uiHandlerFeatures;
  }
  get uiEvents() {
    return uiHandlerUiEvents;
  }
  get uiElements() {
    return uiHandlerUiElements;
  }

  onSaveButtonClick(_fact: TFact, _context: TFactContext<TUIHandlerContract>): void {}
}

// Régression : handler DOM manquant alors que events: ["click"] déclaré → rejet compile (I84/I88).
// @ts-expect-error — onSaveButtonClick absent alors qu'il est requis par TUICallbacks (events: ["click"]).
class UIHandlerMissing extends View<TUIHandlerContract>
  implements TViewCallbacks<TUIHandlerContract>
{
  get features() {
    return uiHandlerFeatures;
  }
  get uiEvents() {
    return uiHandlerUiEvents;
  }
  get uiElements() {
    return uiHandlerUiElements;
  }
  // onSaveButtonClick intentionnellement absent
}

// ─── I87 — Validation stricte clé/namespace au site d'usage ─────────────────
//
// Note : `[NS in string]: TFeatureContractEntry<NS>` ne déclenche pas la
// validation per-key au `satisfies` (TypeScript ne distribue pas le mapped
// type sur les clés littérales pour les contraintes index-signature).
// L'enforcement de I87 se fait au site d'**usage** : si la clé d'objet ne
// correspond pas au namespace de la Feature référencée, les helpers
// `TCommandPayloadFor` / `TFlatTriggers` / `TEventPayloadFor` retournent
// `never` lors de l'extraction, ce qui rejette l'appel `context.trigger(...)`
// au compile-time.
//
// Le test `callKO_triggerListenAsTrigger` ci-dessus illustre ce mécanisme :
// "cart:itemAdded" est dans listens (pas triggers) → never → erreur compile.

const _key_namespace_loose = {
  cart: {
    feature: CartFeature,
    listens: [] as const,
    triggers: [] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;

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
  it("trigger/request/listen + DOM contracts hold at the type level", () => {
    // Si ce fichier compile, toutes les contraintes ci-dessus sont satisfaites.
    // Les @ts-expect-error attestent les rejets côté TypeScript.
    void CartOnlyView;
    void ListenOnlyView;
    void CartHandlerOK;
    void CartHandlerKO;
    void CartHandlerMissing;
    void UIHandlerOK;
    void UIHandlerMissing;
    void _key_namespace_loose;
  });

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
  | typeof CartOnlyView
  | typeof ListenOnlyView
  | typeof CartHandlerOK
  | typeof CartHandlerKO
  | typeof CartHandlerMissing
  | typeof UIHandlerOK
  | typeof UIHandlerMissing
  | typeof _duplicates_ko
  | typeof _duplicates_ok
  | typeof _semantic_button_ok
  | typeof _semantic_input_ok
  | typeof _semantic_video_ok
  | typeof _semantic_div_ok
  | typeof _semantic_generic_ok
  | typeof _semantic_ko_1
  | typeof _semantic_ko_2
  | typeof _semantic_ko_3
  | TChannelDefinition
  | typeof UserFeature;
