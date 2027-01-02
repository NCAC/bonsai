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

/** UI key that designates the element of the part itself, whatever its selector (ADR-46). */
const ROOT_KEY = "root";

/**
 * Admits the host events that a component declares on its part: a fact is
 * admitted to the innermost part that owns its target (D10, I40).
 *
 * @internal
 */
export function registerHostSources(
  state: TRootState,
  { record, element }: { readonly record: TComponentRecord; readonly element: Element }
): void {
  for (const [type, declaration] of Object.entries(record.declaration.dom ?? {})) {
    const local = typeof declaration === "string" ? declaration : declaration.local;
    const keys = typeof declaration === "string" ? undefined : declaration.keys;
    const cancelDefault = typeof declaration === "string" ? undefined : declaration.cancelDefault;
    const captured = typeof declaration === "string" ? undefined : declaration.data;
    const values = typeof declaration === "string" ? undefined : declaration.values;
    element.addEventListener(type, (event) => {
      const target = event.target as Element | null;
      if (target === null || ownerPartOf(target) !== element) return; // owning part only (A5.d, I40)
      let ui: string | null = target.getAttribute("data-ui");
      // Every declared key designating the target, in declaration order: several
      // names may designate one element (D13); the occurrence is admitted once.
      const hits: string[] = [];
      if (keys !== undefined) {
        for (const [key, selector] of Object.entries(keys)) {
          if (key === ROOT_KEY) continue;
          const hit = target.closest(selector);
          if (hit !== null && element.contains(hit)) hits.push(key);
        }
        // ADR-46: `root` designates every target of the part, after the keys of its elements.
        if (ROOT_KEY in keys) hits.push(ROOT_KEY);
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
      // C.5, ADR-44: the values of a form control, read on the element of the key.
      const read = (key: string | null): Record<string, string | boolean> => {
        const read: Record<string, string | boolean> = {};
        const names = key === null ? undefined : values?.[key];
        if (names === undefined) return read;
        // Declared values come with keys: the key designates the target, so its element is found.
        const control = key === ROOT_KEY ? element : target.closest(keys![key!]!)!;
        for (const name of names) {
          const value: unknown = Reflect.get(control, name);
          read[name] = name === "checked" ? value === true : typeof value === "string" ? value : "";
        }
        return read;
      };
      const carried = (key: string | null): Record<string, unknown> =>
        captured === undefined ? read(key) : { data: capture(key), ...read(key) };
      let payload: Record<string, unknown> = { type, ui, ...carried(ui) };
      if (hits.length > 1) {
        payload = { ...payload, matches: hits.map((key) => ({ ui: key, ...carried(key) })) };
      }
      admit(state, { target: record.handle, local, payload, admission });
    });
  }
}
