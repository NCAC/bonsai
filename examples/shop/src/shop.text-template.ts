/**
 * Un template de texte : le contenu d'un élément, projeté depuis une Query.
 * À la création, un nœud texte ; sur une part rendue par le serveur, l'élément
 * existant est adopté (`setup`) et seulement réécrit si le texte change (H4).
 */
import type { TProjectionTemplate } from "@bonsai/core";

export function textTemplate<TData>(
  format: (data: TData) => string
): TProjectionTemplate<TData, HTMLElement> {
  return {
    create: (data) => document.createTextNode(format(data)),
    setup: (container) => container,
    project: (container, data) => {
      const text = format(data);
      if (container.textContent !== text) container.textContent = text;
    }
  };
}
