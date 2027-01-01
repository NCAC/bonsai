/**
 * @bonsai/view — UI contract types (ADR-14)
 *
 * What a View declares about its UI keys: a typed entry per key (`events`,
 * `cancelDefault`, `data`, `capture`), the contract that gathers them and the selectors
 * module that must cover every key. Types only: the builder is `ui()`.
 *
 * Invariants:
 *   I86 — `events` is always present in TUIEntry (never optional)
 *   I89–I91 — events belong to TEventsFor<TElement> (ADR-15)
 */

import type { TEventsFor } from "./view.dom-events.types";

/**
 * Forbids duplicates in a readonly tuple. (ADR-15)
 *
 * A duplicate in `events` would add the same listener twice at mount.
 * If `TItems` contains a duplicate → returns `false` → `ui()()` expects `never`.
 */
export type HasNoDuplicates<
  TItems extends readonly unknown[],
  TSeen extends readonly unknown[] = readonly []
> = TItems extends readonly [infer Head, ...infer Rest extends readonly unknown[]]
  ? Head extends TSeen[number] ? false
  : HasNoDuplicates<Rest, readonly [Head, ...TSeen]>
  : true;

/**
 * Values of a form control a fact may carry, by element (C.5, ADR-44): the
 * `value` of an input, a textarea or a select, the `checked` of an input.
 * Any other element captures none.
 */
export type TCaptureFor<TElement extends HTMLElement> = TElement extends HTMLInputElement
  ? "value" | "checked"
  : TElement extends HTMLTextAreaElement | HTMLSelectElement ? "value"
  : never;

/**
 * Typed UI entry.
 *
 * - `events`: declared DOM events (REQUIRED — I86)
 *             `[]` = explicitly non-interactive element (projection only).
 *             Constrained to `TEventsFor<TElement>` — valid names + semantic consistency (I89 / I91).
 * - `cancelDefault?`: declared events whose host default action (following a
 *             link, submitting a form) is cancelled at capture, before the
 *             handler and whatever the unit's outcome (D20). Absent = none.
 * - `data?`  : names of values captured with a fact of the key (ADR-23, C.5):
 *             `itemId` reads `data-item-id` on the closest carrying ancestor.
 * - `capture?`: values of the form control of the key captured with its facts
 *             (ADR-44, C.5): `fact.value`, `fact.checked`.
 * - `_el?`  : phantom TElement (compile time only, never allocated at runtime).
 *             Types the events of the key (`TEventsFor<TElement>`).
 *
 * NO CSS selector here — it lives in `get uiElements()` (overridable, ADR-21).
 */
export type TUIEntry<
  TElement extends HTMLElement = HTMLElement,
  TEvents extends ReadonlyArray<TEventsFor<TElement>> = ReadonlyArray<TEventsFor<TElement>>,
  TData extends string = string,
  TCapture extends TCaptureFor<TElement> = never
> = {
  readonly events: TEvents;
  readonly cancelDefault?: ReadonlyArray<TEvents[number]>;
  readonly data?: ReadonlyArray<TData>;
  readonly capture?: ReadonlyArray<TCapture>;
  readonly _element?: TElement;
};

/**
 * Options of a UI entry.
 * - `cancelDefault` names declared events of the key whose host default action
 *   is cancelled (D20): the handler never decides it, since it receives a fact
 *   as data, not the host event (A3.c).
 * - `data` names the values captured with each fact of the key (ADR-23, C.5).
 * - `capture` names the values of its form control carried by each fact (ADR-44).
 */
export type TUIEntryOptions<
  TEvent extends string,
  TData extends string = never,
  TCapture extends string = never
> = {
  readonly cancelDefault?: ReadonlyArray<TEvent>;
  readonly data?: ReadonlyArray<TData>;
  readonly capture?: ReadonlyArray<TCapture>;
};

/**
 * Any entry `ui<TElement>()` builds, whatever its element. Its events stay
 * those of its element (I89): `ui()` and `TUIEntry` check them where the entry
 * is built; the contract only gathers entries of different elements.
 */
export type TAnyUIEntry = {
  readonly events: ReadonlyArray<keyof HTMLElementEventMap>;
  readonly cancelDefault?: ReadonlyArray<keyof HTMLElementEventMap>;
  readonly data?: ReadonlyArray<string>;
  readonly capture?: ReadonlyArray<TCaptureFor<HTMLInputElement>>;
  readonly _element?: HTMLElement;
};

/**
 * UI contract module — keys → typed entries (ADR-14).
 * A View or Behavior composes it with a `TFeatureContract`.
 */
export type TUIContract = Readonly<Record<string, TAnyUIEntry>>;

/**
 * CSS selector module — overridable by the Composer (ADR-21).
 *
 * Keys must match `TUI`: no orphan key is possible. A selector must be
 * provided for every entry declared in `uiEvents` — missing → compile error.
 *
 * `root` is reserved (ADR-46) and always optional: it designates the element
 * of the View itself. With a selector, the View adopts that element, rendered
 * by the server in its slot, instead of writing `markup`.
 */
export type TUIElements<TUI extends TUIContract> =
  & { readonly [Key in Exclude<keyof TUI, "root">]: string }
  & { readonly root?: string };

/** Extracts the HTMLElement subtype of a TUIEntry through the phantom. */
export type ExtractElement<TEntry extends TAnyUIEntry> = TEntry extends
  { readonly _element?: infer ElementType extends HTMLElement } ? ElementType : HTMLElement;

/** Names of the values a UI entry captures with its facts (ADR-23). */
export type ExtractData<TEntry extends TAnyUIEntry> = TEntry extends
  { readonly data?: ReadonlyArray<infer TData> } ? (string extends TData ? never : TData & string)
  : never;

/** Values of its form control a UI entry captures with its facts (ADR-44). */
export type ExtractCapture<TEntry extends TAnyUIEntry> =
  & NonNullable<TEntry["capture"]>[number]
  & string;
