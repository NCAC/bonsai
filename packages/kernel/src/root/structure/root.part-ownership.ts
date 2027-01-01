/**
 * Ownership of the elements of the host document between attributed parts
 * (I40, I99, ADR-41). The element of a part is either marked by
 * `data-bonsai-part` (the element of a View created or rendered by Bonsai) or
 * recorded here: the element of a slot, which is the part of its Composer, and
 * an element rendered by the server and adopted by its `root` (ADR-46). The
 * kernel writes no attribute on an element it did not create (H4). A slot
 * element belongs to the View that holds it, its content to the Composer.
 *
 * @internal
 */

/** Attribute that marks the element of every attributed part. */
const PART_MARKER = "data-bonsai-part";
const PART_SELECTOR = `[${PART_MARKER}]`;

/** Elements of declared slots, attributed to a Composer (Foundation §3, Composer §1.3). */
const slots = new WeakSet<Element>();

/** Elements rendered by the server and adopted by their `root` (ADR-46). */
const roots = new WeakSet<Element>();

/** Records the element of a declared slot once attributed to its Composer. */
export function markSlot(element: Element): void {
  slots.add(element);
}

/** Records an element adopted by its `root` as the element of a part (ADR-46). */
export function markRoot(element: Element): void {
  roots.add(element);
}

/** Whether `element` is the element of a part: marked, a slot, or adopted by its `root`. */
function isPart(element: Element): boolean {
  return element.hasAttribute(PART_MARKER) || roots.has(element) || slots.has(element);
}

/** Innermost part element containing `element`, itself included; `null` outside any part. */
function closestPart(element: Element | null): Element | null {
  let node = element;
  while (node !== null && !isPart(node)) node = node.parentElement;
  return node;
}

/**
 * Element of the part that owns `element` (I40): the innermost part, except
 * for a slot element, which belongs to the part that holds it. `null` outside
 * any part.
 *
 * @internal
 */
export function ownerPartOf(element: Element): Element | null {
  const innermost = closestPart(element);
  if (innermost === element && slots.has(element)) {
    // A slot is a descendant of its holder's element: it always has a parent.
    return closestPart(element.parentElement);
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
  return slots.has(element) || element.querySelector(PART_SELECTOR) !== null ||
    Array.from(element.querySelectorAll("*")).some((node) => slots.has(node));
}

/**
 * Elements of the container `container` that match every selector and are
 * free (ADR-46): neither a part, nor inside another part than the container.
 *
 * @internal
 */
export function freeElements(container: Element, selectors: readonly string[]): Element[] {
  const [first, ...others] = selectors as [string, ...string[]];
  return Array.from(container.querySelectorAll(first)).filter((element) =>
    !isPart(element) && ownerPartOf(element) === container &&
    others.every((selector) => element.matches(selector))
  );
}
