/**
 * Ownership of the elements of the host document between attributed parts
 * (I40, I99, ADR-41). Every part carries `data-bonsai-part`: the element of a
 * View, and the element of a slot, which is the part of its Composer. A slot
 * element belongs to the View that holds it, its content to the Composer.
 *
 * @internal
 */

/** Attribute that marks the element of every attributed part. */
const PART_MARKER = "data-bonsai-part";
const PART_SELECTOR = `[${PART_MARKER}]`;

/** Elements of declared slots, attributed to a Composer (Foundation §3, Composer §1.3). */
const slots = new WeakSet<Element>();

/** Records the element of a declared slot once attributed to its Composer. */
export function markSlot(element: Element): void {
  slots.add(element);
}

/**
 * Element of the part that owns `element` (I40): the innermost part, except
 * for a slot element, which belongs to the part that holds it. `null` outside
 * any part.
 *
 * @internal
 */
export function ownerPartOf(element: Element): Element | null {
  const innermost = element.closest(PART_SELECTOR);
  if (innermost === element && slots.has(element)) {
    // A slot is a descendant of its holder's element: it always has a parent.
    return element.parentElement!.closest(PART_SELECTOR);
  }
  return innermost;
}

/**
 * First element of the part `part` that matches `selector`, the content of
 * its slots excluded (I40): an element of a child part is never designated.
 *
 * @internal
 */
export function partElement(part: Element, selector: string): Element | null {
  return Array.from(part.querySelectorAll(selector)).find((element) =>
    ownerPartOf(element) === part
  ) ?? null;
}

/**
 * Whether removing or rewriting the content of `element` would take away
 * content attributed to a child part (I32): it is an attributed slot, or it
 * contains the element of an attributed part.
 *
 * @internal
 */
export function holdsAttributedContent(element: Element): boolean {
  return slots.has(element) || element.querySelector(PART_SELECTOR) !== null;
}
