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
