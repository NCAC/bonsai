/**
 * Handler names of a View, by the I48 convention. Single place where the
 * convention is written: the description, the fact dispatch and the error
 * messages all derive the name from here.
 */

const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** I48 UI — handler of a host fact: `on{UiKey}{DomEvent}` (`onAddButtonClick`). */
export function uiHandlerName(uiKey: string, domEvent: string): string {
  return `on${capitalize(uiKey)}${capitalize(domEvent)}`;
}

/** I48 channel — handler of an external Event: `on{Namespace}{Event}Event` (`onCartItemAddedEvent`). */
export function channelHandlerName(namespace: string, event: string): string {
  return `on${capitalize(namespace)}${capitalize(event)}Event`;
}

/** ADR-17 — N1 callback of a local state key: `onLocal{Key}Updated` (`onLocalStepUpdated`). */
export function localHandlerName(key: string): string {
  return `onLocal${capitalize(key)}Updated`;
}

/** ADR-47 — handler of the creation of a View or a Behavior: its first projection. */
export const CREATED_HANDLER = "onCreated";

/**
 * Names of the methods an instance inherits from its subclasses, up to (and
 * excluding) the abstract base: the candidates for I48 handler discovery.
 */
export function declaredMethodNames(instance: object, base: object): string[] {
  const names = new Set<string>();
  for (
    let prototype = Object.getPrototypeOf(instance) as object | null;
    prototype !== null && prototype !== base;
    prototype = Object.getPrototypeOf(prototype) as object | null
  ) {
    for (const name of Object.getOwnPropertyNames(prototype)) names.add(name);
  }
  return [...names];
}
