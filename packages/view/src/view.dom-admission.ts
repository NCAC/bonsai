import { BonsaiError } from "@bonsai/error";
import type { TCapturedValue, TDomAdmission } from "@bonsai/kernel";
import { uiHandlerName } from "./handlers/view.handler-names";
import type { TUIContract } from "./ui/view.ui-contract.types";

/**
 * Builds the DOM admissions given to the kernel from the declared `uiEvents`
 * (I48 UI, I84, D20, ADR-23): one admission per host event type, with the keys
 * and selectors it covers, the default actions it cancels and the values
 * captured with its facts. A missing handler or an inconsistent declaration is
 * an error at description.
 */
export function admitDomEvents(parameters: {
  uiEvents: TUIContract;
  selectors: Readonly<Record<string, string>>;
  methods: readonly string[];
  component: string;
}): Record<string, TDomAdmission> {
  const { uiEvents, selectors, methods, component } = parameters;
  const domTypes = new Map<string, Record<string, string>>();
  const cancelled = new Map<string, string[]>();
  // ADR-23, C.5 — values captured with the facts of a key.
  const captured: Record<string, readonly string[]> = {};
  // ADR-44, C.5 — values of the form control of a key carried by its facts.
  const values: Record<string, readonly TCapturedValue[]> = {};
  for (const [uiKey, entry] of Object.entries(uiEvents)) {
    const data = entry.data ?? [];
    for (const name of data) {
      if (!/^[a-z][a-zA-Z]*$/.test(name)) {
        throw new BonsaiError(
          "MALFORMED_DATA_NAME",
          `ui.${uiKey} captures "${name}"; a captured name is camelCase letters (itemId → data-item-id).`,
          { component }
        );
      }
    }
    if (data.length > 0) {
      if (entry.events.length === 0) {
        throw new BonsaiError(
          "DATA_WITHOUT_EVENT",
          `ui.${uiKey} captures ${
            data.join(", ")
          } but declares no event: no fact would carry them.`,
          { component }
        );
      }
      captured[uiKey] = [...data];
    }
    const capture = entry.capture ?? [];
    for (const name of capture) {
      if (name !== "value" && name !== "checked") {
        throw new BonsaiError(
          "INVALID_CAPTURE",
          `ui.${uiKey} captures "${name as string}", which is not a value of a form control (ADR-44)`,
          { component }
        );
      }
    }
    if (capture.length > 0) {
      if (entry.events.length === 0) {
        throw new BonsaiError(
          "DATA_WITHOUT_EVENT",
          `ui.${uiKey} captures ${
            capture.join(", ")
          } but declares no event: no fact would carry them.`,
          { component }
        );
      }
      values[uiKey] = [...capture];
    }
    if (entry.events.length === 0) continue;
    // ADR-46: `root` designates the element of the part itself, with or without a selector.
    const selector = uiKey === "root" ? selectors[uiKey] ?? "" : selectors[uiKey];
    if (selector === undefined) {
      throw new BonsaiError(
        "MISSING_UI_ELEMENT",
        `UI key "${uiKey}" declared in uiEvents but missing in uiElements.`
      );
    }
    for (const domEvent of entry.events) {
      const handlerName = uiHandlerName(uiKey, domEvent);
      if (!methods.includes(handlerName)) {
        throw new BonsaiError(
          "MISSING_HANDLER",
          `Missing handler "${handlerName}" for declared event "${domEvent}" on ui.${uiKey}.`,
          {
            suggestion:
              `Add the method ${handlerName}, or remove "${domEvent}" from uiEvents.${uiKey}.events.`
          }
        );
      }
      const keys = domTypes.get(domEvent) ?? {};
      keys[uiKey] = selector;
      domTypes.set(domEvent, keys);
    }
    // D20 — the default action is cancelled by declaration only, for a declared event.
    for (const domEvent of entry.cancelDefault ?? []) {
      if (!entry.events.includes(domEvent)) {
        throw new BonsaiError(
          "UNDECLARED_DEFAULT_CANCEL",
          `ui.${uiKey} cancels the default action of "${domEvent}", which it does not declare in events (D20).`
        );
      }
      const keys = cancelled.get(domEvent) ?? [];
      keys.push(uiKey);
      cancelled.set(domEvent, keys);
    }
  }
  const dom: Record<string, TDomAdmission> = {};
  for (const [type, keys] of domTypes) {
    const cancelDefault = cancelled.get(type);
    dom[type] = cancelDefault === undefined
      ? { local: "fact", keys, data: captured, values }
      : { local: "fact", keys, cancelDefault, data: captured, values };
  }
  return dom;
}
