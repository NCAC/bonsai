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
import { ownerPartOf } from "./root.part-ownership";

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
      if (target === null || ownerPartOf(target) !== element) return; // owning part only (A5.d, I40)
      let ui: string | null = target.getAttribute("data-ui");
      // Every declared key designating the target, in declaration order: several
      // names may designate one element (D13); the occurrence is admitted once.
      const hits: string[] = [];
      if (keys !== undefined) {
        for (const [key, selector] of Object.entries(keys)) {
          const hit = target.closest(selector);
          if (hit !== null && element.contains(hit)) hits.push(key);
        }
        ui = hits[0] ?? null;
      }
      // D20: cancelled at capture by declaration, never by the treatment, whatever its outcome.
      const designating = keys === undefined ? (ui === null ? [] : [ui]) : hits;
      if (designating.some((key) => cancelDefault?.includes(key) === true)) event.preventDefault();
      const pending = state.simulating;
      // Closed world (C.4): an occurrence no instrumented operation could have produced is independent.
      const admission: TAdmission =
        pending !== null && pending.element === element && pending.type === type
          ? { kind: "correlated", token: pending.token }
          : { kind: "independent" };
      // C.5: values are captured in the preamble, detached from the host; never re-read at delivery.
      const capture = (key: string | null): Record<string, string | null> => {
        const data: Record<string, string | null> = {};
        for (const name of (key === null ? undefined : captured?.[key]) ?? []) {
          const attribute = `data-${
            name.replace(/[A-Z]/g, (character) => `-${character.toLowerCase()}`)
          }`;
          const carrier = target.closest(`[${attribute}]`);
          data[name] = carrier !== null && element.contains(carrier)
            ? carrier.getAttribute(attribute)
            : null;
        }
        return data;
      };
      let payload: Record<string, unknown> = captured === undefined
        ? { type, ui }
        : { type, ui, data: capture(ui) };
      if (hits.length > 1) {
        payload = { ...payload, matches: hits.map((key) => ({ ui: key, data: capture(key) })) };
      }
      admit(state, { target: record.handle, local, payload, admission });
    });
  }
}
