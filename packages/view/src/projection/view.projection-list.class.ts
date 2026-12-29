/**
 * ProjectionList — keyed reconciliation of a list of items (ADR-23, 5-rendu §6).
 *
 * Used inside a `TProjectionTemplate`: built in `setup()`, reconciled in
 * `project()`. It therefore runs only when the projection is engaged, after
 * the unit validates (C.3), and adds no listener: the View's part already
 * delegates one listener per declared event type, and the item touched is
 * identified by a value captured with the fact (`data`, C.5).
 *
 * @packageDocumentation
 */

import { BonsaiError } from "@bonsai/error";
import { refuseAttributedContent } from "../part/view.part-elements";
import type { TProjectionListOptions } from "./view.projection-list.types";

type TEntry<TItemNodes> = { readonly element: HTMLElement; readonly nodes: TItemNodes };

/**
 * Keyed list over the element children of a container. At construction it
 * adopts the children carrying `keyAttribute` — those `create()` of the template
 * just produced, or a server rendering (ADR-24) — without recreating them.
 */
export class ProjectionList<TItem, TItemNodes> {
  readonly #container: HTMLElement;
  readonly #options: TProjectionListOptions<TItem, TItemNodes>;
  readonly #entries = new Map<string, TEntry<TItemNodes>>();

  constructor(container: HTMLElement, options: TProjectionListOptions<TItem, TItemNodes>) {
    this.#container = container;
    this.#options = options;
    for (const child of Array.from(container.children)) {
      const key = child.getAttribute(options.keyAttribute);
      if (key === null) continue;
      if (this.#entries.has(key)) throw ProjectionList.#duplicate(key);
      const element = child as HTMLElement;
      this.#entries.set(key, { element, nodes: options.setup(element) });
    }
  }

  /**
   * Reconciles the container with `items`, in this order: updates known items,
   * moves only misplaced ones (`insertBefore`), creates new ones, removes the
   * elements whose key is gone. O(n) through the map of keys.
   */
  reconcile(items: readonly TItem[]): void {
    const { keyAttribute: keyAttribute, key, create, setup, update } = this.#options;
    const container = this.#container;
    // I32: an item leaving the list must not take away attributed content; checked before anything moves.
    const wanted = new Set(items.map((item) => key(item)));
    for (const [itemKey, entry] of this.#entries) {
      if (wanted.has(itemKey)) continue;
      refuseAttributedContent({
        node: entry.element,
        write: `the removal of the item "${itemKey}" of a template "each"`,
        component: "ProjectionList"
      });
    }
    const seen = new Set<string>();
    let previous: Element | null = null;
    items.forEach((item, index) => {
      const itemKey = key(item);
      if (seen.has(itemKey)) throw ProjectionList.#duplicate(itemKey);
      seen.add(itemKey);
      let entry = this.#entries.get(itemKey);
      if (entry === undefined) {
        const element = create(item, index);
        element.setAttribute(keyAttribute, itemKey);
        entry = { element, nodes: setup(element) };
        this.#entries.set(itemKey, entry);
      }
      const expected: Element | null = previous === null
        ? container.firstElementChild
        : previous.nextElementSibling;
      if (entry.element !== expected) container.insertBefore(entry.element, expected);
      update(
        entry.nodes,
        item,
        index
      );
      previous = entry.element;
    });
    for (const [itemKey, entry] of this.#entries) {
      if (seen.has(itemKey)) continue;
      entry.element.remove();
      this.#entries.delete(itemKey);
    }
  }

  /** Nodes of an item by its key. */
  nodes(key: string): TItemNodes | undefined {
    return this.#entries.get(key)?.nodes;
  }

  static #duplicate(key: string): BonsaiError {
    return new BonsaiError(
      "DUPLICATE_KEY",
      `duplicate key "${key}" in a list.`,
      {
        component: "ProjectionList",
        suggestion: "Each item needs a unique key (key / keyAttribute)."
      }
    );
  }
}
