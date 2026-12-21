/** Options of a `ProjectionList` (5-rendu §6.1). */
export type TProjectionListOptions<TItem, TItemNodes> = {
  /** Attribute carrying the key of each item element, e.g. `"data-item-id"`. */
  readonly keyAttribute: string;
  /** Unique key of an item. */
  readonly key: (item: TItem) => string;
  /** Creates the element of a new item at `index`; the list sets `keyAttribute` on it. */
  readonly create: (item: TItem, index: number) => HTMLElement;
  /** Locates the dynamic nodes of an item element. */
  readonly setup: (element: HTMLElement) => TItemNodes;
  /**
   * Updates the nodes of an item. Called for every item on every
   * reconciliation, changed or not: it must guard each node
   * (`if (node.textContent !== value)`) and never create nor remove nodes (R5).
   */
  readonly update: (
    nodes: TItemNodes,
    item: TItem,
    index: number
  ) => void;
};
