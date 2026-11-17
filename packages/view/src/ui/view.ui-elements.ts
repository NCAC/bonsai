/**
 * @bonsai/view — `ui()`, the builder of a UI entry (ADR-14, ADR-15)
 *
 * Invariants:
 *   I85 — `ui<TEl>()(events)` is the only TUIEntry helper (curried form)
 *   I86 — `events` is always present in TUIEntry (never optional)
 */

import type { TEventsFor } from "./view.dom-events.types";
import type { HasNoDuplicates, TUIEntry, TUIEntryOptions } from "./view.ui-elements.types";

/**
 * Builder of a UI entry (I85 — the only mechanism).
 *
 * Encodes the TEl subtype through the `_el?` phantom and captures the runtime
 * events. The curried form keeps literal inference of `events` while `TEl` is
 * given explicitly (TypeScript limitation: `const T` on a parameter loses the
 * literal when another type parameter is passed explicitly with a default).
 *
 * Constraints (ADR-15):
 *  - `TEvts` ⊆ `TEventsFor<TEl>` — valid names + consistent semantics
 *  - `HasNoDuplicates<TEvts>` — forbids double addEventListener binding
 *
 * @example ui<HTMLButtonElement>()(["click"])           // interactive
 * @example ui<HTMLSpanElement>()([])                    // explicitly non-interactive
 * @example ui<HTMLInputElement>()(["input", "change"])  // 2 required handlers
 * @example ui<HTMLAnchorElement>()(["click"], { cancelDefault: ["click"] }) // link relayed to the router (D20)
 * @example ui<HTMLButtonElement>()(["click"], { data: ["itemId"] })  // fact.data.itemId (ADR-23)
 */
export function ui<TEl extends HTMLElement = HTMLElement>(): <
  const TEvts extends ReadonlyArray<TEventsFor<TEl>>,
  const TData extends string = never
>(
  events: HasNoDuplicates<TEvts> extends true ? TEvts : never,
  options?: TUIEntryOptions<NoInfer<TEvts[number]>, TData>
) => TUIEntry<TEl, TEvts, TData> {
  return <const TEvts extends ReadonlyArray<TEventsFor<TEl>>, const TData extends string = never>(
    events: TEvts,
    options?: TUIEntryOptions<TEvts[number], TData>
  ) => {
    const entry: { events: TEvts; cancelDefault?: ReadonlyArray<TEvts[number]>; data?: ReadonlyArray<TData> } = { events };
    if (options?.cancelDefault !== undefined && options.cancelDefault.length > 0) entry.cancelDefault = options.cancelDefault;
    if (options?.data !== undefined && options.data.length > 0) entry.data = options.data;
    return entry as TUIEntry<TEl, TEvts, TData>;
  };
}
