/** Locates the dynamic nodes of a branch, from its first node (`null` if empty). */
export type TSwitchSetup<TNodes> = (branch: number, first: ChildNode | null) => TNodes;

/** Builds the content of a branch, `null` for branch `-1`. */
export type TSwitchCreate = (branch: number) => Node | null;
