/** The data of the menu of the categories (template `header.category-menu`). */

/** An entry of the menu: the whole catalogue, or a category. */
export type TMenuItem = { readonly href: string; readonly label: string };

/** Data of the template `header.category-menu`. */
export type THeaderMenuData = {
  /** The dynamic state of the menu: `"compact"` below the first breakpoint, `"wide"` otherwise. */
  readonly layout: "compact" | "wide";
  /** `aria-expanded` of the button: `"true"` when the list is visible. */
  readonly expanded: "true" | "false";
  /** The button exists only in the compact layout. */
  readonly toggleHidden: boolean;
  /** The list folds in the compact layout, as long as the button has not opened it. */
  readonly listHidden: boolean;
  readonly items: readonly TMenuItem[];
};
