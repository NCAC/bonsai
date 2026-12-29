/** Parsed address: the state the Feature of navigation owns (D15). */
export type TRoute = {
  /** Path, always starting with `/`. */
  path: string;
  /** Query parameters; the last value wins when a key repeats. */
  query: Record<string, string>;
  /** Fragment, with its `#`, or `""`. */
  hash: string;
};

/** How an entry of the history is written, or followed (B.5). */
export type TNavigationMode = "push" | "replace" | "pop";
