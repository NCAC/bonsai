/**
 * @bonsai/view — UI contract types (ADR-14)
 *
 * What a View declares about its UI keys: a typed entry per key (`events`,
 * `cancelDefault`, `data`), the contract that gathers them and the selectors
 * module that must cover every key. Types only: the builder is `ui()`.
 *
 * Invariants:
 *   I86 — `events` is always present in TUIEntry (never optional)
 *   I89–I91 — events belong to TEventsFor<TEl> (ADR-15)
 */

import type { TEventsFor } from "./view.dom-events.types";

/**
 * Forbids duplicates in a readonly tuple. (ADR-15)
 *
 * A duplicate in `events` would add the same listener twice at mount.
 * If `T` contains a duplicate → returns `false` → `ui()()` expects `never`.
 */
export type HasNoDuplicates<
  T extends readonly unknown[],
  Seen extends readonly unknown[] = readonly []
> = T extends readonly [infer H, ...infer R extends readonly unknown[]]
  ? H extends Seen[number]
    ? false
    : HasNoDuplicates<R, readonly [H, ...Seen]>
  : true;

/**
 * Typed UI entry.
 *
 * - `events`: declared DOM events (REQUIRED — I86)
 *             `[]` = explicitly non-interactive element (projection only).
 *             Constrained to `TEventsFor<TEl>` — valid names + semantic consistency (I89 / I91).
 * - `cancelDefault?`: declared events whose host default action (following a
 *             link, submitting a form) is cancelled at capture, before the
 *             handler and whatever the unit's outcome (D20). Absent = none.
 * - `data?`  : names of values captured with a fact of the key (ADR-23, C.5):
 *             `itemId` reads `data-item-id` on the closest carrying ancestor.
 * - `_el?`  : phantom TEl (compile time only, never allocated at runtime).
 *             Types the events of the key (`TEventsFor<TEl>`).
 *
 * NO CSS selector here — it lives in `get uiElements()` (overridable, ADR-21).
 */
export type TUIEntry<
  TEl extends HTMLElement = HTMLElement,
  TEvts extends ReadonlyArray<TEventsFor<TEl>> = ReadonlyArray<TEventsFor<TEl>>,
  TData extends string = string
> = {
  readonly events: TEvts;
  readonly cancelDefault?: ReadonlyArray<TEvts[number]>;
  readonly data?: ReadonlyArray<TData>;
  readonly _el?: TEl;
};

/**
 * Options of a UI entry.
 * - `cancelDefault` names declared events of the key whose host default action
 *   is cancelled (D20): the handler never decides it, since it receives a fact
 *   as data, not the host event (A3.c).
 * - `data` names the values captured with each fact of the key (ADR-23, C.5).
 */
export type TUIEntryOptions<TEvt extends string, TData extends string = never> = {
  readonly cancelDefault?: ReadonlyArray<TEvt>;
  readonly data?: ReadonlyArray<TData>;
};

/**
 * UI contract module — keys → typed entries (ADR-14).
 * A View or Behavior composes it with a `TFeatureContract`.
 */
export type TUIContract = Readonly<Record<string, TUIEntry>>;

/**
 * CSS selector module — overridable by the Composer (ADR-21).
 *
 * Keys must match `TUI`: no orphan key is possible. A selector must be
 * provided for every entry declared in `uiEvents` — missing → compile error.
 */
export type TUIElements<TUI extends TUIContract> = {
  readonly [K in keyof TUI]: string;
};

/** Extracts the HTMLElement subtype of a TUIEntry through the phantom. */
export type ExtractEl<TEntry extends TUIEntry> =
  TEntry extends TUIEntry<infer TEl, infer _TEvts, infer _TData> ? TEl : HTMLElement;

/** Names of the values a UI entry captures with its facts (ADR-23). */
export type ExtractData<TEntry extends TUIEntry> =
  TEntry extends { readonly data?: ReadonlyArray<infer TData> } ? (string extends TData ? never : TData & string) : never;
