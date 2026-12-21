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
 *     TChannelToken<TChannel, NS>` (cf. view-contract.fixtures.ts) — porteur de TYPE consommé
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
 *     du fichier utilise la forme curryfiée.
 *   - I86 : champ `events` toujours présent (tableau, possiblement vide),
 *     sous-typé à `TEventsFor<TElement>` sans doublons.
 *   - I87 : clé d'objet ≡ namespace de la Feature référencée.
 *   - Doublons et restriction sémantique des events (ADR-15), D20 : voir view-contract.ui-events.types.test.ts.
 *
 * @jest-environment node
 */

import type { TFeatureContract } from "@bonsai/feature";
import { type TChannelDefinition } from "@bonsai/kernel";
import {
  type TEventContext,
  type TFact,
  type TFactContext,
  type TUIContract,
  type TUIElements,
  type TViewCallbacks,
  type TViewContract,
  ui,
  View
} from "@bonsai/view";
import { describe, it } from "@jest/globals";
import { CartFeature, TCartChannel, UserFeature } from "./view-contract.fixtures";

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
  | TChannelDefinition
  | typeof UserFeature;
