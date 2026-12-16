/**
 * Projection onto the element of a UI key. Each call *prepares* an effect,
 * engaged after the unit validates (C.3); none reads the document.
 */
export type TProjectionNode<_TElement extends HTMLElement = HTMLElement> = {
  /** Sets textContent */
  text(value: string): void;
  /** Sets an attribute */
  attribute(name: string, value: string): void;
  /** Adds or removes a CSS class */
  toggleClass(className: string, force: boolean): void;
  /** Shows/hides via display:none */
  visible(show: boolean): void;
  /** Sets an inline style property */
  style(property: string, value: string): void;
};
