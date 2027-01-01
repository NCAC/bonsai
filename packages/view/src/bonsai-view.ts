/**
 * @bonsai/view — View base class (ADR-14, migration lot M6.2)
 *
 * A View projects the domain onto the part of the document its Composer
 * attributed to it. It is a child of a Composer only (D11).
 *
 * Every handler receives a context as its second argument (D18):
 *   - `on{UiKey}{DomEvent}(fact, context: TFactContext)` — a fact of the host
 *     admitted in the View's part: `context.query` and `context.trigger`
 *   - `on{Namespace}{Event}Event(payload, context: TEventContext)` — an Event of a Feature:
 *     `context.query` only. No `trigger`: an Event grants no right to command.
 *
 * A handler runs inside a validation unit (G7). Its projections (`getUI(key)`)
 * are *prepared* during the unit and engaged after it validates (C.3); a
 * handler therefore never reads the document.
 *
 * Declarations (read once, when the View is described to the kernel):
 *   1. `get features()`   — Features it listens to, queries and addresses
 *   2. `get uiEvents()`   — UI keys, their element subtype and host events
 *   3. `get uiElements()` — CSS selector of each key, inside the View's part
 *   4. `get markup()`     — static markup of the part (HTML string; default empty)
 *   5. `get composers()`  — slots of the part and the Composer of each
 *   6. `get templates()`  — template bindings (N2/N3, ADR-26): the Query that
 *      feeds each zone and the Events that re-run it
 *
 * Removed with this lot: `this.trigger`, `this.request`, `mount()`, `onAttach()`,
 * and `TProjectionNode.element()` (a raw element contradicts I39 and cannot be
 * given before engagement).
 *
 * Invariants:
 *   I4  — A View NEVER has emit() — absent from the type
 *   I36 — A View never composes other Views directly (only declares Composers)
 *   I39 — DOM access only through getUI(key) or a template binding, as prepared effects
 *   I41 — A key covered by a template binding is not a target of getUI(key)
 *   I48 — Handlers are auto-discovered by naming convention
 *   I80 — No TChannelToken in the consumer public surface
 *   I81 — `features` / `uiEvents` / `uiElements` are the sources of truth
 *   I82 — Missing handler → compile error through `implements TViewCallbacks`;
 *         optional for an Event cited in the `on` of a template binding (ADR-26)
 *   I84 — A non-empty `events: [E, ...]` requires the matching DOM handlers
 *   I85 — `ui<TElement>()(events)` is the only TUIEntry helper (curried form)
 *   I86 — `events` is always present in TUIEntry (never optional)
 *   I87 — object key ≡ namespace of the referenced Feature
 *   I88 — Contract/Callbacks symmetry
 *   I89–I91 — events belong to TEventsFor<TElement> ⊆ keyof HTMLElementEventMap (ADR-15)
 *
 * Known limit (view.md §4.4): a projection receives the whole part, slot
 * contents included; writing there is forbidden by review, not by construction.
 *
 * @packageDocumentation
 */

export { Behavior } from "./behavior/behavior.class";
export type {
  TBehaviorCallbacks,
  TBehaviorClass,
  TBehaviorContract,
  TBehaviorEntry,
  TBehaviorParamsOf,
  TBehaviorWith
} from "./behavior/behavior.types";
export { ProjectionList } from "./projection/view.projection-list.class";
export type { TProjectionListOptions } from "./projection/view.projection-list.types";
export { ProjectionSwitch } from "./projection/view.projection-switch.class";
export type { TSwitchCreate, TSwitchSetup } from "./projection/view.projection-switch.types";
export { View } from "./view.class";

// ─── UI contract module (ADR-14) ───────────────────────────────────────────

export type {
  TEventsFor,
  TUIAnimationEvents,
  TUIBaseEvents,
  TUIClipboardEvents,
  TUIDragEvents,
  TUIFocusEvents,
  TUIFormContainerEvents,
  TUIFormValueEvents,
  TUIKeyboardEvents,
  TUIMediaEvents,
  TUIPointerEvents,
  TUIScrollEvents,
  TUIToggleEvents
} from "./ui/view.dom-events.types";

export type {
  TCreatedCallbacks,
  TCreatedContext,
  TDOMEventFor,
  TEventCallbacks,
  TEventContext,
  TFact,
  TFactContext,
  TLocalCallbacks,
  TLocalContext,
  TQueryContext,
  TUICallbacks,
  TUIEntryHandlers
} from "./handlers/view.handlers.types";
export { ui } from "./ui/view.ui-builder";
export type {
  ExtractCapture,
  ExtractData,
  ExtractElement as ExtractElement,
  HasNoDuplicates,
  TAnyUIEntry,
  TCaptureFor,
  TUIContract,
  TUIElements,
  TUIEntry,
  TUIEntryOptions
} from "./ui/view.ui-contract.types";
export type {
  TViewClass,
  TViewContract,
  TViewParams,
  TViewParamsOf,
  TViewSlotDeclaration
} from "./view.contract.types";

// ─── Local state (ADR-17) ───────────────────────────────────────────────────
export type {
  THasLocal,
  TLocalAccess,
  TLocalKey,
  TLocalKeyHandlerName,
  TLocalRead,
  TLocalState,
  TLocalUpdate,
  TLocalValue
} from "./local/view.local.types";

// ─── Projection (ADR-14, C.3) ───────────────────────────────────────────────
export type { TProjectionNode } from "./projection/view.projection.types";
export { bind, bindLocal } from "./render/view.template-bind";
export type {
  TBind,
  TBindingEvents,
  TBindingLocalKeys,
  TBindLocal,
  TLocalBinding,
  TProjectionTemplate,
  TQueryBinding,
  TQueryLocalBinding,
  TStaticBinding,
  TTemplateBinding,
  TTemplateEvents,
  TViewCallbacks,
  TViewTemplates
} from "./render/view.template-bindings.types";
