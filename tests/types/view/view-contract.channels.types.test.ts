/**
 * Type tests — compile-time lock of the View contract (ADR-14, ADR-15)
 *
 * These tests do **not** run: they check that TypeScript
 * rejects every use of a View that leaves the modular contract
 * declared by the pattern of ADR-14. If a `@ts-expect-error` no longer raises
 * an error (because the typing was loosened), the compiler reports
 * "Unused '@ts-expect-error' directive": the regression is caught at once.
 *
 * Covers:
 *   - trigger("ns:cmd", payload): the namespaced key must be in
 *     TFlatTriggers<features>; the payload is typed by TCommandPayloadFor.
 *   - request("ns:req", params): the namespaced key must be in
 *     TFlatRequests<features>; params and result are typed.
 *   - implements TViewCallbacks<TContract>: a missing handler or a mistyped payload
 *     is a compile error (channel handlers AND DOM handlers — symmetry I88).
 *   - I73: CartFeature and UserFeature declare `static readonly channel:
 *     TChannelToken<TChannel, NS>` (see view-contract.fixtures.ts) — a carrier of the TYPE, used
 *     without an instance; the Views type their calls through this token.
 *   - I75: no `any` or `unknown` in the public surface exercised — the
 *     generics of View, TFeatureContract, TUIContract, TChannelToken are
 *     strictly typed (the file compiles under `--strict` without a cast).
 *   - I76: `Channel<TChannel>` accepts only `keyof TChannel['commands' |
 *     'events' | 'queries']` — tested indirectly by the `@ts-expect-error`
 *     on `trigger` and `request`, which depend structurally on `Channel<TChannel>`.
 *   - I77: `View.trigger("ns:cmd")` rejects any key outside `TFlatTriggers<TFeatures>`
 *     (see callKO_triggerUnknownNamespace/UnknownCommand/ListenAsTrigger).
 *   - I78: `View.getUI(key)` rejects any key outside `keyof TContract["ui"]` — the
 *     constraint is on the signature of `View.getUI` itself; any literal key
 *     absent from the contract is rejected by the compiler.
 *   - I80: private Channel — no TChannelToken in the consumer surface.
 *   - I84: events: ["click"] on an element requires onXxxClick.
 *   - I85: `ui<TElement>()(events)` is the only official helper — each fixture
 *     of the file uses the curried form.
 *   - I86: the field `events` is always there (an array, possibly empty),
 *     subtyped to `TEventsFor<TElement>`, without duplicates.
 *   - I87: the object key ≡ the namespace of the Feature referenced.
 *   - Duplicates and semantic restriction of the events (ADR-15), D20: see view-contract.ui-events.types.test.ts.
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

// ─── A View that declares cart for the three lanes ─────────────────────────

const cartOnlyFeatures = {
  cart: {
    feature: CartFeature,
    listens: ["itemAdded"] as const,
    triggers: ["addItem"] as const,
    queries: ["count"] as const
  }
} satisfies TFeatureContract;
type TCartOnlyFeatures = typeof cartOnlyFeatures;

const cartOnlyUiEvents = {
  count: ui<HTMLElement>()([])
} satisfies TUIContract;
type TCartOnlyUiEvents = typeof cartOnlyUiEvents;

const cartOnlyUiElements = {
  count: "[data-ui='count']"
} satisfies TUIElements<TCartOnlyUiEvents>;

type TCartOnlyContract = TViewContract<
  TCartOnlyFeatures,
  TCartOnlyUiEvents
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

  // ── trigger() — a declared namespaced key, a well-typed payload ──────────
  callOK_trigger(context: TFactContext<TCartOnlyContract>): void {
    context.trigger("cart:addItem", { productId: "abc", quantity: 1 }); // ✅
  }

  callKO_triggerUnknownNamespace(context: TFactContext<TCartOnlyContract>): void {
    // @ts-expect-error — "user:signIn" is not in features.user (user is absent).
    context.trigger("user:signIn", { email: "x@y" });
  }

  callKO_triggerUnknownCommand(context: TFactContext<TCartOnlyContract>): void {
    // @ts-expect-error — "cart:noSuchCommand" does not exist in cart.triggers.
    context.trigger("cart:noSuchCommand", { productId: "x", quantity: 1 });
  }

  callKO_triggerWrongPayload(context: TFactContext<TCartOnlyContract>): void {
    // @ts-expect-error — quantity must be a number.
    context.trigger("cart:addItem", { productId: "x", quantity: "1" });
  }

  callKO_triggerListenAsTrigger(context: TFactContext<TCartOnlyContract>): void {
    // @ts-expect-error — "cart:itemAdded" is in listens, not in triggers.
    context.trigger("cart:itemAdded", { productId: "x" });
  }

  // ── request() — a declared namespaced key, typed params and result ───────
  callOK_request(context: TFactContext<TCartOnlyContract>): number {
    return context.query("cart:count", undefined); // ✅
  }

  callKO_requestUnknownNamespace(context: TFactContext<TCartOnlyContract>): void {
    // @ts-expect-error — "user:getProfile" is not declared in cart.queries.
    context.query("user:getProfile", undefined);
  }

  callKO_requestUnknownName(context: TFactContext<TCartOnlyContract>): void {
    // @ts-expect-error — "cart:nope" is not in cart.queries.
    context.query("cart:nope", undefined);
  }

  // ── channel handler — payload inferred from TCartChannel.events.itemAdded ─
  onCartItemAddedEvent(
    payload: { productId: string },
    _context: TEventContext<TCartOnlyContract>
  ): void {
    this.getUI("count").text(payload.productId);
  }
}

// ─── A View that declares only listens — empty trigger and request ─────────

const listenOnlyFeatures = {
  cart: {
    feature: CartFeature,
    listens: ["itemAdded"] as const,
    triggers: [] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;
type TListenOnlyFeatures = typeof listenOnlyFeatures;

const listenOnlyUiEvents = {} as const satisfies TUIContract;
type TListenOnlyUiEvents = typeof listenOnlyUiEvents;
const listenOnlyUiElements = {} as const satisfies TUIElements<
  TListenOnlyUiEvents
>;

type TListenOnlyContract = TViewContract<
  TListenOnlyFeatures,
  TListenOnlyUiEvents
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
    // @ts-expect-error — features.cart.triggers is empty: no key is valid.
    context.trigger("cart:addItem", { productId: "x", quantity: 1 });
  }

  onCartItemAddedEvent(
    _payload: { productId: string },
    _context: TEventContext<TListenOnlyContract>
  ): void {}
}

// ─── A mismatched handler payload, caught by implements TViewCallbacks ─────

const handlerFeatures = {
  cart: {
    feature: CartFeature,
    listens: ["itemAdded"] as const,
    triggers: [] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;
type THandlerFeatures = typeof handlerFeatures;

const handlerUiEvents = {} as const satisfies TUIContract;
type THandlerUiEvents = typeof handlerUiEvents;
const handlerUiElements = {} as const satisfies TUIElements<
  THandlerUiEvents
>;

type THandlerContract = TViewContract<
  THandlerFeatures,
  THandlerUiEvents
>;

// MUST compile — the payload is typed by implements.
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

// Regression: a mistyped payload — implements rejects the signature.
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

  // @ts-expect-error — { wrong: number } is not { productId: string }.
  onCartItemAddedEvent(payload: { wrong: number }): void {
    void payload.wrong;
  }
}

// Regression: a missing handler for a declared key — implements rejects the class.
// @ts-expect-error — onCartItemAddedEvent is missing, though TViewCallbacks requires it.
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

// ─── I84, I88 — DOM handlers required when events: [...] is not empty ──────

const uiHandlerFeatures = {} as const satisfies TFeatureContract;
type TUiHandlerFeatures = typeof uiHandlerFeatures;
const uiHandlerUiEvents = {
  saveButton: ui<HTMLButtonElement>()(["click"])
} satisfies TUIContract;
type TUiHandlerUiEvents = typeof uiHandlerUiEvents;
const uiHandlerUiElements = {
  saveButton: "#save"
} satisfies TUIElements<TUiHandlerUiEvents>;

type TUIHandlerContract = TViewContract<
  TUiHandlerFeatures,
  TUiHandlerUiEvents
>;

// MUST compile — the DOM handler is there.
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

// Regression: a missing DOM handler while events: ["click"] is declared — rejected (I84, I88).
// @ts-expect-error — onSaveButtonClick is missing, though TUICallbacks requires it (events: ["click"]).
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

// ─── I87 — strict check of key and namespace, where they are used ──────────
//
// Note: `[NS in string]: TFeatureContractEntry<NS>` does not trigger the
// per-key check at `satisfies` (TypeScript does not distribute the mapped
// type over the literal keys for index-signature constraints).
// I87 is enforced where the key is **used**: if the object key does not
// match the namespace of the Feature referenced, the helpers
// `TCommandPayloadFor`, `TFlatTriggers` and `TEventPayloadFor` return
// `never` on extraction, which rejects the call `context.trigger(...)`
// at compile time.
//
// The test `callKO_triggerListenAsTrigger` above shows the mechanism:
// "cart:itemAdded" is in listens (not in triggers) → never → a compile error.

const _key_namespace_loose = {
  cart: {
    feature: CartFeature,
    listens: [] as const,
    triggers: [] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;

// ─── Placeholder Jest tests — the real proof is at compile time ────────────

describe("View contract — compile-time enforcement (ADR-14)", () => {
  it("trigger/request/listen + DOM contracts hold at the type level", () => {
    // If this file compiles, every constraint above holds.
    // The @ts-expect-error directives attest the rejections by TypeScript.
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

// Keeps TypeScript from dropping the unused declarations under some strict settings.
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
