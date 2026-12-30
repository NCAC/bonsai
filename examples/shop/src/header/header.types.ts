/** Les données du menu des catégories (template `header.category-menu`). */

export type TMenuItem = { readonly href: string; readonly label: string };

export type THeaderMenuData = {
  /** État dynamique du menu : `"compact"` sous le premier point de rupture, sinon `"wide"`. */
  readonly layout: "compact" | "wide";
  /** `aria-expanded` du bouton : `"true"` quand la liste est visible. */
  readonly expanded: "true" | "false";
  /** Le bouton n'existe qu'en disposition compacte. */
  readonly toggleHidden: boolean;
  /** La liste se replie en disposition compacte, tant que le bouton ne l'a pas ouverte. */
  readonly listHidden: boolean;
  readonly items: readonly TMenuItem[];
};
