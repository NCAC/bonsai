/**
 * @bonsai/view — `ui()`, the builder of a UI entry (ADR-14, ADR-15)
 *
 * Invariants:
 *   I85 — `ui<TElement>()(events)` is the only TUIEntry helper (curried form)
 *   I86 — `events` is always present in TUIEntry (never optional)
 */

import type { TEventsFor } from "./view.dom-events.types";
import type {
  HasNoDuplicates,
  TCaptureFor,
  TUIEntry,
  TUIEntryOptions
} from "./view.ui-contract.types";

/**
 * Builder of a UI entry (I85 — the only mechanism).
 *
 * Encodes the TElement subtype through the `_el?` phantom and captures the runtime
 * events. The curried form keeps literal inference of `events` while `TElement` is
 * given explicitly (TypeScript limitation: `const T` on a parameter loses the
 * literal when another type parameter is passed explicitly with a default).
 *
 * Constraints (ADR-15):
 *  - `TEvents` ⊆ `TEventsFor<TElement>` — valid names + consistent semantics
 *  - `HasNoDuplicates<TEvents>` — forbids double addEventListener binding
 *
 * @example ui<HTMLButtonElement>()(["click"])           // interactive
 * @example ui<HTMLSpanElement>()([])                    // explicitly non-interactive
 * @example ui<HTMLInputElement>()(["input", "change"])  // 2 required handlers
 * @example ui<HTMLAnchorElement>()(["click"], { cancelDefault: ["click"] }) // link relayed to the router (D20)
 * @example ui<HTMLButtonElement>()(["click"], { data: ["itemId"] })  // fact.data.itemId (ADR-23)
 * @example ui<HTMLInputElement>()(["input"], { capture: ["value"] })  // fact.value (ADR-44)
 */
export function ui<TElement extends HTMLElement = HTMLElement>(): <
  const TEvents extends ReadonlyArray<TEventsFor<TElement>>,
  const TData extends string = never,
  const TCapture extends TCaptureFor<TElement> = never
>(
  events: HasNoDuplicates<TEvents> extends true ? TEvents : never,
  options?: TUIEntryOptions<NoInfer<TEvents[number]>, TData, TCapture>
  // NoInfer: a contextual type (`satisfies TUIContract`) must not infer what the options do not give.
) => TUIEntry<TElement, TEvents, NoInfer<TData>, NoInfer<TCapture>> {
  return <
    const TEvents extends ReadonlyArray<TEventsFor<TElement>>,
    const TData extends string = never,
    const TCapture extends TCaptureFor<TElement> = never
  >(
    events: TEvents,
    options?: TUIEntryOptions<TEvents[number], TData, TCapture>
  ) => {
    const entry: {
      events: TEvents;
      cancelDefault?: ReadonlyArray<TEvents[number]>;
      data?: ReadonlyArray<TData>;
      capture?: ReadonlyArray<TCapture>;
    } = { events };
    if (options?.cancelDefault !== undefined && options.cancelDefault.length > 0) {
      entry.cancelDefault = options.cancelDefault;
    }
    if (options?.data !== undefined && options.data.length > 0) entry.data = options.data;
    if (options?.capture !== undefined && options.capture.length > 0) {
      entry.capture = options.capture;
    }
    return entry as TUIEntry<TElement, TEvents, TData, TCapture>;
  };
}
