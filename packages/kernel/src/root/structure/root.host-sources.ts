/**
 * Host sources of a part (D10, B.4): registered by Bonsai on the part's
 * element, admitted by the part's owner only.
 *
 * @internal
 */

import type { TAdmission } from "../../types/kernel.contexts.types";
import type { TComponentRecord } from "../root.records.types";
import type { TRootState } from "../root.state";
import { admit } from "../units/root.admission";

export function registerHostSources(
  state: TRootState,
  { record, element }: { readonly record: TComponentRecord; readonly element: Element }
): void {
  for (const [type, declaration] of Object.entries(record.declaration.dom ?? {})) {
    const local = typeof declaration === "string" ? declaration : declaration.local;
    const keys = typeof declaration === "string" ? undefined : declaration.keys;
    const cancelDefault = typeof declaration === "string" ? undefined : declaration.cancelDefault;
    const captured = typeof declaration === "string" ? undefined : declaration.data;
    element.addEventListener(type, (event) => {
      const target = event.target as Element | null;
      if (target === null || target.closest("[data-bonsai-part]") !== element) return; // innermost part only (A5.d)
      let ui: string | null = target.getAttribute("data-ui");
      if (keys !== undefined) {
        ui = null;
        for (const [key, selector] of Object.entries(keys)) {
          const hit = target.closest(selector);
          if (hit !== null && element.contains(hit)) {
            ui = key;
            break;
          }
        }
      }
      // D20: cancelled at capture by declaration, never by the treatment, whatever its outcome.
      if (ui !== null && cancelDefault?.includes(ui) === true) event.preventDefault();
      const pending = state.simulating;
      // Closed world (C.4): an occurrence no instrumented operation could have produced is independent.
      const admission: TAdmission =
        pending !== null && pending.element === element && pending.type === type
          ? { kind: "correlated", token: pending.token }
          : { kind: "independent" };
      // C.5: values are captured in the preamble, detached from the host; never re-read at delivery.
      let payload: Record<string, unknown> = { type, ui };
      if (captured !== undefined) {
        const data: Record<string, string | null> = {};
        for (const name of (ui === null ? undefined : captured[ui]) ?? []) {
          const attribute = `data-${
            name.replace(/[A-Z]/g, (character) => `-${character.toLowerCase()}`)
          }`;
          const carrier = target.closest(`[${attribute}]`);
          data[name] = carrier !== null && element.contains(carrier)
            ? carrier.getAttribute(attribute)
            : null;
        }
        payload = { type, ui, data };
      }
      admit(state, { target: record.handle, local, payload, admission });
    });
  }
}
