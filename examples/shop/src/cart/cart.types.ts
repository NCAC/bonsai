/** The types of the cart: its lines, its Channel, and the data of its template. */

// ─── 1. Data ───────────────────────────────────────────────────────────────

/** A line of the cart, at the price of the moment it was added. */
export type TLine = {
  readonly productId: string;
  readonly name: string;
  readonly price: number;
  readonly quantity: number;
};

/** What the interface sees on each change of the cart: enough to project without reading again. */
export type TCartSummary = { readonly count: number; readonly total: number };

// ─── 2. Channel ────────────────────────────────────────────────────────────

/** The cart is edited line by line, and tells each change with its summary. */
export type TCartChannel = {
  commands: {
    /** Adds one unit of a product, at the price the catalogue gives. */
    add: { productId: string };
    /** Sets the quantity of a line; zero removes it. */
    setQuantity: { productId: string; quantity: number };
    /** Removes a line. */
    remove: { productId: string };
  };
  events: { changed: TCartSummary };
  queries: {
    lines: { params: null; result: readonly TLine[] };
    summary: { params: null; result: TCartSummary };
  };
};

// ─── 3. Data of the template ───────────────────────────────────────────────

/** A row of the cart page: the total of the line is already formatted. */
export type TCartLineRow = {
  readonly productId: string;
  readonly name: string;
  readonly quantity: number;
  readonly total: string;
};

/** Data of the template `cart.lines`. */
export type TCartLinesData = { readonly empty: boolean; readonly lines: readonly TCartLineRow[] };
