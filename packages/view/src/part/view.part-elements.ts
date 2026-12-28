/**
 * Elements of a part as its View may reach them (I32, I40, ADR-41): the
 * content of its slots is the Composers', never designated nor taken away.
 *
 * @internal
 */

import { BonsaiError } from "@bonsai/error";
import { holdsAttributedContent, partElement } from "@bonsai/kernel";

/**
 * Element of a UI key in the part, the content of its slots excluded (I40).
 * Throws `UI_ELEMENT_NOT_FOUND` when no element of the part itself matches.
 */
export function uiElementOf(parameters: {
  readonly part: Element;
  readonly key: string;
  readonly selector: string;
  readonly component: string;
}): HTMLElement {
  const { part, key, selector, component } = parameters;
  const element = partElement(part, selector);
  if (element !== null) return element as HTMLElement;
  const onlyInSlots = part.querySelector(selector) !== null;
  throw new BonsaiError(
    "UI_ELEMENT_NOT_FOUND",
    `UI element "${key}" not found with selector "${selector}" in the part`,
    {
      component,
      suggestion: onlyInSlots
        ? "The selector matches only inside the content of a slot, which belongs to its Composer (I40): narrow it to the View's own elements."
        : "Check the selector in uiElements against the template of the View."
    }
  );
}

/**
 * I32 — refuses a write that would take away content attributed to a child
 * part: `node` is an attributed slot, or contains the element of a part.
 */
export function refuseAttributedContent(parameters: {
  readonly node: Node;
  readonly write: string;
  readonly component: string;
}): void {
  const { node, write, component } = parameters;
  // By node type rather than `instanceof`: the host document may be another window's.
  if (node.nodeType !== 1 || !holdsAttributedContent(node as Element)) return;
  throw new BonsaiError(
    "ATTRIBUTED_CONTENT",
    `${write} would take away the content attributed to a Composer (I32, I40)`,
    {
      component,
      suggestion: "Project an element that does not contain the slot, or move the slot out of it."
    }
  );
}
